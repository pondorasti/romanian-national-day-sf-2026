# Romanian National Day SF 2026

**[romanian-national-day-sf-2026.alexandru.so](https://romanian-national-day-sf-2026.alexandru.so)**

![Romanian National Day, San Francisco, Nov 30, 2026](og.jpg)

Photo gallery for the 26.11.30 Romanian National Day event in San Francisco, browsable by person.
Faces are detected and grouped locally with InsightFace.

Photos © [Cristian Coldea](https://coldeaphotos.com). The MIT license covers the code only.

## Develop

```sh
cd web
pnpm install
pnpm dev     # http://localhost:5842
pnpm build   # writes ../index.html and ../assets/
```

## Face index

```sh
python pipeline/detect.py .    # faces, crops and thumbnails for new photos
python pipeline/cluster.py .   # groups faces into people → data/index.json
python pipeline/og.py .        # link-preview images → og.jpg, og/people/<id>.jpg
```

Names go in `data/names.json`, keyed by face ids so they survive re-clustering.
`detect.py` needs `data/manifest.json` and `cluster.py` needs `data/embeddings.npy`; neither is committed.

## Link previews

Every page shares with its own preview. The site and each person get an image drawn by
`pipeline/og.py`: their face and name beside a grid of their photos, picked so a burst of
near-identical shots shows up once. A photo previews as itself.

<p>
  <img src="og/people/p1.jpg" alt="Link preview for Lucia Sava" width="49%">
  <img src="og/people/p2.jpg" alt="Link preview for George Roth" width="49%">
</p>

`og.py` sets the text in SF Pro, so run it on a Mac.

## Deploy

Pushes to `main` deploy to romanian-national-day-sf-2026.alexandru.so via Workers Builds. To deploy by hand:

```sh
(cd web && pnpm build) && wrangler deploy
```

Photos, thumbnails and the app are served as static files. Page requests go through a small Worker ([worker/index.ts](worker/index.ts)) that writes each page's title, description, link-preview tags and structured data into the HTML, returns real 404s, and serves `/robots.txt` and `/sitemap.xml`. It reads `worker/seo-data.json`, which `pnpm build` generates from `data/index.json`, so build before deploying.
