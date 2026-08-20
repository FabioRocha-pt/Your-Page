"use client";
/* ============================================================
   Inspector — content editors per block type, plus the motion panel
   and the page-level theme panel.
   ============================================================ */
import Link from "next/link";
import { useState } from "react";
import type {
  AboutProps,
  Block,
  BookingProps,
  DomainClaim,
  EventsProps,
  Fx,
  GalleryProps,
  HeroProps,
  LinksProps,
  MerchProps,
  MusicProps,
  PlanId,
  QuotesProps,
  Site,
  TickerProps,
  VideoProps,
} from "@/lib/schema";
import { ACCENTS, FONTS, blockMeta } from "@/lib/schema";
import { entitlementsFor, planAllows } from "@/lib/plans";
import { TEMPLATES } from "@/lib/templates";
import { art } from "@/lib/art";
import { CNAME_TARGET, isApex } from "@/lib/domains";
import { Area, Chips, Choice, ListEditor, Media, Range, Switch, Text } from "./fields";

type Patch = (props: Record<string, unknown>) => void;

/* ============================================================
   CONTENT
   ============================================================ */
export function ContentEditor({
  block,
  plan,
  patch,
}: {
  block: Block;
  plan: PlanId;
  patch: Patch;
}) {
  const ent = entitlementsFor(plan);
  const cap = Number.isFinite(ent.itemsPerBlock) ? ent.itemsPerBlock : undefined;
  const capNote = `Upgrade for more than ${ent.itemsPerBlock}`;
  const seed = block.id;

  switch (block.type) {
    case "hero": {
      const p = block.props as HeroProps;
      return (
        <>
          <Choice
            label="Layout"
            value={p.layout}
            onChange={(layout) => patch({ layout })}
            options={[
              { value: "bottom", label: "Cover" },
              { value: "portrait", label: "Portrait" },
            ]}
          />
          <Text label="Artist name" value={p.name} onChange={(name) => patch({ name })} />
          <Text label="Role line" value={p.role} onChange={(role) => patch({ role })} placeholder="DJ · Producer" />
          <Area label="Tagline" value={p.tagline} onChange={(tagline) => patch({ tagline })} />
          <Media label="Cover image" value={p.cover} onChange={(cover) => patch({ cover })} seed={`${seed}-cover`} />
          {p.layout === "portrait" ? (
            <Media label="Portrait" value={p.avatar} onChange={(avatar) => patch({ avatar })} square seed={`${seed}-av`} />
          ) : null}
          <Chips label="Info chips" items={p.meta} onChange={(meta) => patch({ meta })} />
          <div className="row2">
            <Text label="Primary button" value={p.primaryLabel} onChange={(primaryLabel) => patch({ primaryLabel })} />
            <Text label="Links to" value={p.primaryHref} onChange={(primaryHref) => patch({ primaryHref })} />
          </div>
          <div className="row2">
            <Text label="Second button" value={p.secondaryLabel} onChange={(secondaryLabel) => patch({ secondaryLabel })} />
            <Text label="Links to" value={p.secondaryHref} onChange={(secondaryHref) => patch({ secondaryHref })} />
          </div>
          <Switch label="Scroll cue" value={p.scrollCue} onChange={(scrollCue) => patch({ scrollCue })} />
        </>
      );
    }

    case "ticker": {
      const p = block.props as TickerProps;
      return (
        <>
          <Chips label="Words" items={p.words} onChange={(words) => patch({ words })} />
          <Range label="Loop duration" value={p.speed} min={6} max={60} step={1} onChange={(speed) => patch({ speed })} format={(n) => `${n}s`} />
          <Range label="Band tilt" value={p.tilt} min={-6} max={6} step={0.1} onChange={(tilt) => patch({ tilt })} format={(n) => `${n.toFixed(1)}°`} />
        </>
      );
    }

    case "about": {
      const p = block.props as AboutProps;
      return (
        <>
          <Text label="Eyebrow" value={p.eyebrow} onChange={(eyebrow) => patch({ eyebrow })} />
          <Text label="Heading" value={p.heading} onChange={(heading) => patch({ heading })} />
          <Area label="Biography" value={p.body} onChange={(body) => patch({ body })} />
          <ListEditor
            label="Numbers"
            items={p.facts}
            onChange={(facts) => patch({ facts })}
            fields={[
              { key: "value", placeholder: "180+" },
              { key: "label", placeholder: "Shows played" },
            ]}
            blank={() => ({ value: "", label: "" })}
            max={cap}
            maxNote={capNote}
          />
        </>
      );
    }

    case "music": {
      const p = block.props as MusicProps;
      return (
        <>
          <Text label="Eyebrow" value={p.eyebrow} onChange={(eyebrow) => patch({ eyebrow })} />
          <Text label="Heading" value={p.heading} onChange={(heading) => patch({ heading })} />
          <Text label="Featured title" value={p.featuredTitle} onChange={(featuredTitle) => patch({ featuredTitle })} />
          <Text label="Featured meta" value={p.featuredMeta} onChange={(featuredMeta) => patch({ featuredMeta })} placeholder="Live set · 74 min" />
          <Media label="Artwork" value={p.featuredArt} onChange={(featuredArt) => patch({ featuredArt })} square seed={`${seed}-art`} />
          <Text
            label="Player embed URL"
            value={p.embedUrl}
            onChange={(embedUrl) => patch({ embedUrl })}
            placeholder="https://open.spotify.com/embed/..."
            hint="Spotify, SoundCloud or Mixcloud embed link"
          />
          <ListEditor
            label="Tracklist"
            items={p.tracks}
            onChange={(tracks) => patch({ tracks })}
            fields={[
              { key: "title", placeholder: "Track title" },
              { key: "meta", placeholder: "Original mix" },
              { key: "length", placeholder: "6:24" },
            ]}
            blank={() => ({ title: "", meta: "", length: "" })}
            max={cap}
            maxNote={capNote}
          />
        </>
      );
    }

    case "events": {
      const p = block.props as EventsProps;
      return (
        <>
          <Text label="Eyebrow" value={p.eyebrow} onChange={(eyebrow) => patch({ eyebrow })} />
          <Text label="Heading" value={p.heading} onChange={(heading) => patch({ heading })} />
          <ListEditor
            label="Dates"
            items={p.items}
            onChange={(items) => patch({ items })}
            fields={[
              { key: "day", placeholder: "14" },
              { key: "month", placeholder: "Sep" },
              { key: "title", placeholder: "Event name" },
              { key: "place", placeholder: "Venue · City" },
              { key: "href", placeholder: "Ticket link" },
            ]}
            blank={() => ({ day: "", month: "", title: "", place: "", href: "#", soldOut: false })}
            max={cap}
            maxNote={capNote}
          />
          <div className="field">
            <label>Sold out</label>
            {p.items.map((e, i) => (
              <Switch
                key={i}
                label={e.title || `Date ${i + 1}`}
                value={e.soldOut}
                onChange={(soldOut) => {
                  const items = p.items.slice();
                  items[i] = { ...items[i], soldOut };
                  patch({ items });
                }}
              />
            ))}
          </div>
        </>
      );
    }

    case "gallery": {
      const p = block.props as GalleryProps;
      return (
        <>
          <Text label="Eyebrow" value={p.eyebrow} onChange={(eyebrow) => patch({ eyebrow })} />
          <Text label="Heading" value={p.heading} onChange={(heading) => patch({ heading })} />
          <Choice
            label="Layout"
            value={p.layout}
            onChange={(layout) => patch({ layout })}
            options={[
              { value: "mosaic", label: "Mosaic" },
              { value: "strip", label: "Swipe" },
            ]}
          />
          <div className="field">
            <label>Images · {p.images.length}</label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 6 }}>
              {p.images.map((src, i) => (
                <button
                  key={i}
                  onClick={() => patch({ images: p.images.filter((_, k) => k !== i) })}
                  title="Remove"
                  style={{
                    aspectRatio: "1",
                    borderRadius: 10,
                    border: "1px solid var(--line)",
                    backgroundImage: `url("${src}")`,
                    backgroundSize: "cover",
                    cursor: "pointer",
                  }}
                />
              ))}
            </div>
            <button
              className="btn sm block"
              style={{ marginTop: 8 }}
              disabled={cap !== undefined && p.images.length >= cap}
              onClick={() =>
                patch({ images: [...p.images, art(`${seed}-${Date.now()}`)] })
              }
            >
              {cap !== undefined && p.images.length >= cap ? capNote : "Add image +"}
            </button>
            <span className="hint">Click a thumbnail to remove it</span>
          </div>
        </>
      );
    }

    case "video": {
      const p = block.props as VideoProps;
      return (
        <>
          <Text label="Eyebrow" value={p.eyebrow} onChange={(eyebrow) => patch({ eyebrow })} />
          <Text label="Heading" value={p.heading} onChange={(heading) => patch({ heading })} />
          <Text
            label="Embed URL"
            value={p.embedUrl}
            onChange={(embedUrl) => patch({ embedUrl })}
            placeholder="https://www.youtube.com/embed/..."
            hint="Use the /embed/ form of the link"
          />
          <Media label="Poster" value={p.poster} onChange={(poster) => patch({ poster })} seed={`${seed}-poster`} />
        </>
      );
    }

    case "links": {
      const p = block.props as LinksProps;
      return (
        <>
          <Text label="Eyebrow" value={p.eyebrow} onChange={(eyebrow) => patch({ eyebrow })} />
          <Text label="Heading" value={p.heading} onChange={(heading) => patch({ heading })} />
          <ListEditor
            label="Buttons"
            items={p.items}
            onChange={(items) => patch({ items })}
            fields={[
              { key: "icon", placeholder: "▶" },
              { key: "label", placeholder: "Spotify" },
              { key: "href", placeholder: "https://" },
            ]}
            blank={() => ({ icon: "↗", label: "", href: "" })}
            max={cap}
            maxNote={capNote}
          />
          <ListEditor
            label="Social icons"
            items={p.socials}
            onChange={(socials) => patch({ socials })}
            fields={[
              { key: "icon", placeholder: "IG" },
              { key: "href", placeholder: "https://" },
            ]}
            blank={() => ({ icon: "", href: "" })}
            max={cap}
            maxNote={capNote}
          />
        </>
      );
    }

    case "booking": {
      const p = block.props as BookingProps;
      return (
        <>
          <Text label="Heading" value={p.heading} onChange={(heading) => patch({ heading })} />
          <Area label="Sub copy" value={p.sub} onChange={(sub) => patch({ sub })} />
          <Text label="Submit label" value={p.submitLabel} onChange={(submitLabel) => patch({ submitLabel })} />
          <Text
            label="WhatsApp number"
            value={p.whatsapp}
            onChange={(whatsapp) => patch({ whatsapp })}
            placeholder="+238 000 0000"
            hint="Leave empty to hide the WhatsApp button"
          />
          <Switch label="Ask for budget" value={p.askBudget} onChange={(askBudget) => patch({ askBudget })} />
          <Switch label="Ask for event type" value={p.askEventType} onChange={(askEventType) => patch({ askEventType })} />
          <div className="upsell" style={{ borderStyle: "solid", borderColor: "var(--line)", background: "var(--soft)" }}>
            <b>Where do enquiries land?</b>
            <p style={{ marginBottom: 0 }}>
              Every submission appears in your booking inbox with date, city, budget
              and event type attached.
            </p>
            <Link className="btn sm" href="/dashboard/leads">
              Open inbox ↗
            </Link>
          </div>
        </>
      );
    }

    case "merch": {
      const p = block.props as MerchProps;
      return (
        <>
          <Text label="Eyebrow" value={p.eyebrow} onChange={(eyebrow) => patch({ eyebrow })} />
          <Text label="Heading" value={p.heading} onChange={(heading) => patch({ heading })} />
          <ListEditor
            label="Items"
            items={p.items}
            onChange={(items) => patch({ items })}
            fields={[
              { key: "title", placeholder: "Tour tee" },
              { key: "price", placeholder: "€28" },
              { key: "note", placeholder: "Heavy cotton" },
              { key: "href", placeholder: "Checkout link" },
            ]}
            blank={() => ({ image: art(`${seed}-${Date.now()}`), title: "", price: "", note: "", href: "#" })}
            max={cap}
            maxNote={capNote}
          />
        </>
      );
    }

    case "quotes": {
      const p = block.props as QuotesProps;
      return (
        <>
          <Text label="Eyebrow" value={p.eyebrow} onChange={(eyebrow) => patch({ eyebrow })} />
          <Text label="Heading" value={p.heading} onChange={(heading) => patch({ heading })} />
          <ListEditor
            label="Quotes"
            items={p.items}
            onChange={(items) => patch({ items })}
            fields={[
              { key: "text", placeholder: "What they said" },
              { key: "author", placeholder: "Promoter name" },
              { key: "role", placeholder: "Role / publication" },
            ]}
            blank={() => ({ text: "", author: "", role: "", stars: 5 })}
            max={cap}
            maxNote={capNote}
          />
        </>
      );
    }
  }
}

