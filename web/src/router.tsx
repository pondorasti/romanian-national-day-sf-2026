import { QueryClient } from "@tanstack/react-query";
import {
  createHashHistory,
  createRootRouteWithContext,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { indexQuery } from "./data";
import { RootLayout } from "./routes/RootLayout";
import { PhotosPage } from "./routes/PhotosPage";
import { PeoplePage } from "./routes/PeoplePage";

export interface PhotosSearch {
  /** people that must all be in the photo */
  people?: string[];
  /** folder id, or undefined for all folders */
  folder?: string;
  /** photo open in the lightbox */
  photo?: string;
}

const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: ({ context }) => context.queryClient.ensureQueryData(indexQuery),
  component: RootLayout,
});

export const photosRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: (s: Record<string, unknown>): PhotosSearch => ({
    people: Array.isArray(s.people) ? s.people.filter(x => typeof x === "string") : undefined,
    folder: str(s.folder),
    photo: str(s.photo) ?? (typeof s.photo === "number" ? String(s.photo) : undefined),
  }),
  component: PhotosPage,
});

export const peopleRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/people",
  validateSearch: (s: Record<string, unknown>): { q?: string } => ({ q: str(s.q) }),
  component: PeoplePage,
});

export const queryClient = new QueryClient();

export const router = createRouter({
  routeTree: rootRoute.addChildren([photosRoute, peopleRoute]),
  // hash history: works when the built site is served by any static file server
  history: createHashHistory(),
  context: { queryClient },
  defaultPreload: "intent",
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
