<div align="center">

# 📥 Myket Video Downloader

**Download videos from Myket.ir** — convert page URLs to direct HLS streams and save as MP4 with FFmpeg.

![Node](https://img.shields.io/badge/Node.js-14+-339933?style=flat-square&logo=node.js&logoColor=white)
![FFmpeg](https://img.shields.io/badge/FFmpeg-required-green?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

</div>

---

## ✨ Features

| Feature | Description |
|--------|-------------|
| **Interactive mode** | Run with no args — get prompted for URL and output filename |
| **CLI mode** | Pass URL (and optional filename) as arguments |
| **Progress bar** | Colored progress bar while downloading |
| **No subscription** | Uses the public stream URL conversion method |

---

## 📋 Prerequisites

| Requirement | Install |
|-------------|---------|
| **Node.js** (v14+) or **Python** (3.8+) | [nodejs.org](https://nodejs.org) / python.org |
| **FFmpeg** | See below |

<details>
<summary><strong>Install FFmpeg</strong></summary>

| OS | Command |
|----|---------|
| Windows | `choco install ffmpeg` |
| Linux | `sudo apt install ffmpeg` |
| macOS | `brew install ffmpeg` |

</details>

---

## 📁 Project structure

```text
├── README.md           # This file (only .md in root)
├── nodejs-version/     # Node.js implementation
│   ├── index.js
│   ├── package.json
│   └── assets/
│       └── screenshot.png
└── python-version/      # Python implementation
    ├── main.py
    ├── requirements.txt
    └── README.md
```

---

## 🚀 Usage

### Node.js ([nodejs-version/](nodejs-version/))

**Interactive:** from `nodejs-version/` run `node index.js` or `npm start`.

**CLI:**

```bash
cd nodejs-version
node index.js "<myket-video-url>" [output.mp4]
```

### Python ([python-version/](python-version/))

**Interactive:** from `python-version/` run `python main.py`.

**CLI:**

```bash
cd python-version
python main.py "<myket-video-url>" [output.mp4]
```

> Omit the output filename to use `output.mp4`. Example URL: `https://myket.ir/video/v-R6HOEIY351/batman-v-superman-dawn-of-justice`

---

## 🔧 How it works

1. **Copy** the video page URL from the Myket website (address bar).
2. The script **converts** it to the direct m3u8 stream:
   - `v-` → `mv-`
   - slug at the end → `source/master.m3u8`
3. **FFmpeg** downloads the HLS stream and writes an MP4 file with a progress bar.

| Step | Example |
|------|---------|
| Page URL | `https://myket.ir/video/v-R6HOEIY351/batman-v-superman-dawn-of-justice` |
| Stream URL | `https://myket.ir/video/mv-R6HOEIY351/source/master.m3u8` |

---

## 📸 Screenshot

![Myket Video Downloader — interactive prompts and stream URL](nodejs-version/assets/screenshot.png)

---

## 📄 License

MIT
