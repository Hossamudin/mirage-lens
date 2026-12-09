<div align="center">

<img src="app/web/logo.svg" width="96" alt="Mirage Lens logo">

# Mirage Lens

**See and understand any photo, camera or screen. Free, private, on your own device.**

By **Hossamudin Hassan** · Free for the community · [العربية](README.ar.md)

</div>

![Mirage Lens describing a street scene](docs/screenshots/app-en.png)

Mirage Lens is a free, easy app built on **[Mirage](https://huggingface.co/Cactus-Compute/mirage)**, a tiny (22 MB) open vision AI model by Cactus Compute. Point it at a photo, your webcam, your screen or a video, and it tells you what it sees: objects with boxes and outlines, text, the scene, and the reasoning behind it. Everything runs **on your computer**. No account, no cloud, no cost.

An **optional AI Chat** lets you ask follow-up questions in any language, Arabic included, using free models from [OpenRouter](https://openrouter.ai) or a local model (Ollama, LM Studio).

## What it can do

| | Feature | What you get |
|---|---|---|
| 🖼️ 📷 🖥️ 🎬 | **Four sources** | A photo (upload, drag, paste), your laptop camera or webcam, your screen (a window or tab), or a recorded video |
| ✨ | **Describe everything** | Scene, objects, text, relations and the model's reasoning, as a plain-language summary you can hear aloud |
| 🔲 | **Find objects** | Coloured boxes and outlines drawn around things |
| 🔤 | **Read text** | Signs, labels, screens (Latin letters) |
| 🔍 | **Look for something** | "phone, keys, wallet" → *Found: phone, keys. Not found: wallet.* |
| 💬 | **Ask questions** | Yes/no, pick one, or how many, with honest confidence bars, plus ready templates (safety, shop shelf, documents…) |
| ▶ | **Live mode** | Keeps checking the camera or screen every few seconds, with **alerts** ("tell me when you see a person") |
| 🎞️ | **Scan a whole video** | A clickable timeline of what appeared when, exportable to CSV/JSON |
| ✦ | **AI Chat (optional)** | Ask about the results, send the picture to vision models, get captions or translations in any language |
| 🌍 | **English & Arabic interface** | One click to switch, with a full right-to-left layout |

![The Arabic interface](docs/screenshots/app-ar.png)

## Install (no technical skills needed)

1. **Download** this project: green **Code** button → **Download ZIP**, then unzip it.
2. **Start it:**
   - **Windows:** double-click **`start.bat`**
   - **Mac (Apple Silicon) / Linux:** double-click **`start.command`** (Mac) or run `./start.sh`
3. The first start installs everything automatically (1–3 minutes, once). Your browser then opens the app.

If Python isn't installed, the launcher offers to install it for you (Windows), or opens the download page.

> 🤖 **Using an AI coding agent?** (Claude Code, Codex, Cursor…) Open this folder and say *"set this project up"*. The agent follows [AGENTS.md](AGENTS.md): it checks the device, installs, starts the app and verifies it.

**Full step-by-step guide with pictures and ideas:** [docs/USER_GUIDE.md](docs/USER_GUIDE.md) · [الدليل بالعربية](docs/USER_GUIDE.ar.md)

### Check your computer first (optional)

```
python check_device.py
```

It tells you whether your system is supported, whether there's enough memory and disk, whether cameras were found, and what to do next.

## Requirements

| | |
|---|---|
| **System** | Windows 10/11 (x64 or ARM), macOS on Apple Silicon (M1 or newer), Linux x64/ARM. *Intel Macs are not supported by the engine.* |
| **Python** | 3.10–3.13, 64-bit (installed automatically on Windows if missing) |
| **Memory / disk** | 2 GB RAM, about 300 MB disk |
| **Internet** | Only for the first setup (about 60 MB). After that it works offline, except the optional AI Chat. |
| **Browser** | Chrome or Edge recommended (camera and screen sharing work best there) |

**Speed:** about 1.5–3 seconds per look on a laptop CPU. Each answer to a question takes about 1 second.

## Optional: AI Chat

1. Get a free key at **[openrouter.ai/keys](https://openrouter.ai/keys)**.
2. In the app, open **✦ AI Chat**, paste the key and press **Save**.
3. Ask anything. Tick **Send the picture too** to let a vision model look at the image itself.

Change models any time: the list shows **FREE** and **👁 can see pictures** badges. Prefer full privacy? Choose **Another provider** and use [Ollama](https://ollama.com) or [LM Studio](https://lmstudio.ai) on your own computer.

Your key is stored only on your computer (`app/data/settings.json`) and is never sent back to the browser.

## Privacy

- Mirage runs **100% locally**. Images never leave your computer.
- The app only accepts connections from your own computer (`127.0.0.1`), and other websites can't use it.
- Cactus telemetry is turned **off**.
- **Only** when you use AI Chat are your question, the text results and (if you tick it) the picture sent to the provider you chose.

## Good to know (limits)

- Text reading supports **Latin letters only**: English, French, Spanish, German, Italian, Dutch, Polish. It can't read Arabic text in images yet, but AI Chat can answer you in Arabic.
- It's a **small model**: great for quick understanding, but double-check anything important. Confidence scores are shown everywhere.
- *Short-text* answers to questions are often wrong. Yes/no, pick-one and count questions work much better.

## Project structure

```
start.bat / start.sh / start.command   one-click launchers
check_device.py                        device check (people and AI agents)
app/server.py                          local server: runs Mirage, serves the UI
app/llm.py                             optional AI Chat (OpenRouter / OpenAI-compatible)
app/web/                               the interface (HTML/CSS/JS, no build step)
  brand.js                             ← change name, tagline and links here
  i18n.js                              ← English/Arabic texts (add languages here)
examples/                              small Python scripts using Mirage directly
docs/                                  user guides and screenshots
AGENTS.md                              instructions for AI coding agents
```

## For developers

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # Windows (use .venv/bin/python on macOS/Linux)
.venv/Scripts/python app/server.py                         # http://127.0.0.1:8765
```

API used by the UI (local only): `POST /api/analyze`, `GET /api/status`, `GET|POST /api/llm/config`, `GET /api/llm/models`, `POST /api/llm/test`, `POST /api/chat` (streaming).

Mirage in three lines of Python:

```python
import cactus
vision = cactus.Mirage()
print(vision.describe("photo.jpg"))
```

## Credits & license

- Made by **Hossamudin Hassan**, free for the community.
- Vision model: **[Mirage](https://huggingface.co/Cactus-Compute/mirage)** and the **[Cactus](https://github.com/cactus-compute/cactus)** engine by Cactus Compute (Apache-2.0).
- Mirage Lens is an independent community project, **not affiliated with Cactus Compute**.
- Code license: [MIT](LICENSE). Use it, share it, build on it.
