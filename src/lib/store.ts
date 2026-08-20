/* ============================================================
   Persistence — Supabase Postgres.

   Every function keeps the signature it had when this was a JSON file on
   disk, so the call sites did not have to change. What did change:

   * Ownership keys off `auth.users.id`. Emails move between people.
   * Analytics are a daily rollup (`page_stats`) read on demand, not a
     counter array rewritten on every page view.
   * Reads and writes run as the signed-in user and are therefore subject
     to RLS. The ownership checks in the API routes are kept on top of
     that, deliberately: two independent gates, not one.

   The service-role client appears only where there is no user to act as —
   order settlement and the Stripe webhook.
   ============================================================ */
import { emptyStats, TREND_DAYS, type PlanId, type Site, type Stats } from "./schema";
import type { BillingCycle, Currency } from "./plans";
import { makeSite } from "./templates";
import { supabaseServer } from "./supabase/server";
import { supabaseAdmin } from "./supabase/service";
import type {
  LeadRow,
  OrderRow,
  ProfileRow,
  SiteRow,
  TrendRow,
} from "./supabase/types";

/* ============================================================
   app-facing shapes
   ============================================================ */
export interface User {
  id: string;
  email: string;
  name: string;
  plan: PlanId;
  cycle: BillingCycle;
  currency: Currency;
  subscriptionStatus: ProfileRow["subscription_status"];
  currentPeriodEnd: string | null;
  stripeCustomerId: string | null;
  createdAt: string;
}

export interface Order {
  id: string;
  ownerId: string | null;
  email: string;
  planId: PlanId;
  cycle: BillingCycle;
  currency: Currency;
  subtotalCents: number;
  vatCents: number;
  totalCents: number;
  status: OrderRow["status"];
  provider: OrderRow["provider"];
  stripeSessionId: string | null;
  company: string | null;
  vatId: string | null;
  country: string;
  createdAt: string;
  paidAt: string | null;
}

export interface Lead {
  id: string;
  siteId: string;
  siteSlug: string;
  name: string;
  email: string;
  date: string;
  city: string;
  budget: string;
  eventType: string;
  message: string;
  status: LeadRow["status"];
  createdAt: string;
}

/* ============================================================
   row <-> domain mapping
   ============================================================ */
const toUser = (r: ProfileRow): User => ({
  id: r.id,
  email: r.email,
  name: r.name,
  plan: r.plan,
  cycle: r.cycle,
  currency: r.currency,
  subscriptionStatus: r.subscription_status,
  currentPeriodEnd: r.current_period_end,
  stripeCustomerId: r.stripe_customer_id,
  createdAt: r.created_at,
});

