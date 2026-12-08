import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import sirv from "sirv";
import { fileURLToPath } from "node:url";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

// The photo data (images/, thumbs/, faces/, data/) lives one level up, next to the
// built site. In dev we serve it from there; `vite build` writes index.html + assets/
// into that same folder so the whole gallery can be served as plain static files.
const galleryDir = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
  // absolute paths: pages live at nested URLs like /people/p1/photos/123
  base: "/",
  plugins: [
    react(),
    {
      name: "serve-gallery-data",
      configureServer(server) {
        const serve = sirv(galleryDir, { dev: true });
        server.middlewares.use((req, res, next) =>
          /^\/(images|thumbs|faces|data)\/|^\/(favicon\.(svg|ico)|apple-touch-icon\.png|og\.jpg)$/.test(req.url ?? "")
            ? serve(req, res, next)
            : next(),
        );
      },
    },
    {
      // The Worker (../worker) writes per-page titles, descriptions and preview tags into the HTML.
      // It gets a compact copy of the index (no face boxes), so it never parses 2 MB per request.
      name: "worker-seo-data",
      apply: "build",
      closeBundle() {
        type Index = {
          folders: { id: string; name: string }[];
          photos: { id: string; w: number; h: number; folder: string }[];
          faces: { id: string; photo: string; box: number[]; person: string | null }[];
          people: { id: string; name: string; named?: boolean; cover: string; photos: string[] }[];
        };
        const index: Index = JSON.parse(readFileSync(new URL("../data/index.json", import.meta.url), "utf8"));
        const folderIdx = new Map(index.folders.map((f, i) => [f.id, i]));
        const named = new Map(index.people.filter(p => p.named).map(p => [p.id, p.name]));
        const photoOfFace = new Map(index.faces.map(f => [f.id, f.photo]));
        const namesIn = new Map<string, { x: number; name: string }[]>();
        for (const f of index.faces) {
          const name = f.person && named.get(f.person);
          if (!name) continue;
          const list = namesIn.get(f.photo) ?? namesIn.set(f.photo, []).get(f.photo)!;
          if (!list.some(n => n.name === name)) list.push({ x: f.box[0], name });
        }
        const photos = [...index.photos].sort((a, b) => folderIdx.get(a.folder)! - folderIdx.get(b.folder)!);
        const data = {
          folders: index.folders.map(f => f.name),
          // id -> [folder, width, height, named people left to right]
          photos: Object.fromEntries(photos.map(p => [p.id, [folderIdx.get(p.folder), p.w, p.h,
            (namesIn.get(p.id) ?? []).sort((a, b) => a.x - b.x).map(n => n.name)]])),
          // id -> [name or null, photo count, photo with their best face]
          people: Object.fromEntries(index.people.map(p => [p.id, [p.named ? p.name : null, p.photos.length,
            photoOfFace.get(p.cover) ?? p.photos[0]]])),
        };
        const out = new URL("../worker/seo-data.json", import.meta.url);
        mkdirSync(new URL(".", out), { recursive: true });
        writeFileSync(out, JSON.stringify(data));
      },
    },
    {
      // outDir is shared with the photo data, so only clear our own build output
      name: "clean-assets",
      apply: "build",
      buildStart() { rmSync(new URL("../assets", import.meta.url), { recursive: true, force: true }); },
    },
  ],
  build: { outDir: galleryDir, emptyOutDir: false, assetsDir: "assets", chunkSizeWarningLimit: 800 },
  server: { port: 5842 },
});
