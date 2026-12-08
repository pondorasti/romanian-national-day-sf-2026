import { HeadContent, Link, Outlet } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { Header } from "../components/Header";

export function RootLayout() {
  return (
    <>
      <HeadContent />
      <Header />
      <Outlet />
    </>
  );
}

export function NotFound() {
  return (
    <main className="main state">
      <h1>Nothing here</h1>
      <p className="muted">That photo or person isn't in this gallery.</p>
      <Link className="see-all" to="/">See all photos <span aria-hidden="true">→</span></Link>
    </main>
  );
}

export function Pending() {
  return <main className="main state"><p className="muted">Loading photos…</p></main>;
}

export function LoadError({ error, reset }: ErrorComponentProps) {
  return (
    <main className="main state">
      <h1>Couldn't load the gallery</h1>
      <p className="muted">{error instanceof Error ? error.message : String(error)}</p>
      <button type="button" className="see-all" onClick={reset}>Try again</button>
    </main>
  );
}
