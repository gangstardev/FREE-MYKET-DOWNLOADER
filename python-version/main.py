#!/usr/bin/env python3

import re
import subprocess
import sys
from pathlib import Path

C = {
    "reset": "\033[0m",
    "dim": "\033[2m",
    "bright": "\033[1m",
    "red": "\033[31m",
    "green": "\033[32m",
    "yellow": "\033[33m",
    "blue": "\033[34m",
    "cyan": "\033[36m",
    "gray": "\033[90m",
}


def ask(question: str, default: str = "") -> str:
    suffix = f" ({default})" if default else ""
    reply = input(f"{C['cyan']}?{C['reset']} {question}{C['dim']}{suffix}{C['reset']}: ").strip()
    return reply or default or ""


def myket_url_to_stream_url(page_url: str):
    s = (page_url or "").strip()
    if "myket.ir/video/" not in s:
        return None
    s = s.replace("/video/v-", "/video/mv-")
    s = re.sub(r"/video/mv-([^/]+)/.*$", r"/video/mv-\1/source/master.m3u8", s)
    return s


def is_ffmpeg_available() -> bool:
    try:
        r = subprocess.run(
            ["ffmpeg", "-version"],
            capture_output=True,
            creationflags=subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0,
        )
        return r.returncode == 0
    except (FileNotFoundError, OSError):
        return False


def draw_progress_bar(percent: float, width: int = 30) -> None:
    filled = round((percent / 100) * width)
    bar = "=" * filled + (">" if filled < width else "") + " " * max(0, width - filled - 1)
    pct = min(100, round(percent))
    sys.stdout.write(f"\r  {C['cyan']}[{C['green']}{bar}{C['cyan']}]{C['reset']} {C['bright']}{pct}%{C['reset']}  ")
    sys.stdout.flush()


def download_with_ffmpeg(stream_url: str, output_path: str) -> None:
    args = [
        "ffmpeg", "-i", stream_url,
        "-c", "copy", "-y",
        "-progress", "pipe:1",
        output_path,
    ]
    creationflags = subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0
    proc = subprocess.Popen(
        args,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        text=True,
        creationflags=creationflags,
    )
    duration_sec = 0.0
    last_percent = -1.0

    assert proc.stdout is not None
    for line in proc.stdout:
        line = line.strip()
        if line.startswith("out_time_ms="):
            try:
                ms = int(line.split("=", 1)[1])
                if duration_sec > 0:
                    current_sec = ms / 1e6
                    percent = (current_sec / duration_sec) * 100
                    if percent > last_percent and percent <= 100:
                        last_percent = percent
                        draw_progress_bar(percent)
            except (ValueError, IndexError):
                pass
        elif line.startswith("duration="):
            try:
                d = float(line.split("=", 1)[1])
                if d > 0:
                    duration_sec = d / 1e6 if d > 1e6 else d
            except (ValueError, IndexError):
                pass

    proc.wait()
    if duration_sec > 0:
        draw_progress_bar(100.0)
        sys.stdout.write("\n")
        sys.stdout.flush()
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg exited with code {proc.returncode}")


def main() -> None:
    args = sys.argv[1:]
    page_url = args[0] if args else ""
    output_file = (args[1] if len(args) > 1 else "") or "output.mp4"

    if not page_url:
        print(f"{C['blue']}{C['bright']} Myket Video Downloader{C['reset']}\n")
        page_url = ask("Myket video URL")
        if not page_url:
            print(f"{C['red']}No URL entered.{C['reset']}")
            sys.exit(1)
        output_file = ask("Output filename", "output.mp4") or "output.mp4"

    stream_url = myket_url_to_stream_url(page_url)
    if not stream_url:
        print(f"{C['red']}Invalid Myket URL.{C['reset']} It should look like:", file=sys.stderr)
        print(f"{C['gray']}https://myket.ir/video/v-XXXX/slug{C['reset']}", file=sys.stderr)
        sys.exit(1)

    print(f"{C['dim']}Stream URL:{C['reset']} {C['cyan']}{stream_url}{C['reset']}")

    if not is_ffmpeg_available():
        print(f"{C['red']}FFmpeg is not installed.{C['reset']} Install:", file=sys.stderr)
        print(f"  {C['yellow']}Windows:{C['reset']} choco install ffmpeg", file=sys.stderr)
        print(f"  {C['yellow']}Linux:{C['reset']}   sudo apt install ffmpeg", file=sys.stderr)
        print(f"  {C['yellow']}Mac:{C['reset']}     brew install ffmpeg", file=sys.stderr)
        sys.exit(1)

    out_path = Path(output_file) if Path(output_file).is_absolute() else Path.cwd() / output_file
    print(f"{C['yellow']}Downloading...{C['reset']} {C['dim']}{out_path}{C['reset']}\n")

    try:
        download_with_ffmpeg(stream_url, str(out_path))
        print(f"\n{C['green']}{C['bright']}Download complete:{C['reset']} {C['green']}{out_path}{C['reset']}")
    except Exception as e:
        print(f"\n{C['red']}Error:{C['reset']} {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
