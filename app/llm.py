"""Optional AI chat on top of Mirage results, through OpenRouter or any
OpenAI-compatible endpoint (Ollama, LM Studio, ...).

The API key is saved on this computer only (app/data/settings.json) and is
never sent back to the browser. The browser talks to this server, and this
server talks to the provider.
"""
from __future__ import annotations

import json
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data"
SETTINGS = DATA / "settings.json"
OPENROUTER = "https://openrouter.ai/api/v1"
DEFAULT_MODEL = "openrouter/free"
APP_TITLE = "Mirage Lens"
_lock = threading.Lock()
_models_cache: dict = {}


def load() -> dict:
    try:
        return json.loads(SETTINGS.read_text("utf-8"))
    except Exception:
        return {}


def save(cfg: dict) -> None:
    DATA.mkdir(exist_ok=True)
    with _lock:
        SETTINGS.write_text(json.dumps(cfg, indent=2), "utf-8")


def base_url(cfg: dict) -> str:
    return (cfg.get("base_url") or OPENROUTER).rstrip("/")


def is_openrouter(cfg: dict) -> bool:
    return "openrouter.ai" in base_url(cfg)


def public_config() -> dict:
    cfg = load()
    key = cfg.get("api_key") or ""
    return {
        "has_key": bool(key),
        "key_hint": (key[:6] + "…" + key[-4:]) if len(key) > 12 else ("saved" if key else ""),
        "model": cfg.get("model") or DEFAULT_MODEL,
        "base_url": base_url(cfg),
        "provider": "openrouter" if is_openrouter(cfg) else "custom",
        "answer_language": cfg.get("answer_language") or "auto",
    }


def update_config(body: dict) -> dict:
    cfg = load()
    if body.get("clear_key"):
        cfg.pop("api_key", None)
    if isinstance(body.get("api_key"), str) and body["api_key"].strip():
        cfg["api_key"] = body["api_key"].strip()
    if isinstance(body.get("model"), str) and body["model"].strip():
        cfg["model"] = body["model"].strip()[:200]
    if "base_url" in body:
        url = str(body.get("base_url") or "").strip()
        if url and not url.startswith(("http://", "https://")):
            raise ValueError("The address must start with http:// or https://")
        if url and url.rstrip("/") != OPENROUTER:
            cfg["base_url"] = url.rstrip("/")
        else:
            cfg.pop("base_url", None)
        _models_cache.clear()
    if isinstance(body.get("answer_language"), str):
        cfg["answer_language"] = body["answer_language"][:40]
    save(cfg)
    return public_config()


def _headers(cfg: dict) -> dict:
    h = {"Content-Type": "application/json", "User-Agent": "mirage-lens"}
    if cfg.get("api_key"):
        h["Authorization"] = "Bearer " + cfg["api_key"]
    if is_openrouter(cfg):
        h["X-Title"] = APP_TITLE
    return h


def friendly_error(code: int, body: str) -> str:
    try:
        msg = json.loads(body).get("error", {})
        msg = msg.get("message") if isinstance(msg, dict) else str(msg)
    except Exception:
        msg = body[:200]
    hints = {
        401: "The API key was not accepted. Check it in AI settings.",
        402: "This model needs credits on your account. Pick a FREE model in AI settings.",
        403: "The provider refused this request.",
        404: "That model was not found. Pick another one in AI settings.",
        408: "The AI took too long. Try again.",
        429: "Free models are rate-limited. Wait a minute, or pick another model.",
    }
    base = hints.get(code, "The AI provider returned an error.")
    return f"{base} ({code}{': ' + msg if msg else ''})"


def models() -> dict:
    """Models list, simplified and cached for 30 minutes."""
    cfg = load()
    key = base_url(cfg)
    hit = _models_cache.get(key)
    if hit and time.time() - hit[0] < 1800:
        return hit[1]
    req = urllib.request.Request(key + "/models", headers=_headers(cfg))
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.load(r).get("data", [])
    out = []
    for m in data:
        arch = m.get("architecture") or {}
        outs = arch.get("output_modalities") or ["text"]
        if "text" not in outs or "audio" in outs:  # skip music/speech generators
            continue
        ends = m.get("endpoints")
        if ends and "/api/v1/chat/completions" not in ends:
            continue
        p = m.get("pricing") or {}
        free = p.get("prompt") == "0" and p.get("completion") == "0"
        if not is_openrouter(cfg):
            free = True  # local / custom servers have no pricing info
        ins = arch.get("input_modalities") or (["text", "image"] if "vision" in m.get("id", "").lower() else ["text"])
        out.append({
            "id": m.get("id"), "name": m.get("name") or m.get("id"), "free": free,
            "vision": "image" in ins, "context": m.get("context_length"),
            "description": (m.get("description") or "")[:240],
            "price_in": p.get("prompt"), "price_out": p.get("completion"),
        })
    out.sort(key=lambda x: (not x["free"], not x["vision"], x["name"].lower()))
    res = {"models": out, "source": key}
    _models_cache[key] = (time.time(), res)
    return res


def test_key() -> dict:
    cfg = load()
    if is_openrouter(cfg):
        if not cfg.get("api_key"):
            return {"ok": False, "error": "No key saved yet."}
        req = urllib.request.Request(OPENROUTER + "/key", headers=_headers(cfg))
        try:
            with urllib.request.urlopen(req, timeout=15) as r:
                d = json.load(r).get("data", {})
            return {"ok": True, "label": d.get("label"), "free_tier": d.get("is_free_tier"),
                    "usage": d.get("usage"), "limit": d.get("limit")}
        except urllib.error.HTTPError as e:
            return {"ok": False, "error": friendly_error(e.code, e.read().decode("utf-8", "replace"))}
    try:
        n = len(models()["models"])
        return {"ok": True, "label": f"Connected: {n} models found"}
    except Exception as e:
        return {"ok": False, "error": f"Could not reach {base_url(cfg)}: {e}"}


def stream_chat(body: dict, write) -> None:
    """Send a chat request upstream with streaming and forward each SSE line
    to `write(bytes)`. Errors are sent as a final SSE `data: {"error": ...}`."""
    cfg = load()
    if is_openrouter(cfg) and not cfg.get("api_key"):
        write(b'data: {"error": "Add your free OpenRouter key in AI settings first."}\n\n')
        return
    payload = {
        "model": body.get("model") or cfg.get("model") or DEFAULT_MODEL,
        "messages": body.get("messages") or [],
        "stream": True,
        "temperature": 0.4,
    }
    req = urllib.request.Request(base_url(cfg) + "/chat/completions", data=json.dumps(payload).encode("utf-8"),
                                 headers=_headers(cfg), method="POST")
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            for line in r:
                if line.strip():
                    write(line if line.endswith(b"\n") else line + b"\n")
                    if line.startswith(b"data:"):
                        write(b"\n")
    except urllib.error.HTTPError as e:
        msg = friendly_error(e.code, e.read().decode("utf-8", "replace"))
        write(b"data: " + json.dumps({"error": msg}).encode("utf-8") + b"\n\n")
    except (BrokenPipeError, ConnectionResetError):
        raise
    except Exception as e:
        write(b"data: " + json.dumps({"error": f"Could not reach the AI provider: {e}"}).encode("utf-8") + b"\n\n")
