"use client";
import { useEffect, useState } from "react";
import { EFFECTS } from "@/lib/effects";

/**
 * Scroll-spy rail. Reads positions against a fixed line just below the
 * sticky nav rather than using intersection ratios — with benches this tall,
 * several are always intersecting at once and ratio-based spying lags.
 */
export function LabIndex() {
  const [active, setActive] = useState(EFFECTS[0].id);

  useEffect(() => {
    const LINE = 150;
    let raf = 0;

    const read = () => {
      raf = 0;
      let current = EFFECTS[0].id;
      for (const e of EFFECTS) {
        const node = document.getElementById(e.id);
        if (!node) continue;
        if (node.getBoundingClientRect().top <= LINE) current = e.id;
        else break;
      }
      setActive(current);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };

    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <nav className="lab-index" aria-label="Effect index">
      <h5>12 effects</h5>
      {EFFECTS.map((e) => (
        <a key={e.id} href={`#${e.id}`} data-on={active === e.id}>
          <i>{e.num}</i>
          {e.title}
        </a>
      ))}
    </nav>
  );
}
