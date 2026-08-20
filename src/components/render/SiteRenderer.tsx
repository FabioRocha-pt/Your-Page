"use client";
/* ============================================================
   SiteRenderer — turns a Site document into a page.

   `mode="editor"` adds selection affordances and disables outbound
   links; `mode="live"` is exactly what a visitor gets. There is no
   second code path, which is the whole point: the preview cannot
   drift from the published page.
   ============================================================ */
import { useEffect, useRef } from "react";
import { blockMeta, type Block, type Site } from "@/lib/schema";
import { entitlementsFor, planAllows } from "@/lib/plans";
import { useMagnetic, useReveal, useSpotlight } from "@/components/fx";
import { VIEWS, type RenderMode } from "./blocks";

function BlockShell({
  block,
  site,
  mode,
  selected,
  onSelect,
  index,
}: {
  block: Block;
  site: Site;
  mode: RenderMode;
  selected?: boolean;
  onSelect?: (id: string) => void;
  index: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const { ref: revealRef, props: revealProps } = useReveal<HTMLDivElement>(
    block.fx.reveal !== "off",
    Math.min(index, 4) * (block.fx.stagger / 3)
  );
  useSpotlight(host, block.fx.spotlight);
  useMagnetic(host, block.fx.magnetic);

  const View = VIEWS[block.type];
  const revealing = block.fx.reveal !== "off";

  return (
    <div
      ref={host}
      className={block.fx.spotlight ? "yp-spot" : undefined}
      data-hot="false"
      data-block={block.id}
      onClick={
        mode === "editor" && onSelect
          ? (e) => {
              e.preventDefault();
              onSelect(block.id);
            }
          : undefined
      }
      style={
        mode === "editor"
          ? {
              position: "relative",
              cursor: "pointer",
              outline: selected ? "2px solid var(--orange)" : "none",
              outlineOffset: -2,
              borderRadius: 8,
            }
          : undefined
      }
    >
      {mode === "editor" && selected ? (
        <span
          style={{
            position: "absolute",
            top: 6,
            left: 6,
            zIndex: 20,
            fontSize: 9,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            padding: "4px 8px",
            borderRadius: 99,
            background: "var(--orange)",
            color: "#0b0b0d",
            fontWeight: 800,
            pointerEvents: "none",
          }}
        >
          {block.type}
        </span>
      ) : null}
      <div
        ref={revealRef}
        className={revealing ? "yp-reveal" : undefined}
        data-variant={revealing ? block.fx.reveal : undefined}
        {...(revealing ? revealProps : {})}
        style={{ ["--dist" as string]: `${block.fx.revealDistance}px` }}
      >
        <View block={block} site={site} mode={mode} />
      </div>
    </div>
  );
}

/**
 * Counts a visitor acting on the page. Delegated once at the root rather
 * than wired into every block, and sent with sendBeacon so it survives the
 * navigation it is reporting.
 */
function useClickTracking(slug: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest(
        "a[href], button, [data-magnetic]"
      );
      if (!el) return;
      // ignore the YourPage badge — that is our click, not the artist's
      if (el.closest(".yp-badge")) return;
      const body = JSON.stringify({ slug });
      try {
        if (navigator.sendBeacon) {
          navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
          return;
        }
      } catch {
        /* fall through to fetch */
      }
      void fetch("/api/track", { method: "POST", body, keepalive: true }).catch(
        () => undefined
      );
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [slug, enabled]);
}

export function SiteRenderer({
  site,
  mode = "live",
  selectedId,
  onSelect,
}: {
  site: Site;
  mode?: RenderMode;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const ent = entitlementsFor(site.plan);
  useClickTracking(site.slug, mode === "live" && site.published);
  // The plan gate lives here, once: sections the plan does not cover are not
  // rendered, but they stay in the document so an upgrade brings them back.
  const visible = site.blocks
    .filter((b) => b.visible)
    .filter((b) => planAllows(site.plan, blockMeta(b.type).minPlan));
  const capped = Number.isFinite(ent.blocksPerSite)
    ? visible.slice(0, ent.blocksPerSite)
    : visible;

  return (
    <div
      className={`yp${site.theme.grain ? " yp-grain" : ""}`}
      data-theme={site.theme.mode}
      data-theme-mode={site.theme.mode}
      data-accent={site.theme.accent}
      data-font={site.theme.font}
      data-width={site.theme.width}
    >
      {capped.map((b, i) => (
        <BlockShell
          key={b.id}
          block={b}
          site={site}
          mode={mode}
          index={i}
          selected={selectedId === b.id}
          onSelect={onSelect}
        />
      ))}

      {ent.ads ? (
        <div className="yp-inner">
          <div className="yp-ad">
            <span>Sponsored — hidden on Pro</span>
            <b>Your ad could be the reason this page is free.</b>
            <p>Upgrade to remove advertising and the YourPage badge.</p>
          </div>
        </div>
      ) : null}

      <div className="yp-foot">
        <div className="yp-inner">
          <div className="n">{site.title}</div>
          <div className="c">
            © {new Date().getFullYear()} · All rights reserved
          </div>
          {!ent.removeBranding ? (
            <a className="yp-badge" href="/" target="_top">
              <span className="m">Y</span>
              Built with YourPage
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
