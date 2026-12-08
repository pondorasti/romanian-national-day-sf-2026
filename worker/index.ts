/*
  The site is a client-rendered app, but crawlers and link previews (iMessage, Slack, X…)
  don't run JavaScript. This Worker sits in front of the static files for page requests only
  (photos, thumbnails and the app's assets never reach it) and:

  - serves the app's index.html with each page's title, description, canonical URL,
    Open Graph / Twitter preview tags and structured data written in,
  - answers unknown pages with a real 404 (the app still renders its "Nothing here" page),
  - serves /robots.txt and /sitemap.xml.

  Titles and descriptions come from web/src/seo.ts, the same code the app uses.
*/
import data from "./seo-data.json";
import { EVENT } from "../web/src/event";
import { peopleMeta, personMeta, photoMeta, siteMeta } from "../web/src/seo";

// ----- Minimal Workers types (no @cloudflare/workers-types dependency)
interface Env { ASSETS: { fetch(input: Request | URL | string): Promise<Response> } }
interface Element {
  setAttribute(name: string, value: string): void;
  setInnerContent(content: string): void;
  append(content: string, options: { html: boolean }): void;
}
declare class HTMLRewriter {
  on(selector: string, handlers: { element(el: Element): void }): HTMLRewriter;
  transform(response: Response): Response;
}

// ----- Data written by `pnpm build` (web/vite.config.ts, "worker-seo-data")
type PhotoRow = [folder: number, w: number, h: number, names: string[]];
type PersonRow = [name: string | null, photoCount: number];
const D = data as unknown as { folders: string[]; photos: Record<string, PhotoRow>; people: Record<string, PersonRow> };
const photoCount = Object.keys(D.photos).length;
const peopleCount = Object.keys(D.people).length;

interface Page {
  status: number;
  title: string;
  description: string;
  /** path of the canonical URL; absent for 404s */
  canonical?: string;
  /** false keeps it out of search results */
  index: boolean;
  image: { path: string; w?: number; h?: number; alt: string };
  jsonLd?: Record<string, unknown>;
}

/**
 * Previews use the 900px thumbnail: the full-size photos are over 1 MB, which WhatsApp and
 * some chat apps won't show. Thumbnails fit in 900x900.
 */
function preview(id: string, alt: string) {
  const [, w, h] = D.photos[id];
  const k = 900 / Math.max(w, h);
  return { path: `/thumbs/${id}.jpg`, w: Math.round(w * k), h: Math.round(h * k), alt };
}

const SHARE_IMAGE = { path: "/og.jpg", w: 1200, h: 630, alt: `Photos from ${EVENT.title}` };
const photographer = { "@type": "Person", name: EVENT.photographer.name, url: EVENT.photographer.url };
const event = {
  "@type": "Event",
  name: EVENT.title,
  startDate: EVENT.date,
  location: {
    "@type": "Place",
    name: EVENT.city,
    address: { "@type": "PostalAddress", addressLocality: EVENT.city, addressRegion: "CA", addressCountry: "US" },
  },
};

function photoPage(id: string, origin: string): Page | null {
  const row = D.photos[id];
  if (!row) return null;
  const [folder, w, h, names] = row;
  const meta = photoMeta(D.folders[folder], names);
  const path = `/photos/${id}`;
  return {
    status: 200, ...meta, canonical: path, index: true,
    image: preview(id, meta.alt),
    jsonLd: {
      "@context": "https://schema.org", "@type": "ImageObject",
      contentUrl: `${origin}/images/${id}.jpg`, thumbnailUrl: `${origin}/thumbs/${id}.jpg`, width: w, height: h,
      caption: meta.alt, creator: photographer, creditText: EVENT.photographer.name, about: event,
    },
  };
}

