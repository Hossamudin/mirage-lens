"""Smoke test: run Mirage on one image and time it.
Usage: .venv/Scripts/python examples/test_image.py [image_path]   (needs: pip install opencv-python)
"""
import json, os, sys, time
os.environ.setdefault("CACTUS_TELEMETRY", "0")
import numpy as np, cv2, cactus

path = sys.argv[1] if len(sys.argv) > 1 else None
if path is None:
    # synthetic scene: a red "STOP" sign-ish octagon on a grey background
    img = np.full((512, 512, 3), 180, np.uint8)
    pts = np.array([[200,120],[312,120],[392,200],[392,312],[312,392],[200,392],[120,312],[120,200]])
    cv2.fillPoly(img, [pts], (0, 0, 200))
    cv2.putText(img, "STOP", (165, 285), cv2.FONT_HERSHEY_SIMPLEX, 2.6, (255, 255, 255), 8)
    path = "synthetic.png"; cv2.imwrite(path, img)

t = time.perf_counter(); vision = cactus.Mirage(); print(f"load: {time.perf_counter()-t:.2f}s")
for i in range(3):
    t = time.perf_counter(); r = vision.describe(path); print(f"run {i}: {(time.perf_counter()-t)*1000:.0f} ms")
print(json.dumps(r, indent=2, ensure_ascii=False)[:3000])
