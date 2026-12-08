import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { EVENT } from "../event";
import { PersonSearch } from "./PersonSearch";

// lit only on the two root pages, not on a person's page or in the viewer
const rootOnly = { activeOptions: { exact: true, includeSearch: false }, activeProps: { className: "on" } } as const;

type Pill = { x: number; w: number; visible: boolean; motion: "none" | "fade" | "slide" };

/**
 * One pill behind the tabs that follows the active one: it slides between tabs,
 * fades in where it lands when a tab becomes active, and fades out in place when none is.
 */
function useTabPill(nav: React.RefObject<HTMLElement | null>) {
  const pathname = useLocation({ select: l => l.pathname });
  const [pill, setPill] = useState<Pill>({ x: 0, w: 0, visible: false, motion: "none" });
  const first = useRef(true);

  useLayoutEffect(() => {
    const el = nav.current!;
    const measure = (moved: boolean) => {
      const on = el.querySelector<HTMLElement>("a.on");
      setPill(prev => {
        if (!on) return prev.visible ? { ...prev, visible: false, motion: first.current ? "none" : "fade" } : prev;
        const x = on.offsetLeft, w = on.offsetWidth;
        // a resize that didn't move the tab leaves any running animation alone
        if (!moved && prev.visible && prev.x === x && prev.w === w) return prev;
        const motion = first.current || !moved ? "none" : prev.visible ? "slide" : "fade";
        return { x, w, visible: true, motion };
      });
      first.current = false;
    };
    measure(true);
    // tab widths change when fonts load or the layout switches to mobile; follow without animating
    const ro = new ResizeObserver(() => measure(false));
    ro.observe(el);
    return () => ro.disconnect();
  }, [nav, pathname]);

  return pill;
}

/** Publish the header's exact (sub-pixel) height as --hdr-h, so things pinned under it (the chips) sit flush on any layout. */
function useHeaderHeight(header: React.RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = header.current!;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--hdr-h", `${el.getBoundingClientRect().height}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, [header]);
}

export function Header() {
  const header = useRef<HTMLElement>(null);
  const nav = useRef<HTMLElement>(null);
  const pill = useTabPill(nav);
  useHeaderHeight(header);
  return (
    <header ref={header} className="hdr">
      <Link to="/" className="brand" aria-label={`${EVENT.title}: home`}>
        <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
        <span className="brand-name">{EVENT.title}</span>
      </Link>
      <nav ref={nav} className="hdr-nav" aria-label="Views">
        <span className="hdr-pill" aria-hidden="true" data-visible={pill.visible || undefined} data-motion={pill.motion}
          style={{ width: pill.w, transform: `translateX(${pill.x}px)` }} />
        <Link to="/" {...rootOnly}>Photos</Link>
        <Link to="/people" {...rootOnly}>People</Link>
      </nav>
      <PersonSearch />
    </header>
  );
}
