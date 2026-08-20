"use client";
import { createBrowserClient } from "@supabase/ssr";

/** Browser client — used for magic-link sign in and media uploads. */
export function supabaseBrowser() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
