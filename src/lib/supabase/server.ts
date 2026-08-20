import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

/**
 * Request-scoped client carrying the visitor's session.
 *
 * Everything it does is subject to RLS, which is the point: the policies in
 * the migration are the real ownership boundary, and the checks the API
 * routes perform sit on top of them rather than instead of them.
 */
export async function supabaseServer() {
  const jar = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (list) => {
          try {
            for (const { name, value, options } of list) {
              jar.set(name, value, options);
            }
          } catch {
            // Called from a Server Component, where cookies are read-only.
            // Session refresh still happens in middleware, so this is safe
            // to swallow — see middleware.ts.
          }
        },
      },
    }
  );
}
