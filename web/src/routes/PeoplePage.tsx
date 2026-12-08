import { Link, useNavigate } from "@tanstack/react-router";
import { Input } from "@base-ui/react/input";
import { useStore } from "@tanstack/react-store";
import { faceSrc, overridesStore, useModel } from "../data";
import { peopleRoute } from "../router";
import { count } from "../format";

export function PeoplePage() {
  const m = useModel();
  const { q = "" } = peopleRoute.useSearch();
  const navigate = useNavigate({ from: peopleRoute.fullPath });
  const overrides = useStore(overridesStore, s => s);

  const list = m.people.filter(p => !q || p.name.toLowerCase().includes(q.toLowerCase()));
  const unassigned = m.index.faces.length - m.people.reduce((n, p) => n + p.faces.length, 0);

  const exportOverrides = () => {
    const blob = new Blob([JSON.stringify(overrides, null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "face-index-overrides.json" });
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <main className="main">
      <div className="section-h">
        <h2>Face index</h2>
        <span className="muted">{count(m.people.length, "person", "people")} · {count(unassigned, "face")} too small/blurry or seen only once</span>
        <span className="spacer" />
        <Input
          className="search"
          placeholder="Search names…"
          aria-label="Search names"
          value={q}
          onValueChange={v => navigate({ search: { q: v || undefined }, replace: true })}
        />
        <button type="button" className="btn" onClick={exportOverrides}>Export names</button>
      </div>
      <div className="people">
        {list.map(p => (
          <Link key={p.id} className="card" to="/" search={{ people: [p.id] }}>
            <div className="head">
              <img loading="lazy" src={faceSrc(p.cover)} alt="" />
              <div>
                <div className="name">{p.name}</div>
                <div className="muted">{count(p.photos.length, "photo")}</div>
              </div>
            </div>
            <div className="faces">
              {p.faces.slice(0, 6).map(f => <img key={f.id} loading="lazy" src={faceSrc(f.id)} alt="" />)}
            </div>
          </Link>
        ))}
        {!list.length && <div className="empty">No one called “{q}” yet. Rename people from their photo page.</div>}
      </div>
    </main>
  );
}
