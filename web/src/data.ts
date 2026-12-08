import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Store, useStore } from "@tanstack/react-store";
import { useMemo } from "react";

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

export const indexQuery = queryOptions({
  queryKey: ["gallery-index"],
  queryFn: async (): Promise<GalleryIndex> => {
    const res = await fetch("data/index.json");
    if (!res.ok) throw new Error(`Could not load data/index.json (${res.status})`);
    return res.json();
  },
  staleTime: Infinity,
});

// ---------- User corrections, kept in localStorage ----------
export interface Overrides {
  names: Record<string, string>; // personId -> name
  removed: Record<string, true>; // faceId -> not this person
}
export type Theme = "system" | "light" | "dark";
interface Prefs { showFaces: boolean; theme: Theme }

const OV_KEY = "rnd-sf-face-overrides-v1";
// index.html reads this key before first paint to apply the saved theme
const PREFS_KEY = "rnd-sf-face-prefs-v1";
const load = <T,>(key: string, fallback: T): T => {
  try { return { ...fallback, ...JSON.parse(localStorage.getItem(key) ?? "{}") }; } catch { return fallback; }
};

export const overridesStore = new Store<Overrides>(load(OV_KEY, { names: {}, removed: {} }));
export const prefsStore = new Store<Prefs>(load<Prefs>(PREFS_KEY, { showFaces: true, theme: "system" }));
overridesStore.subscribe(() => localStorage.setItem(OV_KEY, JSON.stringify(overridesStore.state)));
prefsStore.subscribe(() => localStorage.setItem(PREFS_KEY, JSON.stringify(prefsStore.state)));

export const actions = {
  rename(personId: string, name: string) {
    overridesStore.setState(s => {
      const names = { ...s.names };
      if (name.trim()) names[personId] = name.trim(); else delete names[personId];
      return { ...s, names };
    });
  },
  removeFace(faceId: string) {
    overridesStore.setState(s => ({ ...s, removed: { ...s.removed, [faceId]: true } }));
  },
  toggleFaces(value?: boolean) {
    prefsStore.setState(s => ({ ...s, showFaces: value ?? !s.showFaces }));
  },
  setTheme(theme: Theme) {
    prefsStore.setState(s => ({ ...s, theme }));
  },
};

export const useShowFaces = () => useStore(prefsStore, s => s.showFaces);
export const useTheme = () => useStore(prefsStore, s => s.theme);

// ---------- Derived model: raw index + user corrections ----------
export interface Face extends Omit<RawFace, "person"> { person: string | null }
export interface Person { id: string; name: string; named: boolean; cover: string; faces: Face[]; photos: string[] }
export interface Model {
  index: GalleryIndex;
  photos: RawPhoto[];
  photoById: Map<string, RawPhoto>;
  facesByPhoto: Map<string, Face[]>;
  faceById: Map<string, Face>;
  people: Person[];
  personById: Map<string, Person>;
}

function buildModel(index: GalleryIndex, ov: Overrides): Model {
  const faceById = new Map<string, Face>();
  const facesByPhoto = new Map<string, Face[]>();
  const byPerson = new Map<string, Face[]>();
  for (const f of index.faces) {
    const person = ov.removed[f.id] ? null : f.person;
    const face: Face = { ...f, person };
    faceById.set(f.id, face);
    (facesByPhoto.get(f.photo) ?? facesByPhoto.set(f.photo, []).get(f.photo)!).push(face);
    if (person) (byPerson.get(person) ?? byPerson.set(person, []).get(person)!).push(face);
  }
  // keep the pipeline's order: most typical face of a person first
  const rank = new Map<string, number>();
  index.people.forEach(p => p.faces.forEach((f, i) => rank.set(f, i)));

  const people: Person[] = index.people
    .filter(p => byPerson.has(p.id))
    .map(p => {
      const faces = byPerson.get(p.id)!.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
      return {
        id: p.id,
        name: ov.names[p.id] ?? p.name,
        named: p.id in ov.names || !!p.named,
        cover: faceById.get(p.cover)?.person === p.id ? p.cover : faces[0].id,
        faces,
        photos: [...new Set(faces.map(f => f.photo))],
      };
    })
    .sort((a, b) => Number(b.named) - Number(a.named) || b.photos.length - a.photos.length);

  return {
    index,
    photos: index.photos,
    photoById: new Map(index.photos.map(p => [p.id, p])),
    facesByPhoto,
    faceById,
    people,
    personById: new Map(people.map(p => [p.id, p])),
  };
}

export function useModel(): Model {
  const { data } = useSuspenseQuery(indexQuery);
  const ov = useStore(overridesStore, s => s);
  return useMemo(() => buildModel(data, ov), [data, ov]);
}

/** Photos containing every selected person, optionally limited to one folder, in folder order. */
export function selectPhotos(m: Model, people: string[], folder?: string) {
  const sets = people.map(id => new Set(m.personById.get(id)?.photos ?? []));
  const withPeople = m.photos.filter(p => sets.every(s => s.has(p.id)));
  const order = new Map(m.index.folders.map((f, i) => [f.id, i]));
  const inFolder = folder ? withPeople.filter(p => p.folder === folder) : withPeople;
  return { withPeople, list: [...inFolder].sort((a, b) => order.get(a.folder)! - order.get(b.folder)!) };
}

export const faceSrc = (faceId: string) => `faces/${faceId}.jpg`;
export const thumbSrc = (photoId: string) => `thumbs/${photoId}.jpg`;
export const imageSrc = (photoId: string) => `images/${photoId}.jpg`;
