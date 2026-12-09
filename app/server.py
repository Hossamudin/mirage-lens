"""Mirage Lens local server.

Serves the web UI and runs Cactus Mirage on images the browser sends.
Everything stays on this computer: it listens on 127.0.0.1 only.

    python app/server.py              # opens the browser
    python app/server.py --port 9000 --no-browser
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import socket
import sys
import threading
import time
import traceback
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

os.environ.setdefault("CACTUS_TELEMETRY", "0")
os.environ.setdefault("DO_NOT_TRACK", "1")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ.setdefault("HF_HUB_VERBOSITY", "error")

sys.path.insert(0, str(Path(__file__).resolve().parent))
import llm  # noqa: E402  (optional AI chat)

WEB = Path(__file__).resolve().parent / "web"
LANGUAGES = {"en", "de", "fr", "es", "it", "nl", "pl"}
MAX_BODY = 25 * 1024 * 1024

state = {"status": "loading", "message": "Preparing the vision model…", "model": None,
         "version": None, "started": time.time(), "runs": 0, "last_ms": None}
model_lock = threading.Lock()


def load_model():
    try:
        import cactus
        state["version"] = getattr(cactus, "__version__", None)
        state["message"] = "Downloading / loading Mirage (first run downloads about 25 MB)…"
        t = time.perf_counter()
        state["model"] = cactus.Mirage()
        state["status"] = "ready"
        state["message"] = f"Ready (loaded in {time.perf_counter() - t:.1f}s)"
    except Exception as exc:  # shown in the UI so non-technical users see what went wrong
        state["status"] = "error"
        state["message"] = f"Could not load the model: {exc}"
        traceback.print_exc()


def build_options(mode: str, s: dict) -> dict:
    opts: dict = {"mask_format": "polygons"}
    conf = s.get("conf")
    if isinstance(conf, (int, float)) and 0 <= conf <= 1:
        opts["conf"] = float(conf)
    text_conf = s.get("text_conf")
    if isinstance(text_conf, (int, float)) and 0 <= text_conf <= 1:
        opts["text_conf"] = float(text_conf)
    mo = s.get("max_objects")
    if isinstance(mo, int) and mo > 0:
        opts["max_objects"] = mo
    if mode == "objects" or mode == "find":
        opts["sections"] = ["objects", "regions"]
    elif mode == "text":
        opts["sections"] = ["text"]
    elif mode == "scene":
        opts["sections"] = ["scene", "relations", "events", "reasoning"]
    return opts


def build_form(rows) -> dict:
    """UI question rows -> Mirage form. Types: yesno, choice, count, text."""
    form = {}
    for row in rows or []:
        q = str(row.get("question", "")).strip()[:120]
        if not q or q in form:
            continue
        kind = row.get("type")
        if kind == "yesno":
            form[q] = {"enum": ["yes", "no"]}
        elif kind == "choice":
            bad = set(";|=#@$*\n")
            choices = [c.strip() for c in str(row.get("choices", "")).split(",")]
            choices = list(dict.fromkeys(c for c in choices if c and not (set(c) & bad)))
            if len(choices) >= 2:
                form[q] = {"enum": choices[:12]}
        elif kind == "count":
            lo, hi = int(row.get("min", 0) or 0), int(row.get("max", 10) or 10)
            lo, hi = max(0, min(lo, hi)), max(lo + 1, min(hi, 50))
            form[q] = {"type": "integer", "minimum": lo, "maximum": hi}
        elif kind == "text":
            form[q] = {"type": "string", "maxLength": 40}
    return form


def analyze(payload: dict) -> dict:
    if state["status"] != "ready":
        return {"error": state["message"], "status": state["status"]}
    data_url = payload.get("image", "")
    if "," in data_url:
        data_url = data_url.split(",", 1)[1]
    try:
        image = base64.b64decode(data_url, validate=False)
    except Exception:
        return {"error": "The image could not be read."}
    if not image:
        return {"error": "No image was sent."}

    mode = payload.get("mode", "describe")
    s = payload.get("settings") or {}
    lang = s.get("language") if s.get("language") in LANGUAGES else None
    keywords = [k.strip() for k in str(s.get("keywords", "")).split(",") if k.strip()][:20] or None

    model = state["model"]
    t = time.perf_counter()
    with model_lock:
        if mode == "ask":
            form = build_form(payload.get("questions"))
            if not form:
                return {"error": "Add at least one question first."}
            result = model.describe(image, form=form, language=lang)
        else:
            result = model.describe(image, language=lang, keywords=keywords, **build_options(mode, s))
    ms = int((time.perf_counter() - t) * 1000)
    state["runs"] += 1
    state["last_ms"] = ms
    return {"result": result, "ms": ms, "mode": mode}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(WEB), **kw)

    def log_message(self, fmt, *args):  # keep the console calm for non-technical users
        if "/api/" in (self.path or "") and not self.path.startswith("/api/status"):
            sys.stderr.write("  %s\n" % (fmt % args))

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def _json(self, code: int, obj: dict):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _trusted(self) -> bool:
        """Only our own page may use the API: the Host must be this computer
        (blocks DNS-rebinding) and any Origin must match it (blocks other sites)."""
        host = self.headers.get("Host", "")
        if host.rsplit(":", 1)[0] not in ("127.0.0.1", "localhost", "[::1]"):
            return False
        origin = self.headers.get("Origin")
        return not origin or origin.split("://", 1)[-1] == host

    def _body(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_BODY:
            raise ValueError("Request too large (max 25 MB).")
        return json.loads(self.rfile.read(length))

    def do_GET(self):
        if self.path.startswith("/api/"):
            if not self._trusted():
                return self._json(403, {"error": "forbidden"})
            if self.path.startswith("/api/status"):
                return self._json(200, {k: v for k, v in state.items() if k != "model"})
            if self.path.startswith("/api/llm/config"):
                return self._json(200, llm.public_config())
            if self.path.startswith("/api/llm/models"):
                try:
                    return self._json(200, llm.models())
                except Exception as exc:
                    return self._json(502, {"error": f"Could not load the model list: {exc}"})
            return self._json(404, {"error": "not found"})
        return super().do_GET()

    def do_POST(self):
        if not self._trusted():
            return self._json(403, {"error": "forbidden"})
        try:
            payload = self._body()
        except ValueError as exc:
            return self._json(413, {"error": str(exc)})
        except Exception:
            return self._json(400, {"error": "Bad request."})
        try:
            if self.path == "/api/analyze":
                out = analyze(payload)
                return self._json(200 if "error" not in out else 400, out)
            if self.path == "/api/llm/config":
                return self._json(200, llm.update_config(payload))
            if self.path == "/api/llm/test":
                return self._json(200, llm.test_key())
            if self.path == "/api/chat":
                self.send_response(200)
                self.send_header("Content-Type", "text/event-stream; charset=utf-8")
                self.send_header("Connection", "close")
                self.end_headers()

                def write(chunk: bytes):
                    self.wfile.write(chunk)
                    self.wfile.flush()
                try:
                    llm.stream_chat(payload, write)
                except (BrokenPipeError, ConnectionResetError):
                    pass  # the user pressed Stop
                return
            return self._json(404, {"error": "not found"})
        except ValueError as exc:
            return self._json(400, {"error": str(exc)})
        except Exception as exc:
            traceback.print_exc()
            return self._json(500, {"error": f"Something went wrong: {exc}"})


def free_port(preferred: int) -> int:
    for port in [preferred] + list(range(preferred + 1, preferred + 50)):
        with socket.socket() as s:
            try:
                s.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--no-browser", action="store_true")
    a = ap.parse_args()
    threading.Thread(target=load_model, daemon=True).start()
    port = free_port(a.port)
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    url = f"http://127.0.0.1:{port}/"
    print("\n  Mirage Lens is running.")
    print(f"  Open this in your browser:  {url}")
    print("  Keep this window open while you use it. Close it to stop.\n", flush=True)
    if not a.no_browser and os.environ.get("MIRAGE_NO_BROWSER") != "1":
        threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
