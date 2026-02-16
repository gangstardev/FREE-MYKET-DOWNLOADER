#!/usr/bin/env node

const { spawn } = require("child_process");
const path = require("path");
const readline = require("readline");

const c = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  bright: "\x1b[1m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};

function ask(question, defaultVal = "") {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const def = defaultVal ? ` ${c.dim}(${defaultVal})${c.reset}` : "";
  return new Promise((resolve) => {
    rl.question(`${c.cyan}?${c.reset} ${question}${def}: `, (answer) => {
      rl.close();
      resolve((answer || defaultVal).trim());
    });
  });
}

function myketUrlToStreamUrl(pageUrl) {
  const trimmed = (pageUrl || "").trim();
  if (!trimmed.includes("myket.ir/video/")) return null;
  let url = trimmed.replace(/\/video\/v-/, "/video/mv-");
  url = url.replace(/\/video\/mv-([^/]+)\/.*$/, "/video/mv-$1/source/master.m3u8");
  return url;
}

function isFfmpegAvailable() {
  return new Promise((resolve) => {
    const p = spawn("ffmpeg", ["-version"], { stdio: "ignore" });
    p.on("error", () => resolve(false));
    p.on("close", (code) => resolve(code === 0));
  });
}

function drawProgressBar(percent, width = 30) {
  const filled = Math.round((percent / 100) * width);
  const bar = "=".repeat(filled) + ">".repeat(filled < width ? 1 : 0) + " ".repeat(Math.max(0, width - filled - 1));
  const pct = Math.min(100, Math.round(percent));
  process.stdout.write(`\r  ${c.cyan}[${c.green}${bar}${c.cyan}]${c.reset} ${c.bright}${pct}%${c.reset}  `);
}

function downloadWithFfmpeg(streamUrl, outputPath) {
  return new Promise((resolve, reject) => {
    const args = ["-i", streamUrl, "-c", "copy", "-y", "-progress", "pipe:1", outputPath];
    const ff = spawn("ffmpeg", args, { stdio: ["inherit", "pipe", "inherit"] });
    let durationSec = 0;
    let lastPercent = -1;

    ff.stdout.setEncoding("utf8");
    ff.stdout.on("data", (chunk) => {
      const lines = chunk.split(/\r?\n/);
      for (const line of lines) {
        if (line.startsWith("out_time_ms=")) {
          const ms = parseInt(line.split("=")[1], 10);
          if (!isNaN(ms) && durationSec > 0) {
            const currentSec = ms / 1e6;
            const percent = (currentSec / durationSec) * 100;
            if (percent > lastPercent && percent <= 100) {
              lastPercent = percent;
              drawProgressBar(percent);
            }
          }
        } else if (line.startsWith("duration=")) {
          const d = parseFloat(line.split("=")[1]);
          if (!isNaN(d) && d > 0) durationSec = d > 1e6 ? d / 1e6 : d;
        }
      }
    });

    ff.on("error", (err) => reject(err));
    ff.on("close", (code) => {
      if (durationSec > 0) {
        drawProgressBar(100);
        process.stdout.write("\n");
      }
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}`));
    });
  });
}

async function main() {
  let pageUrl = process.argv[2];
  let outputFile = process.argv[3] || "output.mp4";

  if (!pageUrl) {
    console.log(`${c.blue}${c.bright} Myket Video Downloader${c.reset}\n`);
    pageUrl = await ask("Myket video URL");
    if (!pageUrl) {
      console.log(`${c.red}No URL entered.${c.reset}`);
      process.exit(1);
    }
    outputFile = await ask("Output filename", "output.mp4") || "output.mp4";
  }

  const streamUrl = myketUrlToStreamUrl(pageUrl);
  if (!streamUrl) {
    console.error(`${c.red}Invalid Myket URL.${c.reset} It should look like:`);
    console.error(`${c.gray}https://myket.ir/video/v-XXXX/slug${c.reset}`);
    process.exit(1);
  }

  console.log(`${c.dim}Stream URL:${c.reset} ${c.cyan}${streamUrl}${c.reset}`);

  const hasFfmpeg = await isFfmpegAvailable();
  if (!hasFfmpeg) {
    console.error(`${c.red}FFmpeg is not installed.${c.reset} Install:`);
    console.error(`  ${c.yellow}Windows:${c.reset} choco install ffmpeg`);
    console.error(`  ${c.yellow}Linux:${c.reset}   sudo apt install ffmpeg`);
    console.error(`  ${c.yellow}Mac:${c.reset}     brew install ffmpeg`);
    process.exit(1);
  }

  const outPath = path.isAbsolute(outputFile) ? outputFile : path.join(process.cwd(), outputFile);
  console.log(`${c.yellow}Downloading...${c.reset} ${c.dim}${outPath}${c.reset}\n`);

  try {
    await downloadWithFfmpeg(streamUrl, outPath);
    console.log(`\n${c.green}${c.bright}Download complete:${c.reset} ${c.green}${outPath}${c.reset}`);
  } catch (err) {
    console.error(`\n${c.red}Error:${c.reset} ${err.message}`);
    process.exit(1);
  }
}

main();
