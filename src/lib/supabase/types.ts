/* ============================================================
   Database row shapes.

   Hand-written rather than generated so the field-level comments that
   matter to this app live next to the columns. Keep in step with
   supabase/migrations/.
   ============================================================ */
import type { Block, DomainClaim, PlanId, Theme } from "@/lib/schema";
import type { BillingCycle, Currency } from "@/lib/plans";

export interface ProfileRow {
  id: string;
  email: string;
  name: string;
  plan: PlanId;
  cycle: BillingCycle;
  currency: Currency;
  subscription_status: "none" | "active" | "past_due" | "canceled";
  current_period_end: string | null;
  stripe_customer_id: string | null;
  created_at: string;
}

export interface SiteRow {
  id: string;
  owner_id: string;
  slug: string;
  title: string;
  template: string;
  plan: PlanId;
  theme: Theme;
  blocks: Block[];
  domain: DomainClaim;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadRow {
  id: string;
  site_id: string;
  site_slug: string;
  name: string;
  email: string;
  event_date: string;
  city: string;
  budget: string;
  event_type: string;
  message: string;
  status: "new" | "read" | "won" | "lost";
  created_at: string;
}

export interface OrderRow {
  id: string;
  owner_id: string | null;
  email: string;
  plan_id: PlanId;
  cycle: BillingCycle;
  currency: Currency;
  subtotal_cents: number;
  vat_cents: number;
  total_cents: number;
  status: "pending" | "paid" | "failed" | "refunded";
  provider: "stripe" | "sandbox";
  stripe_session_id: string | null;
  company: string | null;
  vat_id: string | null;
  country: string;
  created_at: string;
  paid_at: string | null;
}

export interface TrendRow {
  day: string;
  views: number;
  clicks: number;
}
