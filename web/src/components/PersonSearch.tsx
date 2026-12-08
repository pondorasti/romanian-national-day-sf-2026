import { useState } from "react";
import { Autocomplete } from "@base-ui/react/autocomplete";
import { Link } from "@tanstack/react-router";
import { faceSrc, useModel, type Person } from "../data";
import { nameOf, SeeEveryone } from "./people";
import { count } from "../format";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "./Icon";

const matches = (p: Person, q: string) => !q || (p.named && p.name.toLowerCase().includes(q.trim().toLowerCase()));

/** Header search: a list of people, narrowed by name as you type. Arrow keys move, Enter opens. */
export function PersonSearch() {
  const m = useModel();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  // picking someone navigates away, so start fresh
  const done = () => { setQ(""); setOpen(false); };

  return (
    <Autocomplete.Root
      items={m.people}
      value={q}
      onValueChange={(v, d) => (d.reason === "item-press" ? done() : setQ(v))}
      open={open}
      onOpenChange={setOpen}
      filter={matches}
      itemToStringValue={p => (p.named ? p.name : "")}
      limit={50}
      autoHighlight
      openOnInputClick
    >
      <Autocomplete.InputGroup className="psearch">
        <Icon icon={Search01Icon} size={16} />
        <Autocomplete.Input placeholder="Find someone…" aria-label="Find someone" />
      </Autocomplete.InputGroup>
      <Autocomplete.Portal>
        <Autocomplete.Positioner className="psearch-pos" sideOffset={8} align="end">
          <Autocomplete.Popup className="psearch-pop">
            <Autocomplete.Empty>
              <p className="psearch-empty">No one named “{q}” yet.</p>
            </Autocomplete.Empty>
            <Autocomplete.List className="psearch-list">
              {(p: Person) => (
                <Autocomplete.Item key={p.id} value={p} className="psearch-item" onClick={done}
                  render={<Link to="/people/$personId" params={{ personId: p.id }} />}>
                  <img src={faceSrc(p.cover)} alt="" loading="lazy" />
                  <span className="psearch-text">
                    <span className="psearch-name">{nameOf(p) ?? "Guest"}</span>
                    <span className="psearch-sub">{count(p.photos.length, "photo")}</span>
                  </span>
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
            <div className="psearch-foot" onClick={done}><SeeEveryone q={q} /></div>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
