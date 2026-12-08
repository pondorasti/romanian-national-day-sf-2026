import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Store, useStore } from "@tanstack/react-store";

// ---------- Raw index written by pipeline/cluster.py ----------
export type Box = [x: number, y: number, w: number, h: number]; // fractions of the photo
export interface RawPhoto { id: string; title: string; w: number; h: number; folder: string }
export interface RawFace { id: string; photo: string; box: Box; size: number; score: number; person: string | null }
export interface RawPerson { id: string; name: string; named?: boolean; cover: string; faces: string[]; photos: string[] }
export interface Folder { id: string; name: string }
export interface GalleryIndex {
  title: string;
  credit: string;
  photos: RawPhoto[];
  folders: Folder[];
  faces: RawFace[];
  people: RawPerson[];
}

// ---------- Model: the index with lookups, built once when it loads ----------
export type Face = RawFace;
export interface Person { id: string; name: string; named: boolean; cover: string; faces: Face[]; photos: string[] }
export interface Model {
  folders: Folder[];
  /** every photo, in folder order */
  photos: RawPhoto[];
  photoById: Map<string, RawPhoto>;
  facesByPhoto: Map<string, Face[]>;
  /** named people first, then by how many photos they're in */
  people: Person[];
  personById: Map<string, Person>;
}

function buildModel(index: GalleryIndex): Model {
  const faceById = new Map(index.faces.map(f => [f.id, f]));
  const facesByPhoto = new Map<string, Face[]>();
  for (const f of index.faces) (facesByPhoto.get(f.photo) ?? facesByPhoto.set(f.photo, []).get(f.photo)!).push(f);

  const people: Person[] = index.people
    .map(p => ({
      id: p.id,
      name: p.name,
      named: !!p.named,
      cover: p.cover,
      // the pipeline lists a person's most typical face first
      faces: p.faces.map(id => faceById.get(id)!),
      photos: p.photos,
    }))
    .sort((a, b) => Number(b.named) - Number(a.named) || b.photos.length - a.photos.length);

  const order = new Map(index.folders.map((f, i) => [f.id, i]));
  const photos = [...index.photos].sort((a, b) => order.get(a.folder)! - order.get(b.folder)!);

  return {
    folders: index.folders,
    photos,
    photoById: new Map(photos.map(p => [p.id, p])),
    facesByPhoto,
    people,
    personById: new Map(people.map(p => [p.id, p])),
  };
}

export const modelQuery = queryOptions({
  queryKey: ["gallery-index"],
  queryFn: async (): Promise<Model> => {
    const res = await fetch("/data/index.json");
    if (!res.ok) throw new Error(`Could not load the photo index (${res.status})`);
    return buildModel(await res.json());
  },
  staleTime: Infinity,
});

export const useModel = () => useSuspenseQuery(modelQuery).data;

/** Photos of a person, or every photo, in folder order. */
export function photosOf(m: Model, personId?: string) {
  if (!personId) return m.photos;
  const ids = new Set(m.personById.get(personId)?.photos);
  return m.photos.filter(p => ids.has(p.id));
}

/** People recognized in a photo, left to right, once each. */
export function peopleIn(m: Model, photoId: string) {
  const seen = new Set<string>();
  const out: { face: string; person: Person }[] = [];
  for (const f of [...(m.facesByPhoto.get(photoId) ?? [])].sort((a, b) => a.box[0] - b.box[0])) {
    const p = f.person ? m.personById.get(f.person) : undefined;
    if (p && !seen.has(p.id)) { seen.add(p.id); out.push({ face: f.id, person: p }); }
  }
  return out;
}

/** What the page and the alt text say about a photo: its part of the day and who's named in it. */
export function describePhoto(m: Model, photoId: string) {
  const photo = m.photoById.get(photoId)!;
  return {
    folder: m.folders.find(f => f.id === photo.folder)?.name ?? "",
    names: peopleIn(m, photoId).filter(x => x.person.named).map(x => x.person.name),
  };
}

// ---------- Viewer preference, kept in localStorage ----------
const PREFS_KEY = "rnd-sf-face-prefs-v3";
const prefs = (() => {
  try { return { showFaces: true, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") }; } catch { return { showFaces: true }; }
})() as { showFaces: boolean };
export const prefsStore = new Store(prefs);
prefsStore.subscribe(() => localStorage.setItem(PREFS_KEY, JSON.stringify(prefsStore.state)));
export const toggleFaces = () => prefsStore.setState(s => ({ ...s, showFaces: !s.showFaces }));
export const useShowFaces = () => useStore(prefsStore, s => s.showFaces);

export const faceSrc = (faceId: string) => `/faces/${faceId}.jpg`;
export const thumbSrc = (photoId: string) => `/thumbs/${photoId}.jpg`;
export const imageSrc = (photoId: string) => `/images/${photoId}.jpg`;
