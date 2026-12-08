import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { thumbSrc, useModel, type RawPhoto } from "../data";
import { FaceBoxes } from "./FaceBoxes";
import { count } from "../format";

const GAP = 6;

type Line =
  | { kind: "header"; key: string; name: string; count: number }
  | { kind: "row"; key: string; h: number; items: RawPhoto[] };

/** Justified rows: fill each row to the container width at roughly the target height. */
function justify(photos: RawPhoto[], width: number, target: number) {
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

interface Props { photos: RawPhoto[]; highlight: string[]; onOpen: (id: string) => void }

export function PhotoGrid({ photos, highlight, onOpen }: Props) {
  const m = useModel();
  const ref = useRef<HTMLDivElement>(null);
  const width = useWidth(ref);

  const lines = useMemo<Line[]>(() => {
    if (!width) return [];
    const target = width < 700 ? 160 : 240;
    return m.index.folders.flatMap(f => {
      const items = photos.filter(p => p.folder === f.id);
      if (!items.length) return [];
      return [
        { kind: "header" as const, key: `h-${f.id}`, name: f.name, count: items.length },
        ...justify(items, width, target).map((r, i) => ({ kind: "row" as const, key: `${f.id}-${i}`, ...r })),
      ];
    });
  }, [photos, width, m.index.folders]);

  const [margin, setMargin] = useState(0);
  useLayoutEffect(() => { setMargin(ref.current!.getBoundingClientRect().top + scrollY); });

  const v = useWindowVirtualizer({
    count: lines.length,
    estimateSize: i => (lines[i].kind === "header" ? 46 : (lines[i] as { h: number }).h + GAP),
    getItemKey: i => lines[i].key,
    overscan: 4,
    scrollMargin: margin,
  });

  return (
    <div ref={ref} className="grid" style={{ height: v.getTotalSize() }}>
      {v.getVirtualItems().map(item => {
        const line = lines[item.index];
        const style = { transform: `translateY(${item.start - margin}px)` };
        if (line.kind === "header") {
          return (
            <h2 key={line.key} className="fh" style={style}>
              {line.name}<span>{count(line.count, "photo")}</span>
            </h2>
          );
        }
        return (
          <div key={line.key} className="row" style={{ ...style, height: line.h }}>
            {line.items.map(p => (
              <button key={p.id} type="button" className="tile" onClick={() => onOpen(p.id)}
                style={{ width: (line.h * p.w) / p.h, height: line.h }} aria-label={`Open ${p.title}`}>
                <img loading="lazy" src={thumbSrc(p.id)} alt="" />
                <FaceBoxes photoId={p.id} highlight={highlight} />
                <span className="cap">{p.title}</span>
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}
