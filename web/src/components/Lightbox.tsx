import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { describePhoto, faceSrc, imageSrc, peopleIn, thumbSrc, toggleFaces, useModel, useShowFaces, type RawPhoto } from "../data";
import { photoMeta } from "../seo";
import { FaceBoxes } from "./FaceBoxes";
import { nameOf } from "./people";
import { PersonLink, PhotoLink, useViewerNav } from "./links";
import { count, num } from "../format";
import { ArrowLeft01Icon, ArrowRight01Icon, Cancel01Icon, Download04Icon, UserSquareIcon } from "@hugeicons/core-free-icons";
import { Icon } from "./Icon";
import { Tip } from "./Tip";

interface Props {
  photoId: string;
  /** the photos the viewer steps through; always includes photoId */
  list: RawPhoto[];
  /** person whose face to mark */
  highlight?: string;
}

/** Full-screen photo viewer, rendered by the photos/$photoId child routes. */
export function Lightbox({ photoId, list: photos, highlight }: Props) {
  const m = useModel();
  const nav = useViewerNav();
  const showFaces = useShowFaces();
  const [hoverFace, setHoverFace] = useState<string | null>(null);
  const swipe = useRef<number | null>(null);
  const download = useRef<HTMLAnchorElement>(null);

  // the route's beforeLoad guarantees the photo is in the list
  const idx = photos.findIndex(p => p.id === photoId);
  const photo = photos[idx];
  const prev = photos[(idx - 1 + photos.length) % photos.length];
  const next = photos[(idx + 1) % photos.length];

  useEffect(() => {
    for (const p of [prev, next]) new Image().src = imageSrc(p.id);
  }, [prev, next]);
  useEffect(() => setHoverFace(null), [photoId]);

  // ambient glow: the last two photos, so a new glow fades in over the old one
  const [glow, setGlow] = useState([photoId]);
  useEffect(() => setGlow(g => (g.at(-1) === photoId ? g : [g.at(-1)!, photoId])), [photoId]);

  const inPhoto = peopleIn(m, photo.id);
  const { folder, names } = describePhoto(m, photo.id);

  return (
    <Dialog.Root open onOpenChange={open => !open && nav.close()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="lb-backdrop" />
        <Dialog.Popup
          className="lb"
          onKeyDown={e => {
            if (e.key === "ArrowRight") nav.go(next.id);
            if (e.key === "ArrowLeft") nav.go(prev.id);
            const plain = !e.metaKey && !e.ctrlKey && !e.altKey;
            if (e.key.toLowerCase() === "f" && plain) toggleFaces();
            if (e.key.toLowerCase() === "d" && plain) download.current?.click();
          }}
        >
          <div className="lb-body">
            {/* the photo and its controls; the sidebar is a full-height column beside it */}
            <div className="lb-main">
              <header className="lb-top">
                <div className="lb-meta">
                  <Dialog.Title className="lb-title">{folder}</Dialog.Title>
                  <Dialog.Description className="lb-count">{num(idx + 1)} of {num(photos.length)}</Dialog.Description>
                </div>
                <div className="lb-actions">
                  <Tip label={showFaces ? "Hide faces" : "Show faces"} kbd="F">
                    <button type="button" className="lb-btn" aria-pressed={showFaces} onClick={toggleFaces}>
                      <Icon icon={UserSquareIcon} size={18} /> <span>Faces</span>
                    </button>
                  </Tip>
                  <Tip label="Download full size" kbd="D">
                    <a ref={download} className="lb-btn" href={imageSrc(photo.id)} download={`romanian-national-day-sf-${photo.title}`}>
                      <Icon icon={Download04Icon} size={18} /> <span>Download</span>
                    </a>
                  </Tip>
                  <Tip label="Close" kbd="Esc">
                    <Dialog.Close className="lb-btn lb-close" aria-label="Close"><Icon icon={Cancel01Icon} size={18} /></Dialog.Close>
                  </Tip>
                </div>
              </header>
              <div
                className="lb-stage"
                onPointerDown={e => { swipe.current = e.clientX; }}
                onPointerUp={e => {
                  const dx = swipe.current === null ? 0 : e.clientX - swipe.current;
                  swipe.current = null;
                  if (Math.abs(dx) > 60 && e.pointerType !== "mouse") nav.go((dx < 0 ? next : prev).id);
                }}
              >
                <Tip label="Previous" kbd="←" side="right">
                  <PhotoLink step photoId={prev.id} className="lb-nav prev" aria-label="Previous photo">
                    <Icon icon={ArrowLeft01Icon} size={22} />
                  </PhotoLink>
                </Tip>
                <div className="lb-frame">
                  <div className="lb-ambient" aria-hidden="true">
                    {glow.map((id, i) => (
                      <img key={id} src={thumbSrc(id)} alt="" data-new={(glow.length > 1 && i === glow.length - 1) || undefined} />
                    ))}
                  </div>
                  <img key={photo.id} src={imageSrc(photo.id)} alt={photoMeta(folder, names).alt} draggable={false} />
                  <FaceBoxes photoId={photo.id} highlight={highlight} visible={showFaces} hoverFace={hoverFace} />
                </div>
                <Tip label="Next" kbd="→" side="left">
                  <PhotoLink step photoId={next.id} className="lb-nav next" aria-label="Next photo">
                    <Icon icon={ArrowRight01Icon} size={22} />
                  </PhotoLink>
                </Tip>
              </div>
            </div>

            <aside className="lb-side" aria-label="People in this photo">
              <h3 className="lb-side-h">In this photo{inPhoto.length > 0 && <span>{num(inPhoto.length)}</span>}</h3>
              {inPhoto.length ? (
                <div className="lb-people">
                  {inPhoto.map(({ face, person }) => (
                    <PersonLink key={person.id} personId={person.id} className="lb-person"
                      data-on={person.id === highlight || undefined}
                      onMouseEnter={() => setHoverFace(face)} onMouseLeave={() => setHoverFace(null)}
                      onFocus={() => setHoverFace(face)} onBlur={() => setHoverFace(null)}
                      aria-label={nameOf(person) ? `Photos of ${person.name}` : "Photos of this guest"}>
                      <img src={faceSrc(face)} alt="" />
                      <span className="lb-person-text">
                        {nameOf(person) && <span className="lb-person-name">{nameOf(person)}</span>}
                        <span className={nameOf(person) ? "lb-person-sub" : "lb-person-name lb-person-count"}>
                          {count(person.photos.length, "photo")}
                        </span>
                      </span>
                    </PersonLink>
                  ))}
                </div>
              ) : (
                <p className="lb-side-empty">No one we recognize here.</p>
              )}
            </aside>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
