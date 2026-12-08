import { EVENT } from "./event";

/*
  Titles, descriptions and alt text, shared by the app (page titles, alt text) and the
  Cloudflare Worker (meta tags for crawlers and link previews), so the two never disagree.
  Plain strings in, plain strings out.
*/

export const pageTitle = (...parts: (string | null | undefined)[]) =>
  [...parts.filter(Boolean), EVENT.title].join(" · ");

/** "A", "A and B", "A, B and C" */
export const listNames = (names: string[]) =>
  names.length <= 2 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

const fmt = (n: number) => n.toLocaleString("en-US");
const byLine = `Photos by ${EVENT.photographer.name}.`;

export function siteMeta(photoCount: number) {
  return {
    title: pageTitle(),
    description: `${fmt(photoCount)} photos from Romanian National Day in ${EVENT.city} on ${EVENT.dateLabel}. ` +
      `Every face is grouped, so you can find all the photos you're in. ${byLine}`,
  };
}

export function peopleMeta(peopleCount: number, photoCount: number) {
  return {
    title: pageTitle("People"),
    description: `Everyone in the ${fmt(photoCount)} photos from ${EVENT.title}, grouped by face: ${fmt(peopleCount)} people. ` +
      `Find someone and see every photo they're in.`,
  };
}

export function personMeta(name: string | null, photoCount: number) {
  const who = name ?? "this guest";
  return {
    title: pageTitle(name ?? "Guest"),
    description: `${fmt(photoCount)} ${photoCount === 1 ? "photo" : "photos"} of ${who} at ${EVENT.title}. ${byLine}`,
  };
}

/** names: the named people recognized in the photo, left to right */
export function photoMeta(folder: string, names: string[]) {
  const who = names.length ? listNames(names) : null;
  return {
    title: pageTitle(who, folder),
    description: `${who ? `${who} at ` : "A photo from "}${folder}, ${EVENT.title}. ${byLine}`,
    alt: who ? `${who} at ${folder}, ${EVENT.title}` : `${folder}, ${EVENT.title}`,
  };
}
