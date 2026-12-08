import { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, createRoute, createRouter, notFound, redirect } from "@tanstack/react-router";
import { describePhoto, modelQuery } from "./data";
import { pageTitle, personMeta, photoMeta } from "./seo";
import { RootLayout, NotFound, Pending, LoadError } from "./routes/RootLayout";
import { GalleryPage, GalleryPhoto } from "./routes/GalleryPage";
import { PeoplePage } from "./routes/PeoplePage";
import { PersonPage, PersonPhoto } from "./routes/PersonPage";

/*
  /                               all photos
  /photos/$photoId                viewer over them
  /people                         everyone              ?q=
  /people/$personId               one person's photos
  /people/$personId/photos/$id    viewer over those
*/

const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
// the Worker puts the same titles (plus descriptions and preview tags) in the HTML it serves
const title = (text: string) => ({ meta: [{ title: text }] });

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: ({ context }) => context.queryClient.ensureQueryData(modelQuery),
  head: () => title(pageTitle()),
  component: RootLayout,
  pendingComponent: Pending,
  errorComponent: LoadError,
  notFoundComponent: NotFound,
});

// ----- All photos (pathless layout: the grid stays mounted while the viewer opens over it)
export const galleryRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "gallery",
  component: GalleryPage,
});

const galleryIndexRoute = createRoute({
  getParentRoute: () => galleryRoute,
  path: "/",
});

export const galleryPhotoRoute = createRoute({
  getParentRoute: () => galleryRoute,
  path: "photos/$photoId",
  beforeLoad: async ({ context, params }) => {
    const m = await context.queryClient.ensureQueryData(modelQuery);
    if (!m.photoById.has(params.photoId)) throw notFound();
  },
  loader: async ({ context, params }) => describePhoto(await context.queryClient.ensureQueryData(modelQuery), params.photoId),
  head: ({ loaderData }) => title(photoMeta(loaderData?.folder ?? "", loaderData?.names ?? []).title),
  component: GalleryPhoto,
});

// ----- People
const peopleRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "people",
});

export const peopleIndexRoute = createRoute({
  getParentRoute: () => peopleRoute,
  path: "/",
  validateSearch: (s: Record<string, unknown>): { q?: string } => ({ q: str(s.q) }),
  head: () => title(pageTitle("People")),
  component: PeoplePage,
});

export const personRoute = createRoute({
  getParentRoute: () => peopleRoute,
  path: "$personId",
  loader: async ({ context, params }) => {
    const m = await context.queryClient.ensureQueryData(modelQuery);
    const person = m.personById.get(params.personId);
    if (!person) throw notFound();
    return { name: person.named ? person.name : null, count: person.photos.length };
  },
  head: ({ loaderData }) => title(personMeta(loaderData?.name ?? null, loaderData?.count ?? 0).title),
  component: PersonPage,
});

const personIndexRoute = createRoute({
  getParentRoute: () => personRoute,
  path: "/",
});

export const personPhotoRoute = createRoute({
  getParentRoute: () => personRoute,
  path: "photos/$photoId",
  beforeLoad: async ({ context, params }) => {
    const m = await context.queryClient.ensureQueryData(modelQuery);
    const photo = m.photoById.get(params.photoId);
    if (!photo) throw notFound();
    // not one of this person's photos: show it among all photos instead
    if (!m.personById.get(params.personId)?.photos.includes(photo.id))
      throw redirect({ to: "/photos/$photoId", params: { photoId: photo.id }, replace: true });
  },
  loader: async ({ context, params }) => describePhoto(await context.queryClient.ensureQueryData(modelQuery), params.photoId),
  head: ({ loaderData }) => title(photoMeta(loaderData?.folder ?? "", loaderData?.names ?? []).title),
  component: PersonPhoto,
});

export const queryClient = new QueryClient();

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    galleryRoute.addChildren([galleryIndexRoute, galleryPhotoRoute]),
    peopleRoute.addChildren([peopleIndexRoute, personRoute.addChildren([personIndexRoute, personPhotoRoute])]),
  ]),
  context: { queryClient },
  defaultPreload: "intent",
  // the query cache decides freshness, so preloads always go through it
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

declare module "@tanstack/history" {
  interface HistoryState {
    /** the viewer was opened from a photo list, so closing it can go back instead of adding a history entry */
    fromList?: boolean;
  }
}
