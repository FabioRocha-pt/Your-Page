/* ============================================================
   Commerce — plans, prices, entitlements
   Single source of truth for the pricing page, the checkout,
   the Stripe mapping and the feature gates inside the builder.
   ============================================================ */
import type { PlanId } from "./schema";

export type BillingCycle = "monthly" | "yearly";
export type Currency = "EUR" | "CVE";

/** Cape Verde escudo is pegged to the euro (1 EUR = 110.265 CVE). */
export const CVE_PER_EUR = 110.265;

export interface Entitlements {
  /** how many pages the account may own */
  sites: number;
  /** blocks allowed on a single page (Infinity = unlimited) */
  blocksPerSite: number;
  /** gallery images / events / tracks per block */
  itemsPerBlock: number;
  templates: "core" | "pro" | "all";
  customDomain: boolean;
  removeBranding: boolean;
  ads: boolean;
  advancedMotion: boolean;
  analytics: "basic" | "full";
  bookingInbox: boolean;
  epk: boolean;
  support: "community" | "email" | "priority";
}

export interface Plan {
  id: PlanId;
  name: string;
  blurb: string;
  /** monthly price in EUR cents */
  monthly: number;
  /** yearly price in EUR cents (2 months free) */
  yearly: number;
  popular?: boolean;
  bullets: { text: string; on: boolean }[];
  entitlements: Entitlements;
  ctaLabel: string;
}

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    blurb: "A page that already looks good, at zero cost.",
    monthly: 0,
    yearly: 0,
    ctaLabel: "Start free",
    bullets: [
      { text: "Professional DJ page", on: true },
      { text: "Core template library", on: true },
      { text: "Music & social links", on: true },
      { text: "Upcoming events", on: true },
      { text: "Basic booking form", on: true },
      { text: "YourPage branding + ads", on: true },
      { text: "Custom domain", on: false },
      { text: "Advanced motion", on: false },
    ],
    entitlements: {
      sites: 1,
      blocksPerSite: 6,
      itemsPerBlock: 3,
      templates: "core",
      customDomain: false,
      removeBranding: false,
      ads: true,
      advancedMotion: false,
      analytics: "basic",
      bookingInbox: true,
      epk: false,
      support: "community",
    },
  },
  {
    id: "pro",
    name: "Pro",
    blurb: "For working DJs who get booked every week.",
    monthly: 2500,
    yearly: 25000,
    popular: true,
    ctaLabel: "Go Pro",
    bullets: [
      { text: "No advertising", on: true },
      { text: "Pro template library", on: true },
      { text: "Unlimited media & events", on: true },
      { text: "Advanced booking + lead inbox", on: true },
      { text: "EPK & press kit export", on: true },
      { text: "Full analytics + integrations", on: true },
      { text: "Advanced motion controls", on: true },
      { text: "Custom domain", on: false },
    ],
    entitlements: {
      sites: 3,
      blocksPerSite: 16,
      itemsPerBlock: 12,
      templates: "pro",
      customDomain: false,
      removeBranding: true,
      ads: false,
      advancedMotion: true,
      analytics: "full",
      bookingInbox: true,
      epk: true,
      support: "email",
    },
  },
  {
    id: "premium",
    name: "Premium",
    blurb: "Full control, your own domain, no YourPage anywhere.",
    monthly: 5000,
    yearly: 50000,
    ctaLabel: "Choose Premium",
    bullets: [
      { text: "Everything in Pro", on: true },
      { text: "Fully customized design", on: true },
      { text: "Custom domain", on: true },
      { text: "No YourPage branding", on: true },
      { text: "Unlimited sections & pages", on: true },
      { text: "Shop / services module", on: true },
      { text: "Advanced integrations & API", on: true },
      { text: "Priority support", on: true },
    ],
    entitlements: {
      sites: 10,
      blocksPerSite: Number.POSITIVE_INFINITY,
      itemsPerBlock: Number.POSITIVE_INFINITY,
      templates: "all",
      customDomain: true,
      removeBranding: true,
      ads: false,
      advancedMotion: true,
      analytics: "full",
      bookingInbox: true,
      epk: true,
      support: "priority",
    },
  },
];

export const PLAN_RANK: Record<PlanId, number> = { free: 0, pro: 1, premium: 2 };

export function getPlan(id: string | null | undefined): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

export function entitlementsFor(id: PlanId): Entitlements {
  return getPlan(id).entitlements;
}

export function planAllows(current: PlanId, required: PlanId): boolean {
  return PLAN_RANK[current] >= PLAN_RANK[required];
}

/** price in EUR cents for a plan + cycle */
export function priceCents(plan: Plan, cycle: BillingCycle): number {
  return cycle === "yearly" ? plan.yearly : plan.monthly;
}

