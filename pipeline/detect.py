"""Detect faces in every photo, compute ArcFace embeddings, save face crops and photo thumbnails.

Usage: python -I detect.py <gallery_dir>
Outputs (inside gallery_dir):
  thumbs/<id>.jpg        grid thumbnails (long edge 900px)
  faces/<face_id>.jpg    square face crops (192px)
  data/faces.json        one record per detected face
  data/embeddings.npy    L2-normalised 512-d embeddings, row i = faces.json[i]
  data/processed.json    photo ids already done (re-runs only process new photos)
"""
import json
import sys
import time
from pathlib import Path

import cv2
import numpy as np
from insightface.app import FaceAnalysis

root = Path(sys.argv[1]).resolve()
img_dir, thumb_dir, face_dir, data_dir = (root / d for d in ("images", "thumbs", "faces", "data"))
for d in (thumb_dir, face_dir, data_dir):
    d.mkdir(exist_ok=True)

manifest = json.loads((data_dir / "manifest.json").read_text())

app = FaceAnalysis(name="buffalo_l", allowed_modules=["detection", "recognition"],
                   providers=["CPUExecutionProvider"])
# Large detection canvas so small faces in crowd shots are still found.
app.prepare(ctx_id=-1, det_size=(1280, 1280), det_thresh=0.5)

# Incremental: keep results for photos already processed, only run new ones.
done_path = data_dir / "processed.json"
done = set(json.loads(done_path.read_text())) if done_path.exists() else set()
faces, embs = [], []
if done and (data_dir / "faces.json").exists():
    faces = json.loads((data_dir / "faces.json").read_text())
    embs = list(np.load(data_dir / "embeddings.npy"))
    keep = [i for i, f in enumerate(faces) if f["photo"] in done]
    faces, embs = [faces[i] for i in keep], [embs[i] for i in keep]
print(f"{len(done)} photos already processed, {len(faces)} faces kept", flush=True)

t0 = time.time()
for n, photo in enumerate(manifest):
    pid = photo["id"]
    if pid in done:
        continue
    img = cv2.imread(str(img_dir / f"{pid}.jpg"))
    if img is None:
        print("missing", pid, flush=True)
        continue
    h, w = img.shape[:2]
    photo["w"], photo["h"] = w, h

    tp = thumb_dir / f"{pid}.jpg"
    if not tp.exists():
        s = 900 / max(w, h)
        cv2.imwrite(str(tp), cv2.resize(img, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA),
                    [cv2.IMWRITE_JPEG_QUALITY, 82])

    for k, f in enumerate(app.get(img)):
        x1, y1, x2, y2 = (float(v) for v in f.bbox)
        size = min(x2 - x1, y2 - y1)
        fid = f"{pid}_{k}"
        # square crop with margin around the face
        cx, cy, half = (x1 + x2) / 2, (y1 + y2) / 2, max(x2 - x1, y2 - y1) * 0.8
        a, b = int(max(cx - half, 0)), int(max(cy - half, 0))
        c, d = int(min(cx + half, w)), int(min(cy + half, h))
        crop = img[b:d, a:c]
        if crop.size:
            cv2.imwrite(str(face_dir / f"{fid}.jpg"), cv2.resize(crop, (192, 192), interpolation=cv2.INTER_AREA),
                        [cv2.IMWRITE_JPEG_QUALITY, 85])
        faces.append(dict(id=fid, photo=pid,
                          box=[round(x1 / w, 5), round(y1 / h, 5), round((x2 - x1) / w, 5), round((y2 - y1) / h, 5)],
                          size=round(size, 1), score=round(float(f.det_score), 3)))
        embs.append(f.normed_embedding.astype(np.float32))
    done.add(pid)

    if n % 25 == 0:
        el = time.time() - t0
        print(f"{n + 1}/{len(manifest)} photos, {len(faces)} faces, {el:.0f}s", flush=True)

(data_dir / "manifest.json").write_text(json.dumps(manifest, indent=1))
(data_dir / "faces.json").write_text(json.dumps(faces))
done_path.write_text(json.dumps(sorted(done)))
np.save(data_dir / "embeddings.npy", np.stack(embs) if embs else np.zeros((0, 512), np.float32))
print(f"done: {len(manifest)} photos, {len(faces)} faces in {time.time() - t0:.0f}s")
