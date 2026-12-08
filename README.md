# Romanian National Day SF 2026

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

## Deploy

Pushes to `main` deploy to romanian-national-day-sf-2026.alexandru.so via Workers Builds. To deploy by hand:

```sh
(cd web && pnpm build) && wrangler deploy
```

Photos, thumbnails and the app are served as static files. Page requests go through a small Worker ([worker/index.ts](worker/index.ts)) that writes each page's title, description, link-preview tags and structured data into the HTML, returns real 404s, and serves `/robots.txt` and `/sitemap.xml`. It reads `worker/seo-data.json`, which `pnpm build` generates from `data/index.json`, so build before deploying.
