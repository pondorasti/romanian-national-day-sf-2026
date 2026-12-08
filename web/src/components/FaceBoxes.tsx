import { useModel } from "../data";
import { nameOf } from "./people";
import { PersonLink } from "./links";

interface Props {
  photoId: string;
  highlight?: string;
  /** draw every face; otherwise only the hovered one */
  visible: boolean;
  hoverFace?: string | null;
}

/** Face outlines over a photo in the viewer. A recognized face links to that person's photos. */
export function FaceBoxes({ photoId, highlight, visible, hoverFace }: Props) {
  const m = useModel();
  const faces = (m.facesByPhoto.get(photoId) ?? []).filter(f => visible || f.id === hoverFace);
  return (
    <div className="boxes">
      {faces.map(f => {
        const p = f.person ? m.personById.get(f.person) : undefined;
        const [x, y, w, h] = f.box;
        const style = { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` };
        const cls = ["box", p && "known", p?.id === highlight && "hl", hoverFace === f.id && "hover"].filter(Boolean).join(" ");
        const name = p && nameOf(p);
        return p ? (
          <PersonLink key={f.id} personId={p.id} className={cls} style={style} aria-label={name ? `Photos of ${name}` : "Photos of this guest"}>
            {name && <span className="box-label">{name}</span>}
          </PersonLink>
        ) : (
          <div key={f.id} className={cls} style={style} />
        );
      })}
    </div>
  );
}
