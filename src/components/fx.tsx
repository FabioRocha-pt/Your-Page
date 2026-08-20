"use client";
/* ============================================================
   Motion runtime — the same hooks power the Motion Lab benches,
   the builder preview and published pages. One scroll listener
   and one pointer listener for the whole document.
   ============================================================ */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const fine = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

/* ---------- shared scroll bus ---------- */
type ScrollFn = () => void;
const subscribers = new Set<ScrollFn>();
let attached = false;
let raf = 0;

function flush() {
  raf = 0;
  subscribers.forEach((fn) => fn());
}

function onScroll() {
  if (!raf) raf = requestAnimationFrame(flush);
}

function subscribe(fn: ScrollFn): () => void {
  subscribers.add(fn);
  if (!attached) {
    attached = true;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
  }
  fn();
  return () => {
    subscribers.delete(fn);
    if (!subscribers.size) {
      attached = false;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    }
  };
}

/* ============================================================
   01 — parallax
   Translates an element against the centre of its scroll container.
   `strength` 0 disables the hook entirely (no listener attached).
   ============================================================ */
export function useParallax<T extends HTMLElement>(
  ref: RefObject<T | null>,
  strength: number,
  opts: { axis?: "y" | "x"; scale?: boolean } = {}
) {
  const { axis = "y", scale = false } = opts;
  useEffect(() => {
    const el = ref.current;
    if (!el || !strength || reduced()) {
      if (el) el.style.transform = "";
      return;
    }
    // parallax inside a scrollable panel (builder preview / lab bench)
    const scroller = findScroller(el);
    const read = () => {
      const view = scroller
        ? scroller.getBoundingClientRect()
        : ({ top: 0, height: window.innerHeight } as DOMRect);
      const r = el.getBoundingClientRect();
      const delta = r.top + r.height / 2 - (view.top + view.height / 2);
      const shift = -delta * strength;
      const t =
        axis === "y" ? `translate3d(0,${shift.toFixed(2)}px,0)` : `translate3d(${shift.toFixed(2)}px,0,0)`;
      el.style.transform = scale ? `${t} scale(${1 + strength * 0.12})` : t;
    };
    if (scroller) {
      let r2 = 0;
      const h = () => {
        if (!r2) r2 = requestAnimationFrame(() => ((r2 = 0), read()));
      };
      scroller.addEventListener("scroll", h, { passive: true });
      window.addEventListener("resize", h, { passive: true });
      read();
      return () => {
        scroller.removeEventListener("scroll", h);
        window.removeEventListener("resize", h);
        cancelAnimationFrame(r2);
      };
    }
    return subscribe(read);
  }, [ref, strength, axis, scale]);
}

function findScroller(el: HTMLElement): HTMLElement | null {
  let p: HTMLElement | null = el.parentElement;
  while (p) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight + 4) return p;
    p = p.parentElement;
  }
  return null;
}

/* ============================================================
   02 — pointer tilt with specular sweep
   ============================================================ */
export function useTilt<T extends HTMLElement>(
  ref: RefObject<T | null>,
  maxDeg: number,
  opts: { glare?: boolean; lift?: number } = {}
) {
  const { glare = true, lift = 0 } = opts;
  useEffect(() => {
    const el = ref.current;
    if (!el || !maxDeg || reduced() || !fine()) {
      if (el) el.style.transform = "";
      return;
    }
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `rotateY(${(x * maxDeg).toFixed(2)}deg) rotateX(${(-y * maxDeg).toFixed(2)}deg)${lift ? ` translateZ(${lift}px)` : ""}`;
      if (glare) {
        el.style.setProperty("--gx", `${(50 + x * 100).toFixed(1)}%`);
        el.style.setProperty("--gy", `${(50 + y * 100).toFixed(1)}%`);
      }
    };
    const leave = () => {
      el.style.transform = "";
      el.style.setProperty("--gx", "50%");
      el.style.setProperty("--gy", "50%");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [ref, maxDeg, glare, lift]);
}

/* ============================================================
   03 — scroll reveal
   Returns a ref + the data attributes the CSS keys off.
   ============================================================ */
export function useReveal<T extends HTMLElement>(
  enabled = true,
  delayMs = 0
): { ref: RefObject<T | null>; props: Record<string, string> } {
  const ref = useRef<T | null>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!enabled || reduced()) {
      setSeen(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          if (delayMs) window.setTimeout(() => setSeen(true), delayMs);
          else setSeen(true);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [enabled, delayMs]);

  return { ref, props: { "data-in": String(seen) } };
}

/* ============================================================
   06 — cursor spotlight over a container
   ============================================================ */
export function useSpotlight<T extends HTMLElement>(
  ref: RefObject<T | null>,
  enabled: boolean
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || !fine()) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--sx", `${e.clientX - r.left}px`);
      el.style.setProperty("--sy", `${e.clientY - r.top}px`);
      el.dataset.hot = "true";
    };
    const leave = () => {
      el.dataset.hot = "false";
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [ref, enabled]);
}

/* ============================================================
   07 — magnetic pull on descendants matching a selector
   ============================================================ */
export function useMagnetic<T extends HTMLElement>(
  ref: RefObject<T | null>,
  strength: number,
  selector = "[data-magnetic]",
  radius = 160
) {
  useEffect(() => {
    const host = ref.current;
    if (!host || !strength || reduced() || !fine()) return;
    const targets = () => Array.from(host.querySelectorAll<HTMLElement>(selector));
    let items = targets();
    const mo = new MutationObserver(() => (items = targets()));
    mo.observe(host, { childList: true, subtree: true });

    const move = (e: PointerEvent) => {
      for (const el of items) {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const pull = Math.max(0, 1 - Math.hypot(dx, dy) / radius) * strength;
        el.style.transform = pull
          ? `translate(${(dx * pull).toFixed(1)}px,${(dy * pull).toFixed(1)}px)`
          : "";
      }
    };
    const leave = () => items.forEach((el) => (el.style.transform = ""));
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      mo.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      leave();
    };
  }, [ref, strength, selector, radius]);
}

/* ============================================================
   utilities
   ============================================================ */

/** progress 0→1 of an element crossing the viewport */
export function useScrollProgress<T extends HTMLElement>(ref: RefObject<T | null>) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return subscribe(() => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      setP(Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))));
    });
  }, [ref]);
  return p;
}

/** true after the component has mounted on the client */
export function useMounted() {
  const [m, setM] = useState(false);
  useLayoutEffect(() => setM(true), []);
  return m;
}

/** stable stringified callback for imperative one-off DOM work */
export function useEvent<A extends unknown[], R>(fn: (...a: A) => R) {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  return useCallback((...a: A) => ref.current(...a), []);
}
