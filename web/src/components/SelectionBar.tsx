import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Input } from "@base-ui/react/input";
import { actions, faceSrc, useModel, type Person } from "../data";
import { count as countLabel } from "../format";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "./Icon";

export function SelectionBar({ people, count: photoCount }: { people: string[]; count: number }) {
  const m = useModel();
  return (
    <div className="filter">
      {people.map((id, i) => {
        const p = m.personById.get(id)!;
        return (
          <span key={id} className="filter-item">
            {i > 0 && <span className="muted">+</span>}
            <span className="pill">
              <img src={faceSrc(p.cover)} alt="" />
              <RenameInput person={p} />
              <Link
                className="x"
                aria-label={`Stop filtering by ${p.name}`}
                to="/"
                search={s => ({ ...s, people: people.filter(x => x !== id), photo: undefined })}
              >
                <Icon icon={Cancel01Icon} size={14} />
              </Link>
            </span>
          </span>
        );
      })}
      <span className="muted">
        {countLabel(photoCount, "photo")}
        {people.length > 1 ? " together" : ""}
      </span>
      <Link className="btn" to="/" search={s => ({ folder: s.folder })}>Clear</Link>
    </div>
  );
}

function RenameInput({ person }: { person: Person }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => { if (draft !== null) actions.rename(person.id, draft); setDraft(null); };
  return (
    <Input
      aria-label="Name"
      title="Click to rename"
      value={draft ?? person.name}
      onValueChange={setDraft}
      onBlur={commit}
      onKeyDown={e => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") { setDraft(null); e.currentTarget.blur(); }
      }}
    />
  );
}