const toSite = (r: SiteRow): Site => ({
  id: r.id,
  slug: r.slug,
  ownerId: r.owner_id,
  title: r.title,
  template: r.template,
  plan: r.plan,
  theme: r.theme,
  blocks: r.blocks ?? [],
  domain: r.domain,
  published: r.published,
  publishedAt: r.published_at,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const toLead = (r: LeadRow): Lead => ({
  id: r.id,
  siteId: r.site_id,
  siteSlug: r.site_slug,
  name: r.name,
  email: r.email,
  date: r.event_date,
  city: r.city,
  budget: r.budget,
  eventType: r.event_type,
  message: r.message,
  status: r.status,
  createdAt: r.created_at,
});

const toOrder = (r: OrderRow): Order => ({
  id: r.id,
  ownerId: r.owner_id,
  email: r.email,
  planId: r.plan_id,
  cycle: r.cycle,
  currency: r.currency,
  subtotalCents: r.subtotal_cents,
  vatCents: r.vat_cents,
  totalCents: r.total_cents,
  status: r.status,
  provider: r.provider,
  stripeSessionId: r.stripe_session_id,
  company: r.company,
  vatId: r.vat_id,
  country: r.country,
  createdAt: r.created_at,
  paidAt: r.paid_at,
});

const rid = (p: string) =>
  `${p}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;

/* ============================================================
   users / profiles
   ============================================================ */
export async function getUser(id: string): Promise<User | null> {
  const db = await supabaseServer();
  const { data } = await db.from("profiles").select("*").eq("id", id).maybeSingle();
  return data ? toUser(data as ProfileRow) : null;
}

/**
 * Lookup by email, for the webhook — it has no session to read with.
 *
 * Uses `eq` on a lowercased address rather than `ilike`: in SQL LIKE, `_`
 * and `%` are wildcards, and underscores are perfectly ordinary in email
 * addresses. `first_last@x.com` would otherwise match `firstXlast@x.com`
 * and hand someone else's entitlement to the wrong account.
 */
export async function getUserByEmail(email: string): Promise<User | null> {
  const { data } = await supabaseAdmin()
    .from("profiles")
    .select("*")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  return data ? toUser(data as ProfileRow) : null;
}

export async function updateProfile(
  id: string,
  patch: Partial<Omit<User, "id" | "createdAt">>
): Promise<User | null> {
  const row: Record<string, unknown> = {};
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.plan !== undefined) row.plan = patch.plan;
  if (patch.cycle !== undefined) row.cycle = patch.cycle;
  if (patch.currency !== undefined) row.currency = patch.currency;
  if (patch.subscriptionStatus !== undefined)
    row.subscription_status = patch.subscriptionStatus;
  if (patch.currentPeriodEnd !== undefined)
    row.current_period_end = patch.currentPeriodEnd;
  if (patch.stripeCustomerId !== undefined)
    row.stripe_customer_id = patch.stripeCustomerId;
  if (!Object.keys(row).length) return getUser(id);

  const db = await supabaseServer();
  const { data } = await db
    .from("profiles")
    .update(row)
    .eq("id", id)
    .select("*")
    .maybeSingle();
  return data ? toUser(data as ProfileRow) : null;
}

/**
 * Grants a plan. Runs with the service role because the caller is a webhook
 * or a settlement route, and because a customer must never be able to write
 * their own entitlement.
 */
export async function activatePlan(
  email: string,
  plan: PlanId,
  cycle: BillingCycle,
  periodEnd: string
): Promise<User | null> {
  const admin = supabaseAdmin();
  // exact match, never LIKE — see getUserByEmail
  const { data } = await admin
    .from("profiles")
    .update({
      plan,
      cycle,
      subscription_status: "active",
      current_period_end: periodEnd,
    })
    .eq("email", email.trim().toLowerCase())
    .select("*")
    .maybeSingle();

  if (!data) return null;
  const user = toUser(data as ProfileRow);
  // a plan is an account-level fact; every page the account owns follows it
  await admin.from("sites").update({ plan }).eq("owner_id", user.id);
  return user;
}

export async function cancelPlan(id: string): Promise<User | null> {
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("profiles")
    .update({ plan: "free", subscription_status: "canceled" })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (!data) return null;
  await admin.from("sites").update({ plan: "free" }).eq("owner_id", id);
  return toUser(data as ProfileRow);
}

/* ============================================================
   sites
   ============================================================ */
export async function listSites(ownerId: string): Promise<Site[]> {
  const db = await supabaseServer();
  const { data } = await db
    .from("sites")
    .select("*")
    .eq("owner_id", ownerId)
    .order("updated_at", { ascending: false });
  return ((data ?? []) as SiteRow[]).map(toSite);
}

export async function getSite(id: string): Promise<Site | null> {
  const db = await supabaseServer();
  const { data } = await db.from("sites").select("*").eq("id", id).maybeSingle();
  return data ? toSite(data as SiteRow) : null;
}

export async function getSiteBySlug(slug: string): Promise<Site | null> {
  const db = await supabaseServer();
  const { data } = await db.from("sites").select("*").eq("slug", slug).maybeSingle();
  return data ? toSite(data as SiteRow) : null;
}

export async function slugTaken(slug: string, exceptId?: string): Promise<boolean> {
  // Reads through the service role on purpose: RLS hides other people's
  // drafts, and a slug collision with a draft is still a collision.
  let q = supabaseAdmin().from("sites").select("id").eq("slug", slug);
  if (exceptId) q = q.neq("id", exceptId);
  const { data } = await q.limit(1);
  return Boolean(data?.length);
}

async function freeSlug(base: string): Promise<string> {
  const root = base || "page";
  let slug = root;
  for (let n = 2; await slugTaken(slug); n++) slug = `${root}-${n}`;
  return slug;
}

export async function createSite(opts: {
  ownerId: string;
  title: string;
  slug: string;
  templateId: string;
  plan: PlanId;
}): Promise<Site> {
  const draft = makeSite(opts);
  const slug = await freeSlug(draft.slug);

  const db = await supabaseServer();
  const { data, error } = await db
    .from("sites")
    .insert({
      owner_id: opts.ownerId,
      slug,
      title: draft.title,
      template: draft.template,
      plan: draft.plan,
      theme: draft.theme,
      blocks: draft.blocks,
      domain: draft.domain,
      published: false,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return toSite(data as SiteRow);
}

export async function saveSite(site: Site): Promise<Site | null> {
  const db = await supabaseServer();
  const { data } = await db
    .from("sites")
    .update({
      slug: site.slug,
      title: site.title,
      template: site.template,
      theme: site.theme,
      blocks: site.blocks,
    })
    .eq("id", site.id)
    .select("*")
    .maybeSingle();
  return data ? toSite(data as SiteRow) : null;
}

export async function patchSite(
  id: string,
  patch: Partial<Site>
): Promise<Site | null> {
  const row: Record<string, unknown> = {};
  if (patch.title !== undefined) row.title = patch.title;
  if (patch.slug !== undefined) row.slug = patch.slug;
  if (patch.template !== undefined) row.template = patch.template;
  if (patch.theme !== undefined) row.theme = patch.theme;
  if (patch.blocks !== undefined) row.blocks = patch.blocks;
  if (patch.domain !== undefined) row.domain = patch.domain;
  if (patch.published !== undefined) row.published = patch.published;
  if (patch.publishedAt !== undefined) row.published_at = patch.publishedAt;
  if (!Object.keys(row).length) return getSite(id);

  const db = await supabaseServer();
  const { data } = await db
    .from("sites")
    .update(row)
    .eq("id", id)
    .select("*")
    .maybeSingle();
  return data ? toSite(data as SiteRow) : null;
}

export async function setDomain(
  id: string,
  domain: Site["domain"]
): Promise<Site | null> {
  return patchSite(id, { domain });
}

export async function deleteSite(id: string): Promise<boolean> {
  const db = await supabaseServer();
  const { error } = await db.from("sites").delete().eq("id", id);
  return !error;
}

/* ============================================================
   analytics
   ============================================================ */

/**
 * Counting is done by a security-definer function, so an anonymous visitor
 * can register a view without holding update rights on the page.
 */
export async function trackView(slug: string): Promise<void> {
  const db = await supabaseServer();
  await db.rpc("track_event", { p_slug: slug, p_kind: "view" });
}

export async function trackClick(slug: string): Promise<void> {
  const db = await supabaseServer();
  await db.rpc("track_event", { p_slug: slug, p_kind: "click" });
}

/** Totals plus the gap-filled daily series for one page. */
export async function statsForSite(siteId: string): Promise<Stats> {
  const db = await supabaseServer();
  const [{ data: trend }, { count: leads }] = await Promise.all([
    db.rpc("site_trend", { p_site: siteId, p_days: TREND_DAYS }),
    db
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("site_id", siteId),
  ]);

  const rows = (trend ?? []) as TrendRow[];
  if (!rows.length) return { ...emptyStats(), leads: leads ?? 0 };

  return {
    views: rows.reduce((n, r) => n + r.views, 0),
    clicks: rows.reduce((n, r) => n + r.clicks, 0),
    leads: leads ?? 0,
    trend: rows.map((r) => r.views),
  };
}

/**
 * Stats for every page an account owns, in one round trip rather than one
 * query per page.
 */
export async function statsForOwner(
  ownerId: string
): Promise<{ perSite: Record<string, Stats>; total: Stats }> {
  const db = await supabaseServer();
  const since = new Date();
  since.setDate(since.getDate() - (TREND_DAYS - 1));
  const from = since.toISOString().slice(0, 10);

  const [{ data: sites }, { data: rows }, { data: leadRows }] = await Promise.all([
    db.from("sites").select("id").eq("owner_id", ownerId),
    db.from("page_stats").select("site_id, day, views, clicks").gte("day", from),
    db.from("leads").select("site_id"),
  ]);

  const ids = ((sites ?? []) as { id: string }[]).map((s) => s.id);
  const days = Array.from({ length: TREND_DAYS }, (_, i) => {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    return d.toISOString().slice(0, 10);
  });
  const index = new Map(days.map((d, i) => [d, i]));

  const perSite: Record<string, Stats> = {};
  for (const id of ids) perSite[id] = emptyStats();

  for (const r of (rows ?? []) as {
    site_id: string;
    day: string;
    views: number;
    clicks: number;
  }[]) {
    const s = perSite[r.site_id];
    if (!s) continue;
    s.views += r.views;
    s.clicks += r.clicks;
    const i = index.get(r.day);
    if (i !== undefined) s.trend[i] += r.views;
  }

  for (const r of (leadRows ?? []) as { site_id: string }[]) {
    if (perSite[r.site_id]) perSite[r.site_id].leads += 1;
  }

  const total = emptyStats();
  for (const id of ids) {
    total.views += perSite[id].views;
    total.clicks += perSite[id].clicks;
    total.leads += perSite[id].leads;
    perSite[id].trend.forEach((v, i) => (total.trend[i] += v));
  }

  return { perSite, total };
}

/* ============================================================
   leads
   ============================================================ */
/**
 * Anonymous insert, allowed by policy only against a published page.
 *
 * Deliberately does not read the row back. A visitor submitting the booking
 * form has INSERT rights on `leads` but no SELECT — only the page owner can
 * read enquiries — so a `RETURNING` clause would be refused and the whole
 * statement would look like a failure. The id is generated here instead, so
 * it is known without ever reading it.
 */
export async function createLead(
  input: Omit<Lead, "id" | "status" | "createdAt">
): Promise<string | null> {
  const id = crypto.randomUUID();
  const db = await supabaseServer();
  const { error } = await db.from("leads").insert({
    id,
    site_id: input.siteId,
    site_slug: input.siteSlug,
    name: input.name,
    email: input.email,
    event_date: input.date,
    city: input.city,
    budget: input.budget,
    event_type: input.eventType,
    message: input.message,
  });

  return error ? null : id;
}

/**
 * Who to notify when an enquiry arrives.
 *
 * Runs with the service role because the caller is an anonymous visitor
 * submitting the booking form, and anon deliberately cannot read
 * `profiles` — knowing a page exists must not reveal who owns it.
 */
export async function siteOwnerContact(
  siteId: string
): Promise<{ email: string; name: string; title: string; slug: string } | null> {
  const admin = supabaseAdmin();

  /* Two queries rather than an embedded join: `sites.owner_id` references
     `auth.users`, not `profiles`, so PostgREST cannot infer a relationship
     between the two tables and a `profiles!inner(...)` select silently
     returns nothing. */
  const { data: site } = await admin
    .from("sites")
    .select("title, slug, owner_id")
    .eq("id", siteId)
    .maybeSingle();
  if (!site) return null;

  const row = site as { title: string; slug: string; owner_id: string };
  const { data: profile } = await admin
    .from("profiles")
    .select("email, name")
    .eq("id", row.owner_id)
    .maybeSingle();

  const p = profile as { email: string; name: string } | null;
  if (!p?.email) return null;

  return {
    email: p.email,
    name: p.name || row.title,
    title: row.title,
    slug: row.slug,
  };
}

export async function listLeads(ownerId: string): Promise<Lead[]> {
  // RLS already limits this to the owner's pages; the join keeps it explicit.
  const db = await supabaseServer();
  const { data: sites } = await db.from("sites").select("id").eq("owner_id", ownerId);
  const ids = ((sites ?? []) as { id: string }[]).map((s) => s.id);
  if (!ids.length) return [];

  const { data } = await db
    .from("leads")
    .select("*")
    .in("site_id", ids)
    .order("created_at", { ascending: false });
  return ((data ?? []) as LeadRow[]).map(toLead);
}

export async function setLeadStatus(
  id: string,
  status: Lead["status"]
): Promise<Lead | null> {
  const db = await supabaseServer();
  const { data } = await db
    .from("leads")
    .update({ status })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  return data ? toLead(data as LeadRow) : null;
}

/* ============================================================
   orders
   ============================================================ */
export async function createOrder(
  input: Omit<Order, "id" | "createdAt" | "paidAt" | "status"> & {
    status?: Order["status"];
  }
): Promise<Order> {
  // Service role: an order is a financial record, not user-owned data.
  const { data, error } = await supabaseAdmin()
    .from("orders")
    .insert({
      id: rid("ord"),
      owner_id: input.ownerId,
      email: input.email,
      plan_id: input.planId,
      cycle: input.cycle,
      currency: input.currency,
      subtotal_cents: input.subtotalCents,
      vat_cents: input.vatCents,
      total_cents: input.totalCents,
      status: input.status ?? "pending",
      provider: input.provider,
      stripe_session_id: input.stripeSessionId,
      company: input.company,
      vat_id: input.vatId,
      country: input.country,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return toOrder(data as OrderRow);
}

export async function getOrder(id: string): Promise<Order | null> {
  const { data } = await supabaseAdmin()
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return data ? toOrder(data as OrderRow) : null;
}

export async function markOrderPaid(id: string): Promise<Order | null> {
  const { data } = await supabaseAdmin()
    .from("orders")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  return data ? toOrder(data as OrderRow) : null;
}

export async function findOrderByStripeSession(
  sessionId: string
): Promise<Order | null> {
  const { data } = await supabaseAdmin()
    .from("orders")
    .select("*")
    .eq("stripe_session_id", sessionId)
    .maybeSingle();
  return data ? toOrder(data as OrderRow) : null;
}

export async function listOrders(ownerId: string): Promise<Order[]> {
  const db = await supabaseServer();
  const { data } = await db
    .from("orders")
    .select("*")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });
  return ((data ?? []) as OrderRow[]).map(toOrder);
}