/* ============================================================
   MOTION
   ============================================================ */
export function MotionEditor({
  fx,
  plan,
  onChange,
  presets,
}: {
  fx: Fx;
  plan: PlanId;
  onChange: (patch: Partial<Fx>) => void;
  presets: Record<string, Partial<Fx>>;
}) {
  const advanced = entitlementsFor(plan).advancedMotion;
  const keys = Object.keys(presets);

  return (
    <>
      {keys.length ? (
        <div className="field">
          <label>From your motion kit</label>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {keys.map((k) => (
              <button key={k} className="btn sm" onClick={() => onChange(presets[k])}>
                {k}
              </button>
            ))}
          </div>
          <span className="hint">Saved from the Motion Lab</span>
        </div>
      ) : null}

      <Choice
        label="Entrance"
        value={fx.reveal}
        onChange={(reveal) => onChange({ reveal })}
        options={[
          { value: "rise", label: "Rise" },
          { value: "fade", label: "Fade" },
          { value: "mask", label: "Mask" },
          { value: "scale", label: "Scale" },
          { value: "blur", label: "Blur" },
          { value: "off", label: "None" },
        ]}
      />
      <Range
        label="Entrance travel"
        value={fx.revealDistance}
        min={0}
        max={80}
        step={2}
        onChange={(revealDistance) => onChange({ revealDistance })}
        format={(n) => `${n}px`}
      />
      <Range
        label="Child stagger"
        value={fx.stagger}
        min={0}
        max={220}
        step={10}
        onChange={(stagger) => onChange({ stagger })}
        format={(n) => `${n}ms`}
      />
      <Range
        label="Background parallax"
        value={fx.parallax}
        min={0}
        max={0.6}
        step={0.01}
        onChange={(parallax) => onChange({ parallax })}
      />
      <Range
        label="3D pointer tilt"
        value={fx.tilt}
        min={0}
        max={24}
        step={1}
        locked={!advanced}
        onChange={(tilt) => onChange({ tilt })}
        format={(n) => `${n}°`}
      />
      <Range
        label="Magnetic buttons"
        value={fx.magnetic}
        min={0}
        max={0.8}
        step={0.02}
        locked={!advanced}
        onChange={(magnetic) => onChange({ magnetic })}
      />
      {advanced ? (
        <Switch
          label="Cursor spotlight"
          value={fx.spotlight}
          onChange={(spotlight) => onChange({ spotlight })}
        />
      ) : null}

      {!advanced ? (
        <div className="upsell">
          <b>Tilt, spotlight and magnetic pull are Pro</b>
          <p>
            Reveal and parallax are on every plan. The pointer-driven effects — the
            ones people notice — unlock with Pro.
          </p>
          <Link className="btn sm accent" href="/pricing">
            See Pro ↗
          </Link>
        </div>
      ) : null}
      <p className="ctl-note">
        Motion respects <span className="mono">prefers-reduced-motion</span>: visitors
        who ask for less get a static page automatically.
      </p>
    </>
  );
}

