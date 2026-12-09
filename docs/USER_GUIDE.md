# Mirage Lens: user guide

*No technical knowledge needed.* · [العربية](USER_GUIDE.ar.md)

## 1. Install (once)

1. On the GitHub page, click the green **Code** button → **Download ZIP**.
2. Right-click the ZIP → **Extract All**, and put the folder somewhere easy (e.g. Documents).
3. Open the folder and start the app:
   - **Windows:** double-click **`start.bat`**. If Windows shows *"Windows protected your PC"*, click **More info → Run anyway**: the file is a plain text script you can open and read.
   - **Mac (M1 or newer):** right-click **`start.command`** → **Open** → **Open**.
   - **Linux:** open a terminal in the folder and run `./start.sh`.
4. The first time, a black window installs everything (1–3 minutes). If Python is missing, Windows asks to install it: type **Y** and press Enter.
5. Your browser opens **Mirage Lens**. Keep the black window open while you use the app. Close it to stop.

Next time, just double-click the launcher again: it starts in seconds and works **without internet**.

## 2. Use it in 3 steps

![Main screen](screenshots/app-en.png)

**Step 1: What should it look at?**
- 🖼️ **Photo:** choose a file, drag it into the big area, or copy an image and press **Ctrl+V**.
- 📷 **Camera:** your laptop camera or a webcam. Allow camera access when the browser asks. If you have several cameras, pick one in the list.
- 🖥️ **Screen:** choose a window, a browser tab or your whole screen.
- 🎬 **Video:** a recorded file (MP4, WebM…).

**Step 2: What should it do?**
- ✨ **Describe everything:** a full description.
- 🔲 **Find objects:** boxes and outlines.
- 🔤 **Read text:** signs, labels, screens (English, French, Spanish… letters).
- 🔍 **Look for something:** type things in English, separated by commas: `phone, keys, cup`.
- 💬 **Ask questions:** pick a template or write your own questions **in English**:
  - **Yes / No:** "Is the door open?"
  - **Pick one answer:** "Is it day or night?" with answers `day, night`
  - **How many:** "How many people are there?" from 0 to 10

**Step 3: Press ✨ Analyze.** For camera, screen and video you can also:
- **▶ Start live:** keeps checking every few seconds (choose how often in *More settings*).
- **🎞️ Scan whole video:** goes through a recording and builds a **Timeline**.

## 3. Reading the results

- **Summary:** a simple sentence. Press 🔊 to hear it. Hover an object in the list to highlight it in the picture.
- **Answers:** your questions with confidence bars. *"Not sure"* means the model honestly doesn't know.
- **Timeline:** every live check or video moment. Click one to go back to it. Export to **CSV** (opens in Excel) or **JSON**.
- **Data:** the raw result, for developers.
- **⬇ Save picture:** saves the image with the boxes drawn on it.

**More settings** (step 3 on the left):
- *How sure it must be:* move it left to see more things, right to see only sure things.
- *Alert me when it sees:* e.g. `person`. The app beeps and marks the timeline.
- *Read results aloud:* speaks during live mode.
- *Description language:* English, Deutsch, Français, Español, Italiano, Nederlands, Polski.

## 4. Optional: AI Chat ✦

Ask follow-up questions in **any language** (Arabic too), get captions, translations and explanations.

1. Go to **[openrouter.ai/keys](https://openrouter.ai/keys)**, sign up for free and create a key.
2. In the app, open the **✦ AI Chat** tab, paste the key, press **Save**.
3. Ask. Tick **Send the picture too** to let the AI look at the image (models marked 👁).

Change the model: click its name at the top of the chat. **Free only** is on by default. Free models have a daily limit. If you see "rate-limited", wait a minute or pick another one.

Full privacy: install [Ollama](https://ollama.com) or [LM Studio](https://lmstudio.ai), then in **⚙ AI settings** choose **Another provider** and enter `http://localhost:11434/v1` (Ollama) or `http://localhost:1234/v1` (LM Studio).

## 5. Ideas to try

| Idea | How |
|---|---|
| "What's on my desk?" | Camera + ✨ Describe everything |
| Works offline | Turn Wi-Fi off and analyze again |
| Find my keys | 🔍 Look for something: `keys, phone, wallet` |
| Count people | 💬 Ask questions → *Quick check* template |
| Home or shop security | Camera + Start live + alert `person` → export CSV |
| What happened in a video? | 🎞️ Scan whole video → AI Chat: "Summarize what happened over time" |
| Shop shelf check | Photo + *Shop shelf* template |
| Social media caption | Photo → AI Chat: "Write an Instagram caption in Egyptian Arabic" |
| Translate a sign or menu | 🔤 Read text → AI Chat: "Translate the text into Arabic" |
| Help someone who can't see well | Camera + live + **Read results aloud** |

## 6. Problems?

| Problem | Solution |
|---|---|
| "Python is not installed" | Let the launcher install it (Windows), or install from [python.org](https://www.python.org/downloads/) and tick **Add python.exe to PATH**. |
| Camera doesn't start | Click the camera icon in the browser's address bar → **Allow**. Close Zoom/Teams if they use the camera. |
| Page says "App stopped" | You closed the black window. Double-click the launcher again. |
| It's slow | Normal on older laptops (2–5 s per look). Use *Find objects* or a longer live interval. |
| Wrong answers | It's a small model. Use good lighting and bring objects closer. Prefer yes/no and count questions. |
| Arabic text isn't read | The vision model reads Latin letters only. Use AI Chat with a 👁 model and the picture ticked. |

Still stuck? Run `python check_device.py` in the folder and share the result in a GitHub issue.

---
Made by **Hossamudin Hassan**, free for the community. Powered by the open [Cactus Mirage](https://huggingface.co/Cactus-Compute/mirage) model.
