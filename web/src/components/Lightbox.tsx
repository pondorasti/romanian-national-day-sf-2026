import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { faceSrc, imageSrc, useModel, type RawPhoto } from "../data";
import { FaceBoxes } from "./FaceBoxes";
import { useSelectPerson } from "./PeopleStrip";
import { count, num } from "../format";
import { ArrowLeft01Icon, ArrowRight01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "./Icon";

interface Props {
  photoId?: string;
  list: RawPhoto[];
  highlight: string[];
  onNavigate: (id: string) => void;
  onClose: () => void;
}

export function Lightbox({ photoId, list, highlight, onNavigate, onClose }: Props) {
  const m = useModel();
  const select = useSelectPerson();
  const [hoverFace, setHoverFace] = useState<string | null>(null);

  // Step through what is on screen; fall back to every photo if the open one is filtered out.
  const nav = photoId && list.some(p => p.id === photoId) ? list : m.photos;
  const idx = nav.findIndex(p => p.id === photoId);
  const photo = photoId ? m.photoById.get(photoId) : undefined;
  const step = (d: number) => idx >= 0 && onNavigate(nav[(idx + d + nav.length) % nav.length].id);

  useEffect(() => {
    if (idx < 0) return;
    for (const d of [-1, 1]) new Image().src = imageSrc(nav[(idx + d + nav.length) % nav.length].id);
  }, [idx, nav]);

  const faces = photo ? [...(m.facesByPhoto.get(photo.id) ?? [])].sort((a, b) => a.box[0] - b.box[0]) : [];
  const folder = photo && m.index.folders.find(f => f.id === photo.folder)?.name;

  return (
    <Dialog.Root open={!!photo} onOpenChange={open => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="lb-backdrop" />
        <Dialog.Popup
          className="lb"
          onKeyDown={e => {
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
          }}
        >
          {photo && (
            <>
              <div className="stage">
                <Dialog.Close className="btn close"><Icon icon={Cancel01Icon} size={14} /> Close <kbd>Esc</kbd></Dialog.Close>
                <button type="button" className="nav prev" aria-label="Previous photo" onClick={() => step(-1)}><Icon icon={ArrowLeft01Icon} size={20} /></button>
                <div className="frame">
                  <img key={photo.id} src={imageSrc(photo.id)} alt={photo.title} />
                  <FaceBoxes photoId={photo.id} highlight={highlight} interactive hoverFace={hoverFace} />
                </div>
                <button type="button" className="nav next" aria-label="Next photo" onClick={() => step(1)}><Icon icon={ArrowRight01Icon} size={20} /></button>
              </div>
              <aside>
                <Dialog.Title className="lb-title">{photo.title}</Dialog.Title>
                <Dialog.Description className="muted">
                  {folder} · {num(idx + 1)} / {num(nav.length)} · {count(faces.length, "face")}
                </Dialog.Description>
                <div className="inphoto">
                  {faces.map(f => {
                    const p = f.person ? m.personById.get(f.person) : undefined;
                    const hover = { onMouseEnter: () => setHoverFace(f.id), onMouseLeave: () => setHoverFace(null) };
                    return p ? (
                      <button key={f.id} type="button" className="p" {...hover} onClick={e => select(p.id, e.shiftKey || e.metaKey)}>
                        <img src={faceSrc(f.id)} alt="" />
                        <span><span>{p.name}</span><span className="muted">{count(p.photos.length, "photo")}</span></span>
                      </button>
                    ) : (
                      <div key={f.id} className="p unk" {...hover}>
                        <img src={faceSrc(f.id)} alt="" />
                        <span className="muted">Not indexed</span>
                      </div>
                    );
                  })}
                </div>
              </aside>
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
