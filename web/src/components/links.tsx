import { Link, useLocation, useNavigate, useParams, useRouter } from "@tanstack/react-router";
import type { AnchorHTMLAttributes } from "react";

type AnchorProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">;

/**
 * Photo lists exist at / and /people/$personId; the viewer is a child route of each.
 * These helpers pick the right one from the current URL.
 */
export function PhotoLink({ photoId, step, ...rest }: AnchorProps & { photoId: string; step?: boolean }) {
  const { personId } = useParams({ strict: false });
  const opts = {
    resetScroll: false,
    // stepping through photos replaces the entry, so Back still leaves the viewer
    replace: step,
    state: step ? (true as const) : { fromList: true },
    ...rest,
  };
  return personId
    ? <Link to="/people/$personId/photos/$photoId" params={{ personId, photoId }} {...opts} />
    : <Link to="/photos/$photoId" params={{ photoId }} {...opts} />;
}

/** Go to another photo or close the viewer, from code (arrow keys, Escape). */
export function useViewerNav() {
  const navigate = useNavigate();
  const router = useRouter();
  const { personId } = useParams({ strict: false });
  const fromList = useLocation({ select: l => !!l.state.fromList });
  return {
    go: (photoId: string) =>
      personId
        ? navigate({ to: "/people/$personId/photos/$photoId", params: { personId, photoId }, replace: true, resetScroll: false, state: true })
        : navigate({ to: "/photos/$photoId", params: { photoId }, replace: true, resetScroll: false, state: true }),
    close: () => {
      if (fromList) return router.history.back();
      return personId
        ? navigate({ to: "/people/$personId", params: { personId }, resetScroll: false })
        : navigate({ to: "/", resetScroll: false });
    },
  };
}

export function PersonLink({ personId, ...rest }: AnchorProps & { personId: string }) {
  return <Link to="/people/$personId" params={{ personId }} activeProps={{ className: "on" }} {...rest} />;
}
