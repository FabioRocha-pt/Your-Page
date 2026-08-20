/* ============================================================
   Session — Supabase Auth.

   What changed from the signed-cookie version: identity is now proven.
   Before, typing an email was enough to become that account; now a person
   has to hold the mailbox. That was the single biggest blocker to running
   this for real.

   `requireUser()` no longer invents a demo account. Surfaces that need an
   owner redirect to /login; marketing pages use `currentUser()` and cope
   with null.
   ============================================================ */
import { redirect } from "next/navigation";
import { supabaseServer } from "./supabase/server";
import { getUser, type User } from "./store";

/** The authenticated user id, or null. */
export async function currentUserId(): Promise<string | null> {
  const db = await supabaseServer();
  // getUser() revalidates the JWT with Supabase; getSession() would trust
  // whatever is in the cookie, which is not good enough for authorisation.
  const {
    data: { user },
  } = await db.auth.getUser();
  return user?.id ?? null;
}

/** The signed-in user's profile, or null. */
export async function currentUser(): Promise<User | null> {
  const id = await currentUserId();
  if (!id) return null;
  return getUser(id);
}

/**
 * For surfaces that cannot exist without an owner — the builder, the
 * backoffice, billing. Sends the visitor to sign in and brings them back.
 */
export async function requireUser(next?: string): Promise<User> {
  const user = await currentUser();
  if (user) return user;
  redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
}

/**
 * For API routes, which must answer 401 rather than redirect.
 * Returns null instead of throwing so the caller shapes its own response.
 */
export async function apiUser(): Promise<User | null> {
  return currentUser();
}

export async function signOut(): Promise<void> {
  const db = await supabaseServer();
  await db.auth.signOut();
}
