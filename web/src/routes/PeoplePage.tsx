import { useNavigate } from "@tanstack/react-router";
import { Input } from "@base-ui/react/input";
import { useModel } from "../data";
import { peopleIndexRoute } from "../router";
import { PeopleList } from "../components/people";
import { num } from "../format";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "../components/Icon";

export function PeoplePage() {
  const m = useModel();
  const { q = "" } = peopleIndexRoute.useSearch();
  const navigate = useNavigate({ from: peopleIndexRoute.fullPath });
  const list = q ? m.people.filter(p => p.named && p.name.toLowerCase().includes(q.toLowerCase())) : m.people;


  return (
    <main className="main people-page">
      <div className="page-h">
        <div>
          <h1>Everyone</h1>
          <p className="muted">{num(m.people.length)} people. Tap a face to see their photos.</p>
        </div>
        <label className="search">
          <Icon icon={Search01Icon} size={16} />
          <Input placeholder="Search by name" aria-label="Search by name" value={q}
            onValueChange={v => navigate({ search: { q: v || undefined }, replace: true })} />
        </label>
      </div>
      {list.length ? <PeopleList layout="grid" people={list} /> : (
        <div className="empty">No one named “{q}”. Try browsing the faces instead.</div>
      )}
    </main>
  );
}
