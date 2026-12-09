# AGENTS.md: setup guide for AI coding agents

You are helping someone, possibly non-technical, run **Mirage Lens**: a local web app that runs the Cactus **Mirage** vision model on their computer, with an optional AI chat. Follow these steps in order. Explain what you're doing in plain language, and ask before anything that changes their system outside this folder.

## 1. Check the device

Run with whatever Python exists (standard library only, safe to run before setup):

```bash
python check_device.py --json      # or: py check_device.py --json   /   python3 check_device.py --json
```

Read the JSON:

| Field | Meaning / action |
|---|---|
| `platform_supported: false` | Stop. Explain that Mirage's engine supports Windows x64/ARM, Apple Silicon Macs and Linux x64/ARM only (not Intel Macs, not 32-bit). |
| `python` < 3.9 or `python_64bit: false` | Python must be installed or updated: 64-bit, 3.10–3.13 recommended. See step 2. |
| `internet.pypi` / `internet.huggingface` false | First setup needs internet (about 60 MB). Ask the user to connect. |
| `venv.cactus` set | Already installed. Skip to step 4. |
| `cameras` empty | Fine. Photos, videos and screen sharing still work. Mention it. |
| `problems` / `next_steps` | Human-readable summary. Relay it to the user. |

If no Python is found at all, go to step 2.

## 2. Python (only if missing or too old)

Ask the user before installing system software. Then:

- **Windows:** `winget install -e --id Python.Python.3.12 --accept-source-agreements --accept-package-agreements` (or tell them to install from https://www.python.org/downloads/ and tick **"Add python.exe to PATH"**). Open a new shell afterwards.
- **macOS (Apple Silicon):** `brew install python@3.12` if Homebrew exists, otherwise python.org.
- **Linux:** the distro package, e.g. `sudo apt install python3 python3-venv`.

## 3. Install (inside this folder only)

The launchers do this automatically. To do it yourself:

```bash
python -m venv .venv
# Windows
.venv\Scripts\python -m pip install --upgrade pip
.venv\Scripts\python -m pip install -r requirements.txt
# macOS / Linux
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install -r requirements.txt
```

The model weights (about 22 MB) and the engine download automatically on the first model load into the Hugging Face cache (`~/.cache/huggingface`).

## 4. Verify

```bash
python check_device.py --smoke
```

Expected: `RESULT: READY` and a model test line such as "one look took 2.2s". If the smoke test fails, see Troubleshooting.

## 5. Start the app

- Easiest for the user: **double-click `start.bat`** (Windows) / **`start.command`** (macOS) / run **`./start.sh`** (Linux).
- Or directly: `.venv/Scripts/python app/server.py` (Windows) / `.venv/bin/python app/server.py`. Add `--no-browser` and `--port N` as needed.

The server listens on `http://127.0.0.1:8765/` (next free port if busy). Check `GET /api/status` until `"status": "ready"`. It runs in the foreground, so start it in the background or in a separate terminal if you need to keep working.

Then tell the user: the app is open in their browser; pick **Photo / Camera / Screen / Video**, pick what to do, press **✨ Analyze**. The **العربية** button switches to Arabic.

## 6. Optional: AI Chat

The user needs their own key from https://openrouter.ai/keys (free account), or a local OpenAI-compatible server (Ollama: `http://localhost:11434/v1`, LM Studio: `http://localhost:1234/v1`).

**Do not ask for, type, paste or store API keys yourself.** Tell the user to paste the key in the app: **✦ AI Chat → paste key → Save**. It's stored in `app/data/settings.json` (git-ignored).

## Rules

- Never commit `app/data/` (it holds the user's API key) or `.venv/`.
- Don't enable Cactus telemetry. The app sets `CACTUS_TELEMETRY=0`.
- Keep the server bound to `127.0.0.1`. Don't expose it to the network unless the user explicitly asks and understands the risk.
- Don't install anything globally except Python itself (with permission).

## Troubleshooting

| Symptom | Fix |
|---|---|
| `pip install` fails building packages | Python version too new or too old. Use 64-bit Python 3.10–3.13 and recreate `.venv`. |
| Model download fails / hangs | Network or proxy. Retry. Set `HF_TOKEN` if rate-limited. Offline machines: copy `~/.cache/huggingface` from a machine that ran it, and set `HF_HUB_OFFLINE=1`. |
| Symlink warnings on Windows | Harmless. Already silenced via `HF_HUB_DISABLE_SYMLINKS_WARNING=1`. |
| Camera doesn't start | The browser blocked it. Click the camera icon in the address bar → Allow. Close other apps using the camera. Use Chrome/Edge. |
| Screen sharing missing | Needs Chrome/Edge/Firefox desktop. Not available on mobile browsers. |
| Page says "App stopped" | The server window was closed. Run the launcher again. |
| AI Chat 401 / 402 / 429 | 401: wrong key. 402: model isn't free, so pick a FREE one. 429: free-model rate limit, so wait or switch model. |
| Opened `index.html` directly and nothing works | The page must be served by `app/server.py`. Use the launcher. |

## Project map

- `app/server.py`: stdlib HTTP server. `/api/analyze` runs Mirage (`describe` / form `extract`), and serves `app/web/`.
- `app/llm.py`: settings, OpenRouter model list (free/vision flags), streaming chat proxy.
- `app/web/`: no-build UI: `app.js` (sources, modes, overlay, timeline), `chat.js` (AI chat), `i18n.js` (EN/AR), `brand.js` (branding).
- `check_device.py`: device check (`--json`, `--smoke`).
- `examples/`: minimal scripts that call `cactus.Mirage()` directly.

Mirage API facts: boxes are `[x1,y1,x2,y2]` on a 0–1000 grid. Options include `sections`, `conf`, `text_conf`, `max_objects`, `mask_format` (`largest|merged|polygons|bitmap`), `language` (en de fr es it nl pl) and `keywords`. Form fields: `{"enum":[…]}`, `{"type":"integer","minimum":a,"maximum":b}`, `{"type":"string","maxLength":n}` (unreliable).
