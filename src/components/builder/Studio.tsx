"use client";
/* ============================================================
   Studio — the page builder.

   Three panes: sections, live device preview, inspector.
   The document is held in one piece of state and autosaved; the
   preview is the production renderer, not a mock.
   ============================================================ */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  BLOCK_CATALOG,
  blockMeta,
  type Block,
  type BlockType,
  type Fx,
  type Site,
} from "@/lib/schema";
import { entitlementsFor, planAllows } from "@/lib/plans";
import { getTemplate, makeBlock } from "@/lib/templates";
import { SiteRenderer } from "@/components/render/SiteRenderer";
import { ThemeToggle } from "@/components/chrome";
import { ContentEditor, MotionEditor, PagePanel } from "./inspector";

type Device = "phone" | "tablet" | "desktop";
type Tab = "content" | "motion" | "page";
type SaveState = "clean" | "dirty" | "saving" | "error";

/* ============================================================
   Edit history.

   A pure reducer, so React's development double-invoke cannot push a
   duplicate entry. Rapid edits of the same kind — typing a headline,
   dragging a slider — coalesce into one entry, otherwise undo would walk
   back one keystroke at a time.
   ============================================================ */
const HISTORY_LIMIT = 60;
const COALESCE_MS = 600;

interface History {
  present: Site;
  past: Site[];
  future: Site[];
  /** timestamp of the last commit, for coalescing */
  stamp: number;
}

type HistoryAction =
  | { type: "commit"; fn: (s: Site) => Site; coalesce: boolean; at: number }
  | { type: "undo" }
  | { type: "redo" };

function history(h: History, a: HistoryAction): History {
  switch (a.type) {
    case "commit": {
      const next = a.fn(h.present);
      if (next === h.present) return h;
      const merge = a.coalesce && a.at - h.stamp < COALESCE_MS && h.past.length > 0;
      return {
        present: next,
        past: merge ? h.past : [...h.past, h.present].slice(-HISTORY_LIMIT),
        future: [],
        stamp: a.at,
      };
    }
    case "undo": {
      if (!h.past.length) return h;
      return {
        present: h.past[h.past.length - 1],
        past: h.past.slice(0, -1),
        future: [h.present, ...h.future].slice(0, HISTORY_LIMIT),
        stamp: 0,
      };
    }
    case "redo": {
      if (!h.future.length) return h;
      const [next, ...rest] = h.future;
      return {
        present: next,
        past: [...h.past, h.present].slice(-HISTORY_LIMIT),
        future: rest,
        stamp: 0,
      };
    }
  }
}