/* ============================================================
   PAGE / THEME
   ============================================================ */
export function PagePanel({
  site,
  plan,
  onSite,
  onTemplate,
}: {
  site: Site;
  plan: PlanId;
  onSite: (patch: Partial<Site>) => void;
  onTemplate: (id: string) => void;
}) {
  const ent = entitlementsFor(plan);
  const th = site.theme;
  const set = (patch: Partial<Site["theme"]>) =>
    onSite({ theme: { ...th, ...patch } });

  return (
    <>
      <Text label="Page name" value={site.title} onChange={(title) => onSite({ title })} />
      <Text
        label="Address"
        value={site.slug}
        onChange={(slug) => onSite({ slug })}
        hint={`yourpage.app/${site.slug || "your-name"}`}
      />

      <div className="divider" />
      <div className="pane-title">
        <span>Accent</span>
      </div>
      <div className="swatches">
        {ACCENTS.map((a) => (
          <button
            key={a.id}
            className="swatch"
            data-on={th.accent === a.id}
            style={{ background: a.css }}
            title={a.label}
            onClick={() => set({ accent: a.id })}
          />
        ))}
      </div>

      <div className="divider" />
      <Choice
        label="Mode"
        value={th.mode}
        onChange={(mode) => set({ mode })}
        options={[
          { value: "dark", label: "Dark" },
          { value: "light", label: "Light" },
        ]}
      />
      <Choice
        label="Type"
        value={th.font}
        onChange={(font) => set({ font })}
        options={FONTS.map((f) => ({ value: f.id, label: f.label }))}
      />
      <Choice
        label="Content width"
        value={th.width}
        onChange={(width) => set({ width })}
        options={[
          { value: "narrow", label: "Narrow" },
          { value: "wide", label: "Wide" },
        ]}
      />
      <Switch label="Film grain" value={th.grain} onChange={(grain) => set({ grain })} />

      <div className="divider" />
      <div className="pane-title">
        <span>Template</span>
        <span style={{ color: "var(--muted)" }}>{ent.templates}</span>
      </div>
      <div className="tpl-grid">
        {TEMPLATES.map((t) => {
          const locked = !planAllows(plan, t.minPlan);
          return (
            <button
              className="tpl-card"
              key={t.id}
              data-on={site.template === t.id}
              disabled={locked}
              onClick={() => onTemplate(t.id)}
              title={locked ? `${t.minPlan} plan` : `Switch to ${t.name}`}
            >
              <div
                className="thumb"
                style={{ backgroundImage: `url("/shots/${t.shot}.webp")` }}
              />
              {locked ? <span className="lock">{t.minPlan.toUpperCase()}</span> : null}
              <div className="meta">
                <b>{t.name}</b>
                <span>{t.vibe}</span>
              </div>
            </button>
          );
        })}
      </div>
      <span className="hint" style={{ display: "block", marginTop: 8 }}>
        Switching template restyles the page and re-tunes motion. Your text and media
        stay.
      </span>

      {!ent.customDomain ? (
        <div className="upsell">
          <b>Custom domain</b>
          <p>
            Point <span className="mono">yourname.com</span> at this page and drop the
            YourPage address entirely. Included with Premium.
          </p>
          <Link className="btn sm accent" href="/pricing">
            Upgrade ↗
          </Link>
        </div>
      ) : (
        <DomainField site={site} />
      )}
    </>
  );
}

