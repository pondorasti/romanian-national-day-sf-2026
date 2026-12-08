import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import sirv from "sirv";
import { fileURLToPath } from "node:url";
import { rmSync } from "node:fs";

// The photo data (images/, thumbs/, faces/, data/) lives one level up, next to the
// built site. In dev we serve it from there; `vite build` writes index.html + assets/
// into that same folder so the whole gallery can be served as plain static files.
const galleryDir = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    {
      name: "serve-gallery-data",
      configureServer(server) {
        const serve = sirv(galleryDir, { dev: true });
        server.middlewares.use((req, res, next) =>
          /^\/(images|thumbs|faces|data)\//.test(req.url ?? "") ? serve(req, res, next) : next(),
        );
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
