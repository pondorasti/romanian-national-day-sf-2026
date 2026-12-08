import { useEffect, useRef } from "react";
import { num } from "../format";

export interface Section { id: string; name: string; count: number }

/** The parts of the day, pinned over the grid: the one in view is lit, and a tap scrolls to it. */
export function Chapters({ sections, active, onJump }: { sections: Section[]; active?: string; onJump: (id: string) => void }) {
  const nav = useRef<HTMLElement>(null);
  // on phones the chips are one swipeable row: keep the lit one in view (sideways only, never moving the page)
  useEffect(() => {
    const el = nav.current, chip = el?.querySelector<HTMLElement>(".chapter.on");
    if (!el || !chip || el.scrollWidth <= el.clientWidth) return;
    const pad = 16, left = chip.offsetLeft - el.offsetLeft, right = left + chip.offsetWidth;
    if (left - pad < el.scrollLeft) el.scrollTo({ left: left - pad, behavior: "smooth" });
    else if (right + pad > el.scrollLeft + el.clientWidth) el.scrollTo({ left: right + pad - el.clientWidth, behavior: "smooth" });
  }, [active]);
  return (
    <nav ref={nav} className="chapters" aria-label="Parts of the day">
      {sections.map(s => (
        <button key={s.id} type="button" className={s.id === active ? "chapter on" : "chapter"}
          aria-current={s.id === active ? "location" : undefined} onClick={() => onJump(s.id)}>
          {s.name}<small>{num(s.count)}</small>
        </button>
      ))}
    </nav>
  );
}
