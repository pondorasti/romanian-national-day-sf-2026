# Romanian National Day SF: face index gallery

A face-index gallery for the 26.11.30 Romanian National Day SF event: 2,591 photos from three folders
("Step and Repeat", "Flag-Raising Ceremony", "National Day Celebration"), with every face detected and grouped
into people locally, and a web app to browse photos by person.

**Photo copyright.** The photos in `images/` (and the `thumbs/` and `faces/` derived from them) are
© Cristian Coldea ([coldeaphotos.com](https://coldeaphotos.com)). They are **not** covered by this repo's MIT
license, which applies to the code only.

The repo is about 3.5 GB because it includes every photo. `data/embeddings.npy` (face vectors) and
`data/manifest.json` (source download links) stay local and are not committed.

## View it

The built site is plain static files in this folder:

    python3 -m http.server 8842 --directory .   # then open http://localhost:8842

- **Photos**: the full gallery, split by folder (filter with the folder buttons). Face boxes are drawn on
  every photo; press `F` or use the switch to turn them on or off.
- **People strip / People tab**: everyone who appears in 2+ photos. Click someone to see their photos.
  Shift-click (or Cmd-click) more people to see only photos where they appear **together**.
- **Lightbox**: click a photo, use ← → to move. Click a face box or a name to jump to that person.
- **Fixing the index**: click the name in the filter bar to rename someone, and hover a face on a person's page and click ✕ to remove a wrong match. Changes are
  saved in your browser (localStorage); "Export names" on the People tab downloads them as JSON.
- **Light / dark mode**: the picker at the top right follows your system setting by default, or forces
  light or dark. The choice is saved in your browser.
- Every view is a URL (e.g. `#/?people=["p3"]&folder=photos`), so you can bookmark people and filters.

## The web app (`web/`)

React + TypeScript, built with Vite.

- **TanStack Router**: routes (`/` photos, `/people`) with typed search params for the selected people,
  folder and open photo. Hash history, so it works on any static server.
- **TanStack Query**: loads `data/index.json`.
- **TanStack Store**: renames and removed matches, saved to localStorage.
- **TanStack Virtual**: the justified photo grid only renders rows on screen.
- **Hugeicons** (`@hugeicons/react` + `@hugeicons/core-free-icons`): icons, through a small `Icon` wrapper.
- **Base UI**: Dialog (lightbox), ToggleGroup (folders), Switch (face boxes),
  Tooltip (people strip) and Input.

```
cd web
pnpm install
pnpm dev     # http://localhost:5842, serves ../images, ../thumbs, ../faces, ../data
pnpm build   # type-checks, then writes ../index.html and ../assets/
```

## The face pipeline (`pipeline/`)

1. `detect.py`: InsightFace `buffalo_l` (RetinaFace detector + ArcFace embeddings) on a 1280px detection
   canvas. Only processes photos not listed in `data/processed.json`, so new photos can be added later.
   Writes `thumbs/`, `faces/` (crops), `data/faces.json`, `data/embeddings.npy`.
2. `cluster.py [threshold]`: average-linkage clustering on cosine distance (default 0.55) using faces of
   at least 40px. Smaller faces are then attached to a person only if they are clearly similar.
   Groups of blurry faces that don't hang together are thrown out. Writes `data/index.json`.

Run again with any Python env that has `insightface onnxruntime opencv-python-headless scikit-learn`:

    python -I pipeline/detect.py .
    python -I pipeline/cluster.py . 0.55

Person ids (`p1`, `p2`, …) are reassigned whenever clustering is re-run, so names saved in the browser
apply to the run they were made on. Names that should stick go in `data/names.json` (a name mapped to that
person's face ids). `cluster.py` applies them on every run, so they show in every browser.
