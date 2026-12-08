"""Group detected faces into people and write the gallery index.

Usage: python -I cluster.py <gallery_dir> [distance_threshold]
Reads data/manifest.json, data/faces.json, data/embeddings.npy (and data/names.json if present);
writes data/index.json.

Method: faces that are big and sharp enough are clustered with average-linkage
agglomerative clustering on cosine distance between ArcFace embeddings. Small or
low-confidence faces are then attached to the closest person only when they are
clearly similar. Clusters with a single face are left unassigned.
"""
import json
import sys
from pathlib import Path

import numpy as np
from sklearn.cluster import AgglomerativeClustering

root = Path(sys.argv[1]).resolve()
THRESH = float(sys.argv[2]) if len(sys.argv) > 2 else 0.55   # cosine distance
MIN_SIZE, MIN_SCORE = 40, 0.65      # faces used to form clusters
ATTACH_SIM = 0.5                    # similarity needed to attach a weak face
ATTACH_MIN_SIZE, ATTACH_MIN_SCORE = 24, 0.55
MIN_COHESION = 0.7                  # norm of mean embedding; blurry "junk" groups score low

data = root / "data"
manifest = json.loads((data / "manifest.json").read_text())
faces = json.loads((data / "faces.json").read_text())
E = np.load(data / "embeddings.npy")
processed = set(json.loads((data / "processed.json").read_text()))
assert len(faces) == len(E)

good = np.array([f["size"] >= MIN_SIZE and f["score"] >= MIN_SCORE for f in faces])
gi = np.flatnonzero(good)
labels = np.full(len(faces), -1)

cl = AgglomerativeClustering(n_clusters=None, metric="cosine", linkage="average",
                             distance_threshold=THRESH).fit(E[gi])
labels[gi] = cl.labels_

# Drop singletons, compute centroids.
ids, counts = np.unique(labels[labels >= 0], return_counts=True)
for i, c in zip(ids, counts):
    if c < 2:
        labels[labels == i] = -1
keep = [i for i, c in zip(ids, counts) if c >= 2]
cent = np.stack([E[labels == i].mean(0) for i in keep]) if keep else np.zeros((0, E.shape[1]))
cent /= np.linalg.norm(cent, axis=1, keepdims=True) + 1e-9

# Attach weak / leftover faces to the nearest person when clearly similar.
if len(cent):
    rest = np.array([i for i in np.flatnonzero(labels < 0)
                     if faces[i]["size"] >= ATTACH_MIN_SIZE and faces[i]["score"] >= ATTACH_MIN_SCORE], dtype=int)
    sims = E[rest] @ cent.T
    best = sims.argmax(1)
    ok = sims[np.arange(len(rest)), best] >= ATTACH_SIM
    labels[rest[ok]] = np.array(keep)[best[ok]]

# One person can appear only once per photo: if a cluster got two faces from the
# same photo, keep the one closest to the centroid.
cmap = {k: j for j, k in enumerate(keep)}
for k in keep:
    idx = np.flatnonzero(labels == k)
    by_photo = {}
    for i in idx:
        by_photo.setdefault(faces[i]["photo"], []).append(i)
    for lst in by_photo.values():
        if len(lst) > 1:
            s = E[lst] @ cent[cmap[k]]
            for j, i in enumerate(lst):
                if j != s.argmax():
                    labels[i] = -1

# Build people sorted by number of photos.
people = []
for k in keep:
    idx = np.flatnonzero(labels == k)
    if len(idx) < 2:
        labels[idx] = -1
        continue
    c = E[idx].mean(0)
    # Groups of blurry / occluded faces collapse together without being one person:
    # their embeddings are spread out, so the mean vector is short.
    if np.linalg.norm(c) < MIN_COHESION:
        labels[idx] = -1
        continue
    c /= np.linalg.norm(c)
    sim = E[idx] @ c
    quality = sim + 0.002 * np.minimum([faces[i]["size"] for i in idx], 200)
    order = idx[np.argsort(-sim)]
    people.append(dict(faces=[faces[i]["id"] for i in order],
                       cover=faces[idx[quality.argmax()]]["id"],
                       photos=sorted({faces[i]["photo"] for i in idx})))
people.sort(key=lambda p: -len(p["photos"]))
# Names you've given people: data/names.json maps a name to face ids of that person.
# Face ids don't change between runs, so a name follows the person even when the
# clusters (and p1, p2, ... ids) are rebuilt. Each name goes to the person holding most of its faces.
names_path = data / "names.json"
known = json.loads(names_path.read_text()) if names_path.exists() else {}
name_of = {}
for name, fids in known.items():
    fids = set(fids)
    best = max(people, key=lambda p: len(fids & set(p["faces"])), default=None)
    if best is not None and fids & set(best["faces"]):
        name_of[id(best)] = name

pid_of = {}
for n, p in enumerate(people, 1):
    p["id"] = f"p{n}"
    p["name"] = name_of.get(id(p), f"Person {n}")
    p["named"] = id(p) in name_of
    for fid in p["faces"]:
        pid_of[fid] = p["id"]

for f in faces:
    f["person"] = pid_of.get(f["id"])

index = dict(
    title="26.11.30 · Romanian National Day – SF",
    credit="Photos by Cristian Coldea (coldeaphotos.com)",
    photos=[dict(id=p["id"], title=p["title"], w=p["w"], h=p["h"], folder=p.get("folder", "")) for p in manifest
            if p["id"] in processed],
    folders=[dict(id=k, name=v) for k, v in dict((p.get("folder", ""), p.get("folder_name", "")) for p in manifest).items()],
    faces=faces,
    people=people,
    params=dict(threshold=THRESH, min_size=MIN_SIZE, min_score=MIN_SCORE, attach_sim=ATTACH_SIM,
                min_cohesion=MIN_COHESION),
)
(data / "index.json").write_text(json.dumps(index, separators=(",", ":")))
assigned = sum(1 for f in faces if f["person"])
print(f"{len(faces)} faces, {good.sum()} clusterable, {len(people)} people, "
      f"{assigned} faces assigned, {sum(len(p['photos']) >= 5 for p in people)} people in 5+ photos")
print("top counts:", [len(p["photos"]) for p in people[:25]])
