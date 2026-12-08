import { faceSrc, useModel, type Person } from "../data";
import { PersonLink } from "./links";
import { Link } from "@tanstack/react-router";

/** A person's name, or null while nobody has named them: unnamed people are shown by face only. */
export const nameOf = (p: Person) => (p.named ? p.name : null);

export function Face({ person }: { person: Person }) {
  return <img className="face" loading="lazy" src={faceSrc(person.cover)} alt={nameOf(person) ?? ""} />;
}

interface ListProps {
  layout: "grid" | "row";
  limit?: number;
  people?: Person[];
}

/** Faces linking to each person's photos. */
export function PeopleList({ layout, limit, people }: ListProps) {
  const m = useModel();
  return (
    <div className={`plist plist-${layout}`}>
      {(people ?? m.people).slice(0, limit).map(p => (
        <PersonLink key={p.id} personId={p.id} className="pbtn" title={nameOf(p) ?? undefined}
          aria-label={nameOf(p) ? `Photos of ${p.name}` : "Photos of this guest"}>
          <Face person={p} />
          <span className="pname">{nameOf(p) ?? " "}</span>
        </PersonLink>
      ))}
    </div>
  );
}

export function SeeEveryone({ q }: { q?: string }) {
  return <Link className="see-all" to="/people" search={{ q: q || undefined }}>See everyone <span aria-hidden="true">→</span></Link>;
}