export { blockMeta };


/* ============================================================
   Custom domain — a real claim, checked against real DNS.
   ============================================================ */
const DOMAIN_STATE: Record<
  DomainClaim["status"],
  { label: string; tone: string; help: string }
> = {
  unset: {
    label: "Not set",
    tone: "var(--muted)",
    help: "Enter the domain you own, then add the CNAME record below.",
  },
  pending: {
    label: "Waiting for DNS",
    tone: "var(--orange2)",
    help: "No CNAME found yet. DNS changes can take up to a few hours to appear.",
  },
  mismatch: {
    label: "Pointing elsewhere",
    tone: "var(--red)",
    help: "A CNAME exists but does not point at us. Update it and check again.",
  },
  verified: {
    label: "Verified",
    tone: "var(--green)",
    help: "DNS is correct. Your page answers on this domain.",
  },
};

function DomainField({ site }: { site: Site }) {
  const claim = site.domain ?? {
    host: "",
    status: "unset" as const,
    checkedAt: null,
    found: null,
  };
  const [host, setHost] = useState(claim.host);
  const [state, setState] = useState<DomainClaim>(claim);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/domain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId: site.id, host }),
      });
      const j = (await res.json()) as { domain?: DomainClaim; error?: string };
      if (!res.ok || !j.domain) {
        setError(j.error ?? "Could not check that domain.");
        return;
      }
      setState(j.domain);
      setHost(j.domain.host);
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const info = DOMAIN_STATE[state.status];

  return (
    <div className="field" style={{ marginTop: 16 }}>
      <label>Custom domain</label>
      <input
        value={host}
        onChange={(e) => setHost(e.target.value)}
        placeholder="www.yourname.com"
        onKeyDown={(e) => {
          if (e.key === "Enter") check();
        }}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 11,
          marginTop: 2,
        }}
      >
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: info.tone,
            flex: "0 0 auto",
          }}
        />
        <b style={{ color: info.tone, fontWeight: 600 }}>{info.label}</b>
        {state.checkedAt ? (
          <span style={{ color: "var(--muted)" }}>
            checked {new Date(state.checkedAt).toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        ) : null}
      </div>

      <span className="hint">{info.help}</span>

      {host && isApex(host) ? (
        <span className="hint" style={{ color: "var(--orange2)" }}>
          DNS does not allow a CNAME on a bare domain. Use{" "}
          <span className="mono">www.{host}</span>, or an ALIAS/ANAME record if
          your registrar offers one.
        </span>
      ) : null}

      {state.found && state.status === "mismatch" ? (
        <span className="hint" style={{ color: "var(--red)" }}>
          Found: <span className="mono">{state.found}</span>
        </span>
      ) : null}

      <div
        style={{
          border: "1px solid var(--line)",
          borderRadius: 12,
          padding: "10px 12px",
          background: "var(--soft)",
          fontSize: 11,
          lineHeight: 1.7,
          marginTop: 4,
        }}
      >
        <div style={{ color: "var(--muted)", letterSpacing: ".1em" }}>DNS RECORD</div>
        <div
          className="mono"
          style={{
            color: "var(--text)",
            whiteSpace: "nowrap",
            overflowX: "auto",
            paddingBottom: 2,
          }}
        >
          CNAME &nbsp;{host || "www.yourname.com"} &nbsp;→&nbsp; {CNAME_TARGET}
        </div>
      </div>

      {error ? (
        <span className="hint" style={{ color: "var(--red)" }}>
          {error}
        </span>
      ) : null}

      <button className="btn sm block" disabled={busy} onClick={check}>
        {busy ? "Checking DNS…" : state.host ? "Check again" : "Claim & check"}
      </button>
    </div>
  );
}
