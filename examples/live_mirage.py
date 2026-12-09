"""Run Mirage on a live camera or a recorded video.

The video plays at full frame rate. Mirage runs in a background thread on the
latest frame, and its boxes/labels/OCR are drawn over the video until the next
result arrives (~1.5-3 s per result on this PC's CPU).

  .venv/Scripts/python examples/live_mirage.py                 # webcam 0
  .venv/Scripts/python examples/live_mirage.py --source 1      # another camera
  .venv/Scripts/python examples/live_mirage.py --source clip.mp4 --out annotated.mp4
  .venv/Scripts/python examples/live_mirage.py --source clip.mp4 --every 2 --jsonl log.jsonl --no-display
Needs OpenCV:  pip install opencv-python   ·   Press q to quit.
"""
import argparse, json, os, threading, time
os.environ.setdefault("CACTUS_TELEMETRY", "0")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
import cv2, cactus

ap = argparse.ArgumentParser()
ap.add_argument("--source", default="0", help="camera index or video path")
ap.add_argument("--every", type=float, default=0, help="video files: analyse one frame every N seconds of video (0 = as fast as possible)")
ap.add_argument("--fast", action="store_true", help="objects + boxes only (about 2x faster)")
ap.add_argument("--out", help="write annotated video here")
ap.add_argument("--jsonl", help="append each result (with timestamp) to this file")
ap.add_argument("--no-display", action="store_true")
a = ap.parse_args()

src = int(a.source) if a.source.isdigit() else a.source
is_file = not isinstance(src, int)
cap = cv2.VideoCapture(src, cv2.CAP_DSHOW) if not is_file else cv2.VideoCapture(src)
if not cap.isOpened():
    raise SystemExit(f"cannot open {a.source}")
fps = cap.get(cv2.CAP_PROP_FPS) or 30

opts = dict(sections=["objects", "text"], fields=["bbox", "score"], max_tokens=24) if a.fast else {}
vision = cactus.Mirage()
latest = {"res": None, "t": 0.0, "ms": 0}
busy = threading.Lock()
log = open(a.jsonl, "a", encoding="utf-8") if a.jsonl else None

def analyse(frame, ts):
    with busy:
        t = time.perf_counter()
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        res = vision.describe(rgb, **opts)
        latest.update(res=res, t=ts, ms=int((time.perf_counter() - t) * 1000))
        if log:
            log.write(json.dumps({"t": round(ts, 2), **res}, ensure_ascii=False) + "\n"); log.flush()

def draw(frame, res):
    h, w = frame.shape[:2]
    sx, sy = w / 1000, h / 1000  # Mirage boxes are on a 0-1000 grid
    for o in res.get("objects", []):
        x1, y1, x2, y2 = o["bbox"]
        p1, p2 = (int(x1 * sx), int(y1 * sy)), (int(x2 * sx), int(y2 * sy))
        cv2.rectangle(frame, p1, p2, (0, 220, 0), 2)
        cv2.putText(frame, f'{o.get("name","?")} {o.get("score",0):.2f}', (p1[0], max(15, p1[1] - 6)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 220, 0), 2)
    for t in res.get("text", []):
        x1, y1, x2, y2 = t["bbox"]
        cv2.rectangle(frame, (int(x1 * sx), int(y1 * sy)), (int(x2 * sx), int(y2 * sy)), (0, 160, 255), 2)
        cv2.putText(frame, t["string"], (int(x1 * sx), int(y2 * sy) + 18), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 160, 255), 2)
    scene = res.get("scene") or {}
    if scene:
        cv2.putText(frame, ", ".join(f"{k}: {v}" for k, v in scene.items())[:90], (10, h - 12),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)

writer, idx, next_ts, threads = None, 0, 0.0, []
while True:
    ok, frame = cap.read()
    if not ok:
        break
    ts = idx / fps if is_file else time.time()
    idx += 1
    if is_file and a.every:
        # deterministic sampling for recordings: wait for each analysis
        if ts >= next_ts:
            analyse(frame, ts); next_ts += a.every
    elif not busy.locked():
        th = threading.Thread(target=analyse, args=(frame.copy(), ts), daemon=True); th.start(); threads.append(th)
    if latest["res"]:
        draw(frame, latest["res"])
    cv2.putText(frame, f'mirage {latest["ms"]} ms', (10, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 0), 2)
    if a.out:
        if writer is None:
            writer = cv2.VideoWriter(a.out, cv2.VideoWriter_fourcc(*"mp4v"), fps, frame.shape[1::-1])
        writer.write(frame)
    if not a.no_display:
        cv2.imshow("Mirage", frame)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

for th in threads: th.join()
cap.release()
if writer: writer.release()
if log: log.close()
cv2.destroyAllWindows()
