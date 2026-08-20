/* ============================================================
   YourPage — page document model
   A site is a JSON document: theme + ordered blocks.
   Every block carries an `fx` object; that is the bridge between
   the Motion Lab (/examples) and what actually ships on a page.
   ============================================================ */

export type PlanId = "free" | "pro" | "premium";

export type BlockType =
  | "hero"
  | "ticker"
  | "about"
  | "music"
  | "events"
  | "gallery"
  | "video"
  | "links"
  | "booking"
  | "merch"
  | "quotes";

/* ---------- motion ---------- */
export type RevealVariant = "rise" | "fade" | "mask" | "scale" | "blur";

export interface Fx {
  /** background parallax strength, 0 = off, sane range 0–0.6 */
  parallax: number;
  /** pointer-driven 3d tilt on the block's main card */
  tilt: number;
  /** entrance animation */
  reveal: RevealVariant | "off";
  /** entrance travel distance in px */
  revealDistance: number;
  /** stagger between children, ms */
  stagger: number;
  /** cursor spotlight wash */
  spotlight: boolean;
  /** magnetic pull on buttons inside the block */
  magnetic: number;
}

export const defaultFx: Fx = {
  parallax: 0,
  tilt: 0,
  reveal: "rise",
  revealDistance: 26,
  stagger: 70,
  spotlight: false,
  magnetic: 0,
};

/* ---------- blocks ---------- */
export interface BlockBase {
  id: string;
  type: BlockType;
  visible: boolean;
  fx: Fx;
}

export interface HeroProps {
  layout: "bottom" | "portrait";
  role: string;
  name: string;
  tagline: string;
  cover: string;
  avatar: string;
  meta: string[];
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  scrollCue: boolean;
}
export interface TickerProps {
  words: string[];
  speed: number;
  tilt: number;
}
export interface AboutProps {
  eyebrow: string;
  heading: string;
  body: string;
  facts: { value: string; label: string }[];
}
export interface MusicProps {
  eyebrow: string;
  heading: string;
  featuredTitle: string;
  featuredMeta: string;
  featuredArt: string;
  embedUrl: string;
  tracks: { title: string; meta: string; length: string }[];
}
export interface EventsProps {
  eyebrow: string;
  heading: string;
  items: {
    day: string;
    month: string;
    title: string;
    place: string;
    href: string;
    soldOut: boolean;
  }[];
}
export interface GalleryProps {
  eyebrow: string;
  heading: string;
  layout: "mosaic" | "strip";
  images: string[];
}
export interface VideoProps {
  eyebrow: string;
  heading: string;
  embedUrl: string;
  poster: string;
}
export interface LinksProps {
  eyebrow: string;
  heading: string;
  items: { icon: string; label: string; href: string }[];
  socials: { icon: string; href: string }[];
}
export interface BookingProps {
  heading: string;
  sub: string;
  askBudget: boolean;
  askEventType: boolean;
  whatsapp: string;
  submitLabel: string;
}
export interface MerchProps {
  eyebrow: string;
  heading: string;
  items: {
    image: string;
    title: string;
    price: string;
    note: string;
    href: string;
  }[];
}
export interface QuotesProps {
  eyebrow: string;
  heading: string;
  items: { text: string; author: string; role: string; stars: number }[];
}

export type BlockPropsMap = {
  hero: HeroProps;
  ticker: TickerProps;
  about: AboutProps;
  music: MusicProps;
  events: EventsProps;
  gallery: GalleryProps;
  video: VideoProps;
  links: LinksProps;
  booking: BookingProps;
  merch: MerchProps;
  quotes: QuotesProps;
};

export type Block = {
  [K in BlockType]: BlockBase & { type: K; props: BlockPropsMap[K] };
}[BlockType];

/* ---------- theme + site ---------- */
export type AccentId = "ember" | "ultra" | "acid" | "ice" | "rose" | "chrome";
export type FontId = "grotesk" | "display" | "serif" | "mono";

export interface Theme {
  mode: "dark" | "light";
  accent: AccentId;
  font: FontId;
  width: "narrow" | "wide";
  grain: boolean;
}

/** A custom domain the owner has claimed, plus what DNS actually says. */
export interface DomainClaim {
  host: string;
  /** result of the last real CNAME lookup */
  status: "unset" | "pending" | "verified" | "mismatch";
  checkedAt: string | null;
  /** what the lookup found, so the owner can see why it failed */
  found: string | null;
}