function pageFor(path: string, origin: string): Page | null {
  if (path === "/") {
    return {
      status: 200, ...siteMeta(photoCount), canonical: "/", index: true, image: SHARE_IMAGE,
      jsonLd: {
        "@context": "https://schema.org", "@type": "ImageGallery", name: EVENT.title,
        description: siteMeta(photoCount).description, url: origin, creator: photographer, about: event,
      },
    };
  }
  if (path === "/people") return { status: 200, ...peopleMeta(peopleCount, photoCount), canonical: "/people", index: true, image: SHARE_IMAGE };

  let m = path.match(/^\/photos\/([^/]+)$/);
  if (m) return photoPage(m[1], origin);

  m = path.match(/^\/people\/([^/]+)(?:\/photos\/([^/]+))?$/);
  if (m) {
    const person = D.people[m[1]];
    if (!person) return null;
    if (m[2]) {
      // the same photo as /photos/:id, scoped to a person; point search engines there
      if (!D.photos[m[2]]) return null;
      return photoPage(m[2], origin);
    }
    const [name, count] = person;
    const meta = personMeta(name, count);
    return {
      status: 200, ...meta, canonical: path,
      // faces are grouped automatically; only people who were given a name are searchable
      index: name !== null,
      // drawn by pipeline/og.py: their name beside a grid of their photos
      image: { ...SHARE_IMAGE, path: `/og/people/${m[1]}.jpg`, alt: `${name ?? "A guest"} at ${EVENT.title}` },
    };
  }
  return null;
}

const notFound: Page = {
  status: 404, title: `Nothing here · ${EVENT.title}`,
  description: "That photo or person isn't in this gallery.", index: false, image: SHARE_IMAGE,
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function headTags(page: Page, origin: string) {
  const url = page.canonical ? origin + page.canonical : undefined;
  const meta = (attr: "name" | "property", key: string, value: string | number | undefined) =>
    value === undefined ? "" : `<meta ${attr}="${key}" content="${esc(String(value))}" />`;
  return [
    url && `<link rel="canonical" href="${esc(url)}" />`,
    !page.index && meta("name", "robots", "noindex"),
    meta("property", "og:type", "website"),
    meta("property", "og:site_name", EVENT.title),
    meta("property", "og:locale", "en_US"),
    meta("property", "og:title", page.title),
    meta("property", "og:description", page.description),
    meta("property", "og:url", url),
    meta("property", "og:image", origin + page.image.path),
    meta("property", "og:image:width", page.image.w),
    meta("property", "og:image:height", page.image.h),
    meta("property", "og:image:alt", page.image.alt),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", page.title),
    meta("name", "twitter:description", page.description),
    meta("name", "twitter:image", origin + page.image.path),
    meta("name", "twitter:image:alt", page.image.alt),
    page.jsonLd && `<script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/</g, "\\u003c")}</script>`,
  ].filter(Boolean).join("\n    ");
}

async function renderPage(page: Page, url: URL, env: Env) {
  const shell = await env.ASSETS.fetch(new URL("/", url));
  const html = new HTMLRewriter()
    .on("title", { element: el => el.setInnerContent(page.title) })
    .on('meta[name="description"]', { element: el => el.setAttribute("content", page.description) })
    .on("head", { element: el => el.append(`  ${headTags(page, url.origin)}\n  `, { html: true }) })
    .transform(shell);
  const headers = new Headers(html.headers);
  headers.delete("etag"); // the HTML differs per page now
  headers.set("content-type", "text/html; charset=utf-8");
  return new Response(html.body, { status: page.status, headers });
}

function robots(origin: string) {
  // face crops stay out of image search; everything else may be crawled
  const body = `User-agent: *\nDisallow: /faces/\n\nSitemap: ${origin}/sitemap.xml\n`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

function sitemap(origin: string) {
  const url = (path: string, image?: string) =>
    `<url><loc>${esc(origin + path)}</loc>${image ? `<image:image><image:loc>${esc(origin + image)}</image:loc></image:image>` : ""}</url>`;
  const urls = [
    url("/"),
    url("/people"),
    ...Object.entries(D.people).filter(([, p]) => p[0] !== null).map(([id]) => url(`/people/${id}`)),
    ...Object.keys(D.photos).map(id => url(`/photos/${id}`, `/images/${id}.jpg`)),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
    urls.join("\n") + `\n</urlset>\n`;
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === "/robots.txt") return robots(url.origin);
    if (pathname === "/sitemap.xml") return sitemap(url.origin);
    // a missing photo, thumbnail or data file is just missing, not a page
    if (/^\/(images|thumbs|faces|data|assets)\//.test(pathname)) return new Response("Not found", { status: 404 });
    // one URL per page: /people/ -> /people
    if (pathname.length > 1 && pathname.endsWith("/")) {
      return Response.redirect(url.origin + pathname.replace(/\/+$/, "") + url.search, 301);
    }

    return renderPage(pageFor(pathname, url.origin) ?? notFound, url, env);
  },
};