export function Studio({ initial }: { initial: Site }) {
  const [hist, dispatch] = useReducer(history, {
    present: initial,
    past: [],
    future: [],
    stamp: 0,
  });
  const site = hist.present;

  /** Every document change goes through here, so nothing escapes undo. */
  const commit = useCallback(
    (fn: (s: Site) => Site, coalesce = false) =>
      dispatch({ type: "commit", fn, coalesce, at: Date.now() }),
    []
  );

  const [selected, setSelected] = useState<string | null>(
    initial.blocks[0]?.id ?? null
  );
  const [device, setDevice] = useState<Device>("phone");
  const [tab, setTab] = useState<Tab>("content");
  const [state, setState] = useState<SaveState>("clean");
  const [notice, setNotice] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(initial.published);
  const [adding, setAdding] = useState(false);
  const [presets, setPresets] = useState<Record<string, Partial<Fx>>>({});
  const dragFrom = useRef<number | null>(null);
  const firstRun = useRef(true);

  const ent = entitlementsFor(site.plan);
  const block = site.blocks.find((b) => b.id === selected) ?? null;

  /* ---------- motion kit saved from the Motion Lab ---------- */
  useEffect(() => {
    try {
      const raw = localStorage.getItem("yourpage-fx-presets");
      if (raw) setPresets(JSON.parse(raw) as Record<string, Partial<Fx>>);
    } catch {
      /* ignore */
    }
  }, []);

  /* ---------- autosave ---------- */
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setState("dirty");
    const t = window.setTimeout(async () => {
      setState("saving");
      try {
        const res = await fetch(`/api/sites/${site.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ site }),
        });
        if (!res.ok) {
          const j = (await res.json().catch(() => ({}))) as { error?: string };
          setNotice(j.error ?? "Could not save.");
          setState("error");
          return;
        }
        setState("clean");
        setNotice(null);
      } catch {
        setState("error");
        setNotice("Offline — changes are kept in this tab.");
      }
    }, 900);
    return () => window.clearTimeout(t);
  }, [site]);

  /* ---------- document updates ---------- */
  // page-level fields are typed into, so they coalesce
  const update = useCallback(
    (patch: Partial<Site>) => commit((s) => ({ ...s, ...patch }), true),
    [commit]
  );

  const patchBlock = useCallback(
    (id: string, fn: (b: Block) => Block, coalesce = false) =>
      commit(
        (s) => ({ ...s, blocks: s.blocks.map((b) => (b.id === id ? fn(b) : b)) }),
        coalesce
      ),
    [commit]
  );

  const patchProps = useCallback(
    (props: Record<string, unknown>) => {
      if (!selected) return;
      patchBlock(
        selected,
        (b) => ({ ...b, props: { ...b.props, ...props } }) as Block,
        true
      );
    },
    [selected, patchBlock]
  );

  const patchFx = useCallback(
    (fx: Partial<Fx>) => {
      if (!selected) return;
      patchBlock(selected, (b) => ({ ...b, fx: { ...b.fx, ...fx } }), true);
    },
    [selected, patchBlock]
  );

  /* ---------- section operations ---------- */
  const addBlock = (type: BlockType) => {
    const meta = blockMeta(type);
    if (!planAllows(site.plan, meta.minPlan)) {
      setNotice(`${meta.label} needs the ${meta.minPlan} plan.`);
      return;
    }
    if (
      Number.isFinite(ent.blocksPerSite) &&
      site.blocks.length >= ent.blocksPerSite
    ) {
      setNotice(
        `Your ${site.plan} plan allows ${ent.blocksPerSite} sections. Remove one or upgrade.`
      );
      return;
    }
    if (!meta.repeatable && site.blocks.some((b) => b.type === type)) {
      setNotice(`Only one ${meta.label} section per page.`);
      return;
    }
    const b = makeBlock(type, { name: site.title, seed: site.slug });
    commit((s) => ({ ...s, blocks: [...s.blocks, b] }));
    setSelected(b.id);
    setTab("content");
    setAdding(false);
    setNotice(null);
  };

  const removeBlock = (id: string) => {
    commit((s) => ({ ...s, blocks: s.blocks.filter((b) => b.id !== id) }));
    if (selected === id) setSelected(null);
    setNotice("Section removed — press Ctrl+Z to bring it back.");
  };

  const reorder = (from: number, to: number) => {
    if (from === to) return;
    commit((s) => {
      if (to < 0 || to >= s.blocks.length) return s;
      const blocks = s.blocks.slice();
      const [moved] = blocks.splice(from, 1);
      blocks.splice(to, 0, moved);
      return { ...s, blocks };
    });
  };

  const switchTemplate = (id: string) => {
    const tpl = getTemplate(id);
    commit((s) => ({
      ...s,
      template: tpl.id,
      theme: { ...s.theme, accent: tpl.accent, font: tpl.font, mode: tpl.mode },
      blocks: s.blocks.map((b) => ({
        ...b,
        fx: {
          ...b.fx,
          reveal: tpl.motion.reveal,
          parallax: b.type === "hero" ? tpl.motion.parallax : b.fx.parallax,
        },
      })),
    }));
  };

  /* ---------- keyboard ---------- */
  const canUndo = hist.past.length > 0;
  const canRedo = hist.future.length > 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z") return;
      // let the browser handle undo inside a field the user is typing in
      const el = document.activeElement;
      if (
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        (el as HTMLElement | null)?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      dispatch({ type: e.shiftKey ? "redo" : "undo" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ---------- publish ---------- */
  const publish = async (live: boolean) => {
    setPublishing(true);
    try {
      // flush pending edits first so the live page matches the editor
      await fetch(`/api/sites/${site.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site }),
      });
      const res = await fetch(`/api/sites/${site.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publish: live }),
      });
      if (res.ok) {
        setPublished(live);
        setState("clean");
        setNotice(live ? `Live at /p/${site.slug}` : "Page taken offline.");
      } else {
        setNotice("Publish failed.");
      }
    } finally {
      setPublishing(false);
    }
  };

  /* Which sections actually reach a visitor, using the same rule as the
     renderer: plan-allowed types first, then the section count cap. */
  const publishedIds = useMemo(() => {
    const eligible = site.blocks
      .filter((b) => b.visible)
      .filter((b) => planAllows(site.plan, blockMeta(b.type).minPlan));
    const shown = Number.isFinite(ent.blocksPerSite)
      ? eligible.slice(0, ent.blocksPerSite)
      : eligible;
    return new Set(shown.map((b) => b.id));
  }, [site.blocks, site.plan, ent.blocksPerSite]);

  const hiddenByPlan = site.blocks.filter(
    (b) => b.visible && !publishedIds.has(b.id)
  ).length;

  return (
    <div className="app-shell">
      {/* ---------------- top bar ---------------- */}
      <header className="app-bar">
        <Link className="brand" href="/dashboard" style={{ fontSize: 14 }}>
          <span className="mark" style={{ width: 28, height: 28, fontSize: 13 }}>
            Y
          </span>
        </Link>
        <div className="sep" />
        <div>
          <div className="title">{site.title}</div>
          <div className="sub">
            /p/{site.slug} · {getTemplate(site.template).name}
          </div>
        </div>
        <span className="plan-badge" data-plan={site.plan}>
          {site.plan}
        </span>
        <div className="grow" />
        <button
          className="iconbtn sm"
          disabled={!canUndo}
          onClick={() => dispatch({ type: "undo" })}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          ↶
        </button>
        <button
          className="iconbtn sm"
          disabled={!canRedo}
          onClick={() => dispatch({ type: "redo" })}
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
        >
          ↷
        </button>
        <div className="sep" />
        <div
          className="save-state"
          data-dirty={state === "dirty"}
          data-saving={state === "saving"}
          title={notice ?? undefined}
        >
          <i />
          {state === "saving"
            ? "Saving…"
            : state === "dirty"
              ? "Unsaved"
              : state === "error"
                ? "Save failed"
                : "Saved"}
        </div>
        <ThemeToggle className="iconbtn sm" />
        <Link className="btn sm" href={`/p/${site.slug}`} target="_blank">
          Preview ↗
        </Link>
        {published ? (
          <button
            className="btn sm"
            disabled={publishing}
            onClick={() => publish(false)}
          >
            Unpublish
          </button>
        ) : null}
        <button
          className="btn sm accent"
          disabled={publishing}
          onClick={() => publish(true)}
        >
          {publishing ? "Publishing…" : published ? "Republish" : "Publish ↗"}
        </button>
      </header>

      {notice ? (
        <div
          style={{
            padding: "10px 18px",
            background: "color-mix(in srgb,var(--orange) 14%,transparent)",
            borderBottom: "1px solid var(--line)",
            fontSize: 12.5,
            display: "flex",
            gap: 12,
            alignItems: "center",
          }}
        >
          <span style={{ flex: 1 }}>{notice}</span>
          {notice.includes("plan") ? (
            <Link className="btn sm accent" href="/pricing">
              Upgrade ↗
            </Link>
          ) : null}
          <button className="xbtn" onClick={() => setNotice(null)}>
            ✕
          </button>
        </div>
      ) : null}

      <div className="studio">
        {/* ---------------- left: sections ---------------- */}
        <div className="pane left">
          <div className="pane-title">
            <span>
              Sections · {site.blocks.length}
              {Number.isFinite(ent.blocksPerSite) ? `/${ent.blocksPerSite}` : ""}
            </span>
            <button onClick={() => setAdding((v) => !v)}>
              {adding ? "Close" : "Add +"}
            </button>
          </div>

          {adding ? (
            <div className="add-grid">
              {BLOCK_CATALOG.map((m) => {
                const locked = !planAllows(site.plan, m.minPlan);
                const dupe = !m.repeatable && site.blocks.some((b) => b.type === m.type);
                return (
                  <button
                    className="add-tile"
                    key={m.type}
                    data-locked={locked || dupe}
                    onClick={() => addBlock(m.type)}
                    title={
                      locked
                        ? `${m.minPlan} plan`
                        : dupe
                          ? "Already on this page"
                          : m.hint
                    }
                  >
                    {locked ? <span className="lock">{m.minPlan.toUpperCase()}</span> : null}
                    <span className="ic">{m.icon}</span>
                    <b>{m.label}</b>
                    <span>{dupe ? "already added" : m.hint}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="sec-list">
              {site.blocks.map((b, i) => {
                const m = blockMeta(b.type);
                const hasFx =
                  b.fx.parallax > 0 ||
                  b.fx.tilt > 0 ||
                  b.fx.spotlight ||
                  b.fx.magnetic > 0;
                const capped = b.visible && !publishedIds.has(b.id);
                return (
                  <div
                    className="sec-item"
                    key={b.id}
                    data-on={selected === b.id}
                    data-hidden={!b.visible || capped}
                    draggable
                    onDragStart={() => (dragFrom.current = i)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.currentTarget.dataset.drag = "over";
                    }}
                    onDragLeave={(e) => {
                      delete e.currentTarget.dataset.drag;
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      delete e.currentTarget.dataset.drag;
                      if (dragFrom.current !== null) reorder(dragFrom.current, i);
                      dragFrom.current = null;
                    }}
                    onClick={() => {
                      setSelected(b.id);
                      setTab("content");
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`${sectionLabel(b)} — ${m.label}. Alt with arrow keys to reorder.`}
                    onKeyDown={(e) => {
                      if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
                        e.preventDefault();
                        reorder(i, i + (e.key === "ArrowUp" ? -1 : 1));
                        // keep focus on the row that moved
                        const list = e.currentTarget.parentElement;
                        const to = i + (e.key === "ArrowUp" ? -1 : 1);
                        window.requestAnimationFrame(() =>
                          (list?.children[to] as HTMLElement | undefined)?.focus()
                        );
                        return;
                      }
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelected(b.id);
                        setTab("content");
                      }
                    }}
                  >
                    {hasFx ? <span className="fx-dot" /> : null}
                    <span className="grip">⠿</span>
                    <span className="ic">{m.icon}</span>
                    <span className="lbl">
                      <b>{sectionLabel(b)}</b>
                      <span>
                        {m.label}
                        {capped ? " · not published on this plan" : ""}
                      </span>
                    </span>
                    <button
                      className="eye"
                      title={b.visible ? "Hide" : "Show"}
                      onClick={(e) => {
                        e.stopPropagation();
                        patchBlock(b.id, (x) => ({ ...x, visible: !x.visible }));
                      }}
                    >
                      {b.visible ? "◉" : "○"}
                    </button>
                    <button
                      className="eye"
                      title="Delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeBlock(b.id);
                      }}
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {site.blocks.length > 1 && !adding ? (
            <p className="ctl-note" style={{ borderTop: 0, paddingTop: 10 }}>
              Drag to reorder, or focus a section and use{" "}
              <span className="mono">Alt</span> + <span className="mono">↑↓</span>.
              Undo with <span className="mono">Ctrl+Z</span>.
            </p>
          ) : null}

          {hiddenByPlan ? (
            <div className="upsell" style={{ marginTop: 14 }}>
              <b>
                {hiddenByPlan} section{hiddenByPlan > 1 ? "s" : ""} will not publish
              </b>
              <p>
                They stay saved and untouched — they simply do not appear to visitors
                on the {site.plan} plan. Upgrading brings them back exactly as they
                are.
              </p>
              <Link className="btn sm accent block" href="/pricing">
                Unlock them ↗
              </Link>
            </div>
          ) : null}

          {!ent.advancedMotion ? (
            <div className="upsell">
              <b>You are on {site.plan}</b>
              <p>
                {ent.blocksPerSite} sections, {ent.itemsPerBlock} items each, ads on
                the page. Pro removes all three.
              </p>
              <Link className="btn sm accent block" href="/pricing">
                See plans ↗
              </Link>
            </div>
          ) : null}
        </div>

        {/* ---------------- centre: live preview ---------------- */}
        <div className="pane center">
          <div className="device-bar">
            <div className="seg">
              {(["phone", "tablet", "desktop"] as Device[]).map((d) => (
                <button key={d} data-on={device === d} onClick={() => setDevice(d)}>
                  {d === "phone" ? "Phone" : d === "tablet" ? "Tablet" : "Desktop"}
                </button>
              ))}
            </div>
            <span className="micro">
              Click any section in the preview to edit it
            </span>
          </div>
          <div className="device" data-device={device}>
            {device === "phone" ? <div className="device-notch" /> : null}
            <div className="device-screen">
              <SiteRenderer
                site={site}
                mode="editor"
                selectedId={selected}
                onSelect={(id) => {
                  setSelected(id);
                  setTab("content");
                }}
              />
            </div>
          </div>
        </div>

        {/* ---------------- right: inspector ---------------- */}
        <div className="pane right">
          <div className="insp-tabs">
            <button data-on={tab === "content"} onClick={() => setTab("content")}>
              Content
            </button>
            <button data-on={tab === "motion"} onClick={() => setTab("motion")}>
              Motion
            </button>
            <button data-on={tab === "page"} onClick={() => setTab("page")}>
              Page
            </button>
          </div>

          {tab === "page" ? (
            <PagePanel
              site={site}
              plan={site.plan}
              onSite={update}
              onTemplate={switchTemplate}
            />
          ) : !block ? (
            <div className="insp-empty">
              <span className="big">◇</span>
              Pick a section on the left — or click one straight in the preview — to
              edit its content and motion.
            </div>
          ) : (
            <>
              <div className="insp-head">
                <span className="ic">{blockMeta(block.type).icon}</span>
                <div>
                  <b>{sectionLabel(block)}</b>
                  <span>{blockMeta(block.type).label}</span>
                </div>
              </div>
              {tab === "content" ? (
                <ContentEditor block={block} plan={site.plan} patch={patchProps} />
              ) : (
                <MotionEditor
                  fx={block.fx}
                  plan={site.plan}
                  onChange={patchFx}
                  presets={presets}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function sectionLabel(b: Block): string {
  const p = b.props as unknown as Record<string, unknown>;
  const candidates = ["name", "heading", "title"];
  for (const k of candidates) {
    const v = p[k];
    if (typeof v === "string" && v.trim()) return v.trim().slice(0, 26);
  }
  if (b.type === "ticker") {
    const words = (p.words as string[] | undefined) ?? [];
    return words[0] ? `${words[0]}…` : "Ticker";
  }
  return blockMeta(b.type).label;
}
