import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { describePhoto, thumbSrc, useModel, type RawPhoto } from "../data";
import { photoMeta } from "../seo";
import { PhotoLink } from "./links";
import { count } from "../format";
import { Chapters, type Section } from "./Chapters";

type Line =
  | { kind: "header"; key: string; name: string; count: number }
  | { kind: "row"; key: string; h: number; items: RawPhoto[] };

/** Justified rows: fill each row to the container width at roughly the target height. */
function justify(photos: RawPhoto[], width: number, target: number, GAP: number) {
  const rows: { h: number; items: RawPhoto[] }[] = [];
  let row: RawPhoto[] = [];
  let sum = 0;
  for (const p of photos) {
    row.push(p);
    sum += p.w / p.h;
    if (sum * target + GAP * (row.length - 1) >= width) {
      rows.push({ items: row, h: (width - GAP * (row.length - 1)) / sum });
      row = [];
      sum = 0;
    }
  }
  if (row.length) rows.push({ items: row, h: Math.min(target, (width - GAP * (row.length - 1)) / sum) });
  return rows;
}

function useWidth(ref: React.RefObject<HTMLElement | null>) {
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

interface Props {
  photos: RawPhoto[];
  /** row height to aim for on wide screens */
  rowHeight?: number;
  gap?: number;
  headerHeight?: number;
}

/** Photos grouped by part of the day, under chips that follow the scroll and jump between parts. */
export function PhotoGrid({ photos, rowHeight = 210, gap: GAP = 3, headerHeight = 48 }: Props) {
  const m = useModel();
  const ref = useRef<HTMLDivElement>(null);
  const width = useWidth(ref);

  const lines = useMemo<Line[]>(() => {
    if (!width) return [];
    const target = width < 700 ? Math.round(rowHeight * 0.62) : rowHeight;
    return m.folders.flatMap(f => {
      const items = photos.filter(p => p.folder === f.id);
      if (!items.length) return [];
      return [
        { kind: "header" as const, key: `h-${f.id}`, name: f.name, count: items.length },
        ...justify(items, width, target, GAP).map((r, i) => ({ kind: "row" as const, key: `${f.id}-${i}`, ...r })),
      ];
    });
  }, [photos, width, m.folders, rowHeight, GAP]);

  // where each part of the day starts, measured from the top of the grid
  const sections = useMemo(() => {
    const out: (Section & { top: number })[] = [];
    let y = 0;
    for (const line of lines) {
      if (line.kind === "header") out.push({ id: line.key.slice(2), name: line.name, count: line.count, top: y });
      y += line.kind === "header" ? headerHeight : line.h + GAP;
    }
    return out;
  }, [lines, headerHeight, GAP]);

  const [margin, setMargin] = useState(0);
  useLayoutEffect(() => { setMargin(ref.current!.getBoundingClientRect().top + scrollY); });

  const v = useWindowVirtualizer({
    count: lines.length,
    estimateSize: i => (lines[i].kind === "header" ? headerHeight : (lines[i] as { h: number }).h + GAP),
    getItemKey: i => lines[i].key,
    overscan: 4,
    scrollMargin: margin,
  });

  const alt = (id: string) => { const d = describePhoto(m, id); return photoMeta(d.folder, d.names).alt; };
  const head = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string>();
  const [stuck, setStuck] = useState(false);
  const jumping = useRef<number | null>(null);
  /** the bottom of everything pinned to the top of the window: header plus chips */
  const pinned = () => {
    const el = head.current;
    return el ? parseFloat(getComputedStyle(el).top) + el.offsetHeight : 0;
  };

  useEffect(() => {
    const update = () => {
      const el = head.current;
      if (el) setStuck(el.getBoundingClientRect().top <= parseFloat(getComputedStyle(el).top) + 0.5 && scrollY > 0);
      if (jumping.current !== null) {
        // a jump is scrolling; settle once it stops
        clearTimeout(jumping.current);
        jumping.current = window.setTimeout(() => { jumping.current = null; update(); }, 120);
        return;
      }
      const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      const line = scrollY + pinned() + 2;
      const current = atBottom ? sections.at(-1) : sections.findLast(s => margin + s.top <= line) ?? sections[0];
      setActive(current?.id);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, [sections, margin]);

  const jump = (id: string) => {
    const s = sections.find(x => x.id === id)!;
    setActive(id);
    jumping.current = window.setTimeout(() => { jumping.current = null; }, 120);
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTo({ top: margin + s.top - pinned(), behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <>
    {sections.length > 1 && (
      <div ref={head} className="photos-head" data-stuck={stuck || undefined}><Chapters sections={sections} active={active} onJump={jump} /></div>
    )}
    <div ref={ref} className="grid" style={{ height: v.getTotalSize() }}>
      {v.getVirtualItems().map(item => {
        const line = lines[item.index];
        const style = { transform: `translateY(${item.start - margin}px)` };
        if (line.kind === "header") {
          return (
            <h2 key={line.key} className="fh" style={{ ...style, height: headerHeight }}>
              {line.name}<span>{count(line.count, "photo")}</span>
            </h2>
          );
        }
        return (
          <div key={line.key} className="row" style={{ ...style, height: line.h, gap: GAP }}>
            {line.items.map(p => (
              <PhotoLink key={p.id} photoId={p.id} className="tile"
                style={{ width: (line.h * p.w) / p.h, height: line.h }}>
                <img loading="lazy" src={thumbSrc(p.id)} alt={alt(p.id)} />
              </PhotoLink>
            ))}
          </div>
        );
      })}
    </div>
    </>
  );
}
