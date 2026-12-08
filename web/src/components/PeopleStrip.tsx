import { useNavigate, useSearch } from "@tanstack/react-router";
import { Tooltip } from "@base-ui/react/tooltip";
import { faceSrc, useModel } from "../data";
import type { PhotosSearch } from "../router";
import { count, num } from "../format";

/** Navigate to the photo grid filtered by a person. Shift / Cmd adds them to the current selection. */
export function useSelectPerson() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as PhotosSearch;
  return (id: string, additive = false) => {
    const current = search.people ?? [];
    const people = additive
      ? current.includes(id) ? current.filter(x => x !== id) : [...current, id]
      : current.length === 1 && current[0] === id ? [] : [id];
    navigate({ to: "/", search: { people: people.length ? people : undefined, folder: search.folder } });
    scrollTo({ top: 0 });
  };
}

export function PeopleStrip() {
  const m = useModel();
  const select = useSelectPerson();
  const selected = (useSearch({ strict: false }) as PhotosSearch).people ?? [];

  return (
    <div className="strip" aria-label="People, most photographed first">
      {m.people.slice(0, 80).map(p => (
        <Tooltip.Root key={p.id}>
          <Tooltip.Trigger
            render={<button type="button" />}
            className="chip"
            data-on={selected.includes(p.id) || undefined}
            onClick={e => select(p.id, e.shiftKey || e.metaKey)}
          >
            <img loading="lazy" src={faceSrc(p.cover)} alt="" />
            <span><b>{num(p.photos.length)}</b> {p.name}</span>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={6}>
              <Tooltip.Popup className="tooltip">
                {p.name} · {count(p.photos.length, "photo")}
                <div className="muted">Shift-click to combine people</div>
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
      ))}
    </div>
  );
}
