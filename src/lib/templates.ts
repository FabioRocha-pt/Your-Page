/* ============================================================
   Template library + block factories
   ============================================================ */
import {
  type AccentId,
  type Block,
  type BlockType,
  type FontId,
  type PlanId,
  type Site,
  blockMeta,
  defaultFx,
  uid,
} from "./schema";
import { entitlementsFor, planAllows } from "./plans";
import { art, cover, portrait } from "./art";

export interface Template {
  id: string;
  name: string;
  vibe: string;
  /** file in /public/shots used as the gallery preview */
  shot: string;
  accent: AccentId;
  font: FontId;
  mode: "dark" | "light";
  minPlan: PlanId;
  tags: string[];
  /** which blocks the template starts with */
  blocks: BlockType[];
  /** motion character */
  motion: { parallax: number; tilt: number; reveal: Block["fx"]["reveal"]; spotlight: boolean };
}

export const TEMPLATES: Template[] = [
  {
    id: "afterdark",
    name: "Afterdark",
    vibe: "Techno / warehouse",
    shot: "s1",
    accent: "ember",
    font: "grotesk",
    mode: "dark",
    minPlan: "free",
    tags: ["Dark", "Parallax hero", "Events first"],
    blocks: ["hero", "ticker", "events", "music", "about", "links", "booking"],
    motion: { parallax: 0.22, tilt: 0, reveal: "rise", spotlight: false },
  },
  {
    id: "kinetic",
    name: "Kinetic",
    vibe: "Open format / hype",
    shot: "s2",
    accent: "acid",
    font: "display",
    mode: "dark",
    minPlan: "free",
    tags: ["Loud type", "Ticker", "Motion heavy"],
    blocks: ["hero", "ticker", "music", "gallery", "events", "links", "booking"],
    motion: { parallax: 0.34, tilt: 8, reveal: "mask", spotlight: true },
  },
  {
    id: "atelier",
    name: "Atelier",
    vibe: "Editorial / live act",
    shot: "s3",
    accent: "chrome",
    font: "serif",
    mode: "light",
    minPlan: "free",
    tags: ["Light", "Editorial", "Press quotes"],
    blocks: ["hero", "about", "quotes", "music", "events", "links", "booking"],
    motion: { parallax: 0.12, tilt: 0, reveal: "fade", spotlight: false },
  },
  {
    id: "neonpulse",
    name: "Neon Pulse",
    vibe: "House / club resident",
    shot: "s4",
    accent: "ultra",
    font: "grotesk",
    mode: "dark",
    minPlan: "pro",
    tags: ["Spotlight", "3D tilt", "Gallery"],
    blocks: ["hero", "music", "video", "gallery", "events", "quotes", "links", "booking"],
    motion: { parallax: 0.28, tilt: 12, reveal: "scale", spotlight: true },
  },
  {
    id: "residency",
    name: "Residency",
    vibe: "Venue / collective",
    shot: "s5",
    accent: "ice",
    font: "mono",
    mode: "dark",
    minPlan: "pro",
    tags: ["Schedule", "Roster", "Tickets ready"],
    blocks: ["hero", "ticker", "events", "gallery", "about", "merch", "links", "booking"],
    motion: { parallax: 0.18, tilt: 0, reveal: "blur", spotlight: false },
  },
];

