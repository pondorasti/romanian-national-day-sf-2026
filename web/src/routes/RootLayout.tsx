import { useEffect } from "react";
import { Link, Outlet } from "@tanstack/react-router";
import { Switch } from "@base-ui/react/switch";
import { actions, useModel, useShowFaces, useTheme } from "../data";
import { ThemePicker } from "../components/ThemePicker";
import { PeopleStrip } from "../components/PeopleStrip";
import { count } from "../format";

export function RootLayout() {
  const m = useModel();
  const showFaces = useShowFaces();
  const theme = useTheme();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest("input, textarea, [contenteditable]")) return;
      if (e.key.toLowerCase() === "f" && !e.metaKey && !e.ctrlKey) actions.toggleFaces();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => { document.title = `${m.index.title} · Face Index`; }, [m.index.title]);
  // on <body> so portalled popups (the lightbox) see it too
  useEffect(() => { document.body.classList.toggle("show-faces", showFaces); }, [showFaces]);
  useEffect(() => {
    if (theme === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <>
      <header className="header">
        <div className="bar">
          <div className="title">
            <h1>{m.index.title}</h1>
            <div className="sub">
              {count(m.photos.length, "photo")} · {count(m.index.faces.length, "face")} detected ·{" "}
              {count(m.people.length, "person", "people")} indexed
            </div>
          </div>
          <div className="spacer" />
          <nav className="tabs" aria-label="Views">
            <Link to="/" activeOptions={{ exact: true, includeSearch: false }} activeProps={{ className: "on" }}>Photos</Link>
            <Link to="/people" activeProps={{ className: "on" }}>People</Link>
          </nav>
          <label className="toggle">
            <Switch.Root className="switch" checked={showFaces} onCheckedChange={v => actions.toggleFaces(v)}>
              <Switch.Thumb className="switch-thumb" />
            </Switch.Root>
            Face boxes <kbd>F</kbd>
          </label>
          <ThemePicker />
        </div>
        <PeopleStrip />
      </header>
      <Outlet />
    </>
  );
}
