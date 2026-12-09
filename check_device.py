"""Mirage Lens: device check.

Checks whether this computer can run Mirage Lens and says what to do next.
Uses only the Python standard library, so it runs before anything is installed.

    python check_device.py            # friendly report
    python check_device.py --json     # machine-readable report (for AI agents)
    python check_device.py --smoke    # also run the model once (after setup)

Exit code: 0 = ready or ready-to-install, 1 = something blocks setup.
"""
from __future__ import annotations

import json
import os
import platform
import shutil
import socket
import struct
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VENV_PY = ROOT / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
SUPPORTED = {  # platforms the Cactus engine ships binaries for
    ("Windows", "x86_64"), ("Windows", "arm64"),
    ("Darwin", "arm64"),
    ("Linux", "x86_64"), ("Linux", "arm64"),
}


def arch() -> str:
    m = platform.machine().lower()
    return {"amd64": "x86_64", "x64": "x86_64", "aarch64": "arm64", "arm64": "arm64"}.get(m, m)


def ram_gb():
    try:
        if os.name == "nt":
            import ctypes

            class MS(ctypes.Structure):
                _fields_ = [("l", ctypes.c_ulong), ("load", ctypes.c_ulong), ("total", ctypes.c_ulonglong),
                            ("avail", ctypes.c_ulonglong), ("a", ctypes.c_ulonglong), ("b", ctypes.c_ulonglong),
                            ("c", ctypes.c_ulonglong), ("d", ctypes.c_ulonglong), ("e", ctypes.c_ulonglong)]
            s = MS(); s.l = ctypes.sizeof(MS)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(s))
            return round(s.total / 2**30, 1)
        if sys.platform == "darwin":
            return round(int(subprocess.check_output(["sysctl", "-n", "hw.memsize"])) / 2**30, 1)
        return round(os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES") / 2**30, 1)
    except Exception:
        return None


def cameras():
    try:
        if os.name == "nt":
            out = subprocess.check_output(["powershell", "-NoProfile", "-Command",
                                           "Get-CimInstance Win32_PnPEntity | Where-Object { $_.PNPClass -eq 'Camera' -or ($_.PNPClass -eq 'Image' -and $_.Name -match 'cam') } | Select-Object -ExpandProperty Name"],
                                          text=True, timeout=20, stderr=subprocess.DEVNULL)
            return [l.strip() for l in out.splitlines() if l.strip()]
        if sys.platform == "darwin":
            out = subprocess.check_output(["system_profiler", "SPCameraDataType"], text=True, timeout=20)
            return [l.strip().rstrip(":") for l in out.splitlines() if l.startswith("    ") and l.strip().endswith(":")]
        return sorted(str(p) for p in Path("/dev").glob("video*"))
    except Exception:
        return None


def online(url: str) -> bool:
    try:
        urllib.request.urlopen(urllib.request.Request(url, method="HEAD", headers={"User-Agent": "mirage-lens-check"}), timeout=8)
        return True
    except Exception as e:
        return getattr(e, "code", None) is not None  # an HTTP error still means we reached it


def port_free(port=8765) -> bool:
    with socket.socket() as s:
        try:
            s.bind(("127.0.0.1", port)); return True
        except OSError:
            return False


def venv_info():
    if not VENV_PY.exists():
        return {"exists": False}
    code = "import json,importlib.metadata as m\ntry: v=m.version('cactus-compute')\nexcept Exception: v=None\nprint(json.dumps({'cactus':v}))"
    try:
        out = subprocess.check_output([str(VENV_PY), "-c", code], text=True, timeout=60)
        return {"exists": True, **json.loads(out.strip().splitlines()[-1])}
    except Exception as e:
        return {"exists": True, "cactus": None, "error": str(e)}


def smoke():
    code = r"""
import os, time, json, io
os.environ['CACTUS_TELEMETRY']='0'
from PIL import Image, ImageDraw
import cactus
img = Image.new('RGB', (512, 512), (180, 180, 180)); d = ImageDraw.Draw(img)
d.rectangle([120, 160, 392, 352], fill=(200, 30, 30)); buf = io.BytesIO(); img.save(buf, 'PNG')
t = time.perf_counter(); m = cactus.Mirage(); load = time.perf_counter() - t
t = time.perf_counter(); r = m.describe(buf.getvalue()); run = time.perf_counter() - t
print(json.dumps({'ok': True, 'load_s': round(load, 1), 'run_s': round(run, 2), 'objects': [o.get('name') for o in r.get('objects', [])]}))
"""
    try:
        env = dict(os.environ, CACTUS_TELEMETRY="0", HF_HUB_DISABLE_SYMLINKS_WARNING="1")
        out = subprocess.check_output([str(VENV_PY), "-c", code], text=True, timeout=600, env=env, stderr=subprocess.DEVNULL)
        return json.loads(out.strip().splitlines()[-1])
    except Exception as e:
        return {"ok": False, "error": str(e)}


def main():
    as_json = "--json" in sys.argv
    r: dict = {}
    r["os"] = platform.system()
    r["os_version"] = platform.release()
    r["arch"] = arch()
    r["python"] = platform.python_version()
    r["python_64bit"] = struct.calcsize("P") == 8
    r["ram_gb"] = ram_gb()
    r["free_disk_gb"] = round(shutil.disk_usage(ROOT).free / 2**30, 1)
    r["platform_supported"] = (r["os"], r["arch"]) in SUPPORTED
    r["internet"] = {"pypi": online("https://pypi.org/simple/cactus-compute/"), "huggingface": online("https://huggingface.co")}
    r["cameras"] = cameras()
    r["port_8765_free"] = port_free()
    r["venv"] = venv_info()
    if "--smoke" in sys.argv and r["venv"].get("cactus"):
        r["smoke_test"] = smoke()

    problems, next_steps = [], []
    py = tuple(int(x) for x in r["python"].split(".")[:2])
    if not r["platform_supported"]:
        problems.append(f"{r['os']} {r['arch']} is not supported by the Cactus engine (supported: Windows x64/ARM, Apple Silicon Mac, Linux x64/ARM).")
    if py < (3, 9) or not r["python_64bit"]:
        problems.append(f"Python {r['python']} {'(32-bit) ' if not r['python_64bit'] else ''}is too old or not 64-bit. Install 64-bit Python 3.10-3.13 from python.org.")
    if r["free_disk_gb"] < 1:
        problems.append("Less than 1 GB of free disk space.")
    if r["ram_gb"] is not None and r["ram_gb"] < 2:
        problems.append("Less than 2 GB of RAM.")
    if not r["venv"].get("cactus"):
        if not (r["internet"]["pypi"] and r["internet"]["huggingface"]):
            problems.append("No internet: the first setup needs to download about 60 MB (packages + model). Later runs work offline.")
        next_steps.append("Run the launcher: start.bat (Windows) or ./start.sh (macOS/Linux). It installs everything on first run.")
    else:
        next_steps.append("Everything is installed. Start the app with start.bat (Windows) or ./start.sh (macOS/Linux).")
    if not r["port_8765_free"]:
        next_steps.append("Port 8765 is busy (maybe the app is already running). The app will pick the next free port.")
    if r["cameras"] == []:
        next_steps.append("No camera found: photos, videos and screen sharing still work.")
    if r.get("smoke_test") and not r["smoke_test"].get("ok"):
        problems.append("The model test failed: " + r["smoke_test"].get("error", "unknown error"))

    r["ready"] = not problems and bool(r["venv"].get("cactus"))
    r["can_install"] = not problems
    r["problems"], r["next_steps"] = problems, next_steps

    if as_json:
        print(json.dumps(r, indent=2))
    else:
        ok, bad = "OK ", "!! "
        print("\n  Mirage Lens: device check\n")
        print(f"  {ok if r['platform_supported'] else bad}System:   {r['os']} {r['os_version']} ({r['arch']})")
        print(f"  {ok if py >= (3, 9) and r['python_64bit'] else bad}Python:   {r['python']}{'' if r['python_64bit'] else ' (32-bit)'}")
        print(f"  {ok}Memory:   {r['ram_gb']} GB RAM, {r['free_disk_gb']} GB free disk")
        net = r["internet"]["pypi"] and r["internet"]["huggingface"]
        print(f"  {ok if net else bad}Internet: {'reachable' if net else 'not reachable (needed only for the first setup)'}")
        cams = r["cameras"]
        print(f"  {ok}Cameras:  {', '.join(cams) if cams else ('none found' if cams == [] else 'unknown')}")
        v = r["venv"]
        print(f"  {ok if v.get('cactus') else '.. '}Installed: {'yes, cactus-compute ' + v['cactus'] if v.get('cactus') else 'not yet'}")
        if r.get("smoke_test"):
            s = r["smoke_test"]
            print(f"  {ok if s.get('ok') else bad}Model test: " + (f"loaded in {s['load_s']}s, one look took {s['run_s']}s" if s.get("ok") else s.get("error", "")))
        print()
        for p in problems:
            print("  Problem:", p)
        for n in next_steps:
            print("  Next:", n)
        print("\n  RESULT:", "READY" if r["ready"] else ("READY TO INSTALL" if r["can_install"] else "CANNOT INSTALL YET"), "\n")
    sys.exit(0 if r["can_install"] else 1)


if __name__ == "__main__":
    main()