export const TREND_DAYS = 14;

/**
 * Analytics no longer live on the page document.
 *
 * They are a daily rollup in Postgres (`page_stats`), read on demand.
 * Keeping counters inside the document meant every view was a read-modify-
 * write of the whole page, and the 14-day window had to be shifted by hand.
 */
export interface Stats {
  views: number;
  clicks: number;
  leads: number;
  /** one entry per day, oldest first, gap-filled by `site_trend()` */
  trend: number[];
}

export const emptyStats = (): Stats => ({
  views: 0,
  clicks: 0,
  leads: 0,
  trend: Array(TREND_DAYS).fill(0),
});

/** local calendar day as YYYY-MM-DD */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export interface Site {
  id: string;
  slug: string;
  /** auth.users.id — ownership never keys off email, which can change */
  ownerId: string;
  title: string;
  template: string;
  plan: PlanId;
  theme: Theme;
  blocks: Block[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  domain: DomainClaim;
}

/* ---------- catalog metadata for the builder palette ---------- */
export interface BlockMeta {
  type: BlockType;
  label: string;
  group: "Identity" | "Content" | "Convert" | "Commerce";
  icon: string;
  hint: string;
  minPlan: PlanId;
  /** may the user add more than one? */
  repeatable: boolean;
}

export const BLOCK_CATALOG: BlockMeta[] = [
  { type: "hero", label: "Hero", group: "Identity", icon: "◆", hint: "Name, cover, CTAs", minPlan: "free", repeatable: false },
  { type: "ticker", label: "Ticker", group: "Identity", icon: "≡", hint: "Scrolling word band", minPlan: "free", repeatable: true },
  { type: "about", label: "About", group: "Content", icon: "⌘", hint: "Bio + numbers", minPlan: "free", repeatable: true },
  { type: "music", label: "Music", group: "Content", icon: "▶", hint: "Sets, tracks, embeds", minPlan: "free", repeatable: true },
  { type: "events", label: "Events", group: "Content", icon: "◇", hint: "Dates and venues", minPlan: "free", repeatable: true },
  { type: "links", label: "Links", group: "Convert", icon: "↗", hint: "Buttons + socials", minPlan: "free", repeatable: true },
  { type: "booking", label: "Booking", group: "Convert", icon: "⌁", hint: "Enquiry form + inbox", minPlan: "free", repeatable: false },
  { type: "gallery", label: "Gallery", group: "Content", icon: "▦", hint: "Photo mosaic or strip", minPlan: "pro", repeatable: true },
  { type: "video", label: "Video", group: "Content", icon: "◻", hint: "YouTube / Vimeo embed", minPlan: "pro", repeatable: true },
  { type: "quotes", label: "Press", group: "Convert", icon: "“", hint: "Quotes and reviews", minPlan: "pro", repeatable: true },
  { type: "merch", label: "Shop", group: "Commerce", icon: "⚬", hint: "Merch or services", minPlan: "premium", repeatable: true },
];

export const ACCENTS: { id: AccentId; label: string; css: string }[] = [
  { id: "ember", label: "Ember", css: "linear-gradient(135deg,#ff6a00,#ff9d47)" },
  { id: "ultra", label: "Ultra", css: "linear-gradient(135deg,#8a5cff,#b79cff)" },
  { id: "acid", label: "Acid", css: "linear-gradient(135deg,#c9f24d,#e2ff90)" },
  { id: "ice", label: "Ice", css: "linear-gradient(135deg,#39d7ff,#95e9ff)" },
  { id: "rose", label: "Rose", css: "linear-gradient(135deg,#ff4d8d,#ff92b6)" },
  { id: "chrome", label: "Chrome", css: "linear-gradient(135deg,#c9ccd6,#eef0f5)" },
];

export const FONTS: { id: FontId; label: string; note: string }[] = [
  { id: "grotesk", label: "Grotesk", note: "Clean, neutral" },
  { id: "display", label: "Display", note: "Heavy, loud" },
  { id: "serif", label: "Serif", note: "Editorial" },
  { id: "mono", label: "Mono", note: "Technical" },
];

/* ---------- helpers ---------- */
export const uid = (p = "b") =>
  `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function blockMeta(type: BlockType): BlockMeta {
  return BLOCK_CATALOG.find((b) => b.type === type) ?? BLOCK_CATALOG[0];
}
