import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client. Bypasses RLS entirely.
 *
 * Only three callers may legitimately need it, and each is a place where
 * there is no user session to act on behalf of:
 *   - the Stripe webhook, granting entitlements to a customer;
 *   - order creation and settlement;
 *   - the seed script.
 *
 * Never import this into a Client Component. The key is not NEXT_PUBLIC and
 * a stray import would fail the build rather than leak — but do not test it.
 */
export function supabaseAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is missing — it is required for billing and seeding."
    );
  }
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
