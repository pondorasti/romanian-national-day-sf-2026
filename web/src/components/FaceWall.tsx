import { useState } from "react";
import { actions, faceSrc, useModel } from "../data";
import { count, num } from "../format";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "./Icon";

const PREVIEW = 36;

export function FaceWall({ personId, onOpen }: { personId: string; onOpen: (photoId: string) => void }) {
  const m = useModel();
  const [all, setAll] = useState(false);
  const p = m.personById.get(personId)!;
  const faces = all ? p.faces : p.faces.slice(0, PREVIEW);

  return (
    <section>
      <div className="section-h">
        <h2>Faces of {p.name}</h2>
        <span className="muted">{count(p.faces.length, "face")} · hover a face and remove it if it isn't them</span>
      </div>
      <div className="facewall">
        {faces.map(f => (
          <div key={f.id} className="f">
            <button type="button" className="f-open" onClick={() => onOpen(f.photo)} aria-label="Open photo">
              <img loading="lazy" src={faceSrc(f.id)} alt="" />
            </button>
            <button type="button" className="rm" title="Not this person" aria-label="Not this person"
              onClick={() => actions.removeFace(f.id)}><Icon icon={Cancel01Icon} size={12} strokeWidth={2.25} /></button>
          </div>
        ))}
      </div>
      {p.faces.length > PREVIEW && (
        <p>
          <button type="button" className="btn" onClick={() => setAll(v => !v)}>
            {all ? "Show fewer faces" : `Show all ${num(p.faces.length)} faces (least typical last)`}
          </button>
        </p>
      )}
      <div className="section-h"><h2>Photos</h2></div>
    </section>
  );
}
