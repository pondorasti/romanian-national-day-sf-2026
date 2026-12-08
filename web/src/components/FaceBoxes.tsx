import { useModel } from "../data";
import { useSelectPerson } from "./PeopleStrip";

interface Props {
  photoId: string;
  highlight: string[];
  /** lightbox: boxes are clickable and always labelled */
  interactive?: boolean;
  hoverFace?: string | null;
}

export function FaceBoxes({ photoId, highlight, interactive, hoverFace }: Props) {
  const m = useModel();
  const select = useSelectPerson();
  const faces = m.facesByPhoto.get(photoId) ?? [];
  return (
    <div className="boxes" data-interactive={interactive || undefined}>
      {faces.map(f => {
        const p = f.person ? m.personById.get(f.person) : undefined;
        const hl = !!p && highlight.includes(p.id);
        const [x, y, w, h] = f.box;
        const style = { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` };
        const cls = ["box", p && "known", hl && "hl", highlight.length && !hl && "dim", hoverFace === f.id && "hover"]
          .filter(Boolean).join(" ");
        const label = p && (interactive || hl) ? <label>{p.name}</label> : null;
        return interactive && p ? (
          <button key={f.id} type="button" className={cls} style={style} title={p.name}
            aria-label={`Show all photos of ${p.name}`} onClick={e => select(p.id, e.shiftKey || e.metaKey)}>
            {label}
          </button>
        ) : (
          <div key={f.id} className={cls} style={style}>{label}</div>
        );
      })}
    </div>
  );
}