export function formatMoney(cents: number, currency: Currency): string {
  if (currency === "CVE") {
    const cve = Math.round((cents / 100) * CVE_PER_EUR);
    return `${cve.toLocaleString("pt-CV").replace(/,/g, ".")} CVE`;
  }
  return `€${(cents / 100).toLocaleString("de-DE", {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** what the customer saves by paying yearly, in percent */
export function yearlySavingPct(plan: Plan): number {
  if (!plan.monthly) return 0;
  return Math.round((1 - plan.yearly / (plan.monthly * 12)) * 100);
}

/** Stripe price id lookup — configured through env */
export function stripePriceId(plan: PlanId, cycle: BillingCycle): string | undefined {
  const key = `STRIPE_PRICE_${plan.toUpperCase()}_${cycle.toUpperCase()}`;
  return process.env[key] || undefined;
}

/** the platform runs in sandbox mode until Stripe keys are present */
export function isSandbox(): boolean {
  return !process.env.STRIPE_SECRET_KEY;
}

export const VAT_RATE = 0.23;

export interface Quote {
  planId: PlanId;
  cycle: BillingCycle;
  currency: Currency;
  subtotalCents: number;
  vatCents: number;
  totalCents: number;
  perMonthCents: number;
}

export function quote(
  planId: PlanId,
  cycle: BillingCycle,
  currency: Currency,
  withVat: boolean
): Quote {
  const plan = getPlan(planId);
  const subtotal = priceCents(plan, cycle);
  const vat = withVat ? Math.round(subtotal * VAT_RATE) : 0;
  return {
    planId,
    cycle,
    currency,
    subtotalCents: subtotal,
    vatCents: vat,
    totalCents: subtotal + vat,
    perMonthCents: cycle === "yearly" ? Math.round(subtotal / 12) : subtotal,
  };
}

/* ---------- comparison matrix for the pricing page ---------- */
export const COMPARE: {
  group: string;
  rows: { label: string; free: string; pro: string; premium: string }[];
}[] = [
  {
    group: "Page",
    rows: [
      { label: "Pages included", free: "1", pro: "3", premium: "10" },
      { label: "Sections per page", free: "6", pro: "16", premium: "Unlimited" },
      { label: "Items per section", free: "3", pro: "12", premium: "Unlimited" },
      { label: "Template library", free: "Core", pro: "Core + Pro", premium: "Everything" },
      { label: "Custom domain", free: "no", pro: "no", premium: "yes" },
      { label: "YourPage branding", free: "Shown", pro: "Hidden", premium: "Hidden" },
      { label: "Ads on your page", free: "Yes", pro: "no", premium: "no" },
    ],
  },
  {
    group: "Motion",
    rows: [
      { label: "Scroll reveal", free: "yes", pro: "yes", premium: "yes" },
      { label: "Parallax depth", free: "Fixed", pro: "Full control", premium: "Full control" },
      { label: "3D tilt & spotlight", free: "no", pro: "yes", premium: "yes" },
      { label: "Magnetic buttons", free: "no", pro: "yes", premium: "yes" },
      { label: "Custom motion presets", free: "no", pro: "no", premium: "yes" },
    ],
  },
  {
    group: "Business",
    rows: [
      { label: "Booking form", free: "Basic", pro: "Advanced", premium: "Advanced" },
      { label: "Lead inbox", free: "yes", pro: "yes", premium: "yes" },
      { label: "EPK export", free: "no", pro: "yes", premium: "yes" },
      { label: "Shop / services", free: "no", pro: "no", premium: "yes" },
      { label: "Analytics", free: "Basic", pro: "Full", premium: "Full + export" },
      { label: "Support", free: "Community", pro: "Email", premium: "Priority" },
    ],
  },
];

export const FAQ: { q: string; a: string }[] = [
  {
    q: "Can I start for free and upgrade later?",
    a: "Yes. Every account starts on Free with a real, publishable page. When you upgrade, nothing is rebuilt — the same page gains the Pro or Premium capabilities instantly, including the motion controls and the sections that were locked.",
  },
  {
    q: "How does billing work in Cape Verde escudos?",
    a: "Prices are set in euro and displayed in CVE using the fixed peg (1 EUR = 110.265 CVE). Card payments are charged in euro; local transfer and mobile-money settlement in CVE is available on annual plans — ask for it at checkout.",
  },
  {
    q: "What happens to my page if I cancel?",
    a: "Your page stays online on the Free tier. Sections beyond the Free limits are hidden rather than deleted, so re-subscribing brings everything back exactly as it was.",
  },
  {
    q: "Do I need to know anything technical?",
    a: "No. You pick a template, edit text and media, and drag sections into the order you want. Every motion effect is a slider — you never touch code. The page is mobile-first by default.",
  },
  {
    q: "Can I use my own domain?",
    a: "On Premium, yes. You add a CNAME record and the certificate is issued automatically. On Free and Pro your page lives at yourpage.app/your-name.",
  },
  {
    q: "Is this only for DJs?",
    a: "DJs and artists first, because that is where the toolkit is sharpest today. Clubs, venues, reservations and ticketing are built on the same architecture and roll out next — the same account will manage them.",
  },
];