export function getTemplate(id: string): Template {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

/* ============================================================
   Block factories — every new block lands fully populated so the
   page never looks broken while the user is still editing.
   ============================================================ */

type Ctx = { name: string; seed: string };

export function makeBlock(type: BlockType, ctx: Ctx = { name: "Your Name", seed: "yp" }): Block {
  const base = { id: uid(type), visible: true, fx: { ...defaultFx } };
  const { name, seed } = ctx;

  switch (type) {
    case "hero":
      return {
        ...base,
        type: "hero",
        props: {
          layout: "bottom",
          role: "DJ · Producer",
          name,
          tagline: "Warehouse sets, late rooms and records that move people.",
          cover: cover(`${seed}-hero`),
          avatar: portrait(seed),
          meta: ["Praia, CV", "Techno", "Available for bookings"],
          primaryLabel: "Book me",
          primaryHref: "#booking",
          secondaryLabel: "Listen",
          secondaryHref: "#music",
          scrollCue: true,
        },
      };
    case "ticker":
      return {
        ...base,
        type: "ticker",
        props: {
          words: ["Live sets", "Residencies", "Festivals", "Studio", "Bookings open"],
          speed: 22,
          tilt: -1.3,
        },
      };
    case "about":
      return {
        ...base,
        type: "about",
        props: {
          eyebrow: "About",
          heading: "The short version.",
          body:
            "Ten years behind the decks, from basement rooms to festival stages. The sound sits between deep house and hard groove — built for rooms that stay until the lights come up.",
          facts: [
            { value: "180+", label: "Shows played" },
            { value: "12", label: "Releases" },
            { value: "4", label: "Residencies" },
          ],
        },
      };
    case "music":
      return {
        ...base,
        type: "music",
        props: {
          eyebrow: "Listen",
          heading: "Latest set.",
          featuredTitle: "Boiler Room — Praia",
          featuredMeta: "Live set · 74 min",
          featuredArt: art(`${seed}-set`),
          embedUrl: "",
          tracks: [
            { title: "Night Shift", meta: "Original mix", length: "6:24" },
            { title: "Salt Air", meta: "with Nvra", length: "5:12" },
            { title: "Third Room", meta: "Edit", length: "7:03" },
          ],
        },
      };
    case "events":
      return {
        ...base,
        type: "events",
        props: {
          eyebrow: "Live",
          heading: "Where to find me.",
          items: [
            { day: "14", month: "Sep", title: "Kriol Sessions", place: "Quintal da Música · Praia", href: "#", soldOut: false },
            { day: "27", month: "Sep", title: "Warehouse 07", place: "Mindelo", href: "#", soldOut: false },
            { day: "11", month: "Oct", title: "Atlântico Festival", place: "Santa Maria · Sal", href: "#", soldOut: true },
          ],
        },
      };
    case "gallery":
      return {
        ...base,
        type: "gallery",
        props: {
          eyebrow: "Gallery",
          heading: "Rooms, crowds, nights.",
          layout: "mosaic",
          images: [1, 2, 3, 4, 5, 6].map((i) => art(`${seed}-g${i}`)),
        },
      };
    case "video":
      return {
        ...base,
        type: "video",
        props: {
          eyebrow: "Watch",
          heading: "Last summer, one take.",
          embedUrl: "",
          poster: cover(`${seed}-video`, 1200, 675),
        },
      };
    case "links":
      return {
        ...base,
        type: "links",
        props: {
          eyebrow: "Everywhere",
          heading: "Follow the sound.",
          items: [
            { icon: "▶", label: "Spotify", href: "#" },
            { icon: "◎", label: "SoundCloud", href: "#" },
            { icon: "◈", label: "Mixcloud", href: "#" },
            { icon: "▤", label: "Press kit (EPK)", href: "#" },
          ],
          socials: [
            { icon: "IG", href: "#" },
            { icon: "TT", href: "#" },
            { icon: "YT", href: "#" },
            { icon: "WA", href: "#" },
          ],
        },
      };
    case "booking":
      return {
        ...base,
        type: "booking",
        props: {
          heading: "Book the night.",
          sub: "Tell me the date, the room and the budget. Serious enquiries get an answer within 24 hours.",
          askBudget: true,
          askEventType: true,
          whatsapp: "",
          submitLabel: "Send enquiry",
        },
      };
    case "merch":
      return {
        ...base,
        type: "merch",
        props: {
          eyebrow: "Shop",
          heading: "Merch & services.",
          items: [
            { image: art(`${seed}-m1`), title: "Tour tee", price: "€28", note: "Heavy cotton, screen printed", href: "#" },
            { image: art(`${seed}-m2`), title: "2h club set", price: "from €450", note: "Within Santiago island", href: "#" },
          ],
        },
      };
    case "quotes":
      return {
        ...base,
        type: "quotes",
        props: {
          eyebrow: "Press",
          heading: "What the rooms say.",
          items: [
            { text: "Read the floor better than anyone on the bill — took a slow room and turned it into the story of the night.", author: "Kriol Sessions", role: "Promoter", stars: 5 },
            { text: "Technically clean, emotionally reckless. Exactly what a closing set should be.", author: "Atlântico Mag", role: "Review", stars: 5 },
          ],
        },
      };
  }
}

/* ---------- site factory ---------- */
/**
 * Chooses which of a template's sections a given plan actually gets.
 * Sections the plan cannot use are dropped, and if the template is longer
 * than the plan allows the tail is trimmed — except the booking section,
 * which is the one that earns money and is always kept.
 */
function blocksForPlan(types: BlockType[], plan: PlanId): BlockType[] {
  const allowed = types.filter((t) => planAllows(plan, blockMeta(t).minPlan));
  const limit = entitlementsFor(plan).blocksPerSite;
  if (!Number.isFinite(limit) || allowed.length <= limit) return allowed;

  const hasBooking = allowed.includes("booking");
  const keep = allowed
    .filter((t) => t !== "booking")
    .slice(0, hasBooking ? limit - 1 : limit);
  return hasBooking ? [...keep, "booking"] : keep;
}

export function makeSite(opts: {
  ownerId: string;
  title: string;
  slug: string;
  templateId: string;
  plan: PlanId;
}): Site {
  const tpl = getTemplate(opts.templateId);
  const now = new Date().toISOString();
  const ctx = { name: opts.title, seed: opts.slug };

  const blocks = blocksForPlan(tpl.blocks, opts.plan).map((type) => {
    const b = makeBlock(type, ctx);
    // give the template its motion character
    b.fx = {
      ...b.fx,
      reveal: tpl.motion.reveal,
      parallax: type === "hero" ? tpl.motion.parallax : 0,
      tilt: type === "music" || type === "gallery" ? tpl.motion.tilt : 0,
      spotlight: tpl.motion.spotlight && (type === "events" || type === "links"),
    };
    return b;
  });

  return {
    id: uid("site"),
    slug: opts.slug,
    ownerId: opts.ownerId,
    title: opts.title,
    template: tpl.id,
    plan: opts.plan,
    theme: { mode: tpl.mode, accent: tpl.accent, font: tpl.font, width: "narrow", grain: true },
    blocks,
    published: false,
    createdAt: now,
    updatedAt: now,
    publishedAt: null,
    domain: { host: "", status: "unset", checkedAt: null, found: null },
  };
}
