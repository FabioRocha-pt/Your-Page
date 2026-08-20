/* ============================================================
   Custom domains — one source of truth for the CNAME target, so the
   record shown in the builder can never drift from the one the
   verifier actually looks for.
   ============================================================ */

/** Where a customer's domain must point. Public so the UI can display it. */
export const CNAME_TARGET =
  process.env.NEXT_PUBLIC_DOMAIN_CNAME_TARGET || "cname.yourpage.app";

/** Hostname shape: labels of a-z0-9-, not starting or ending with a hyphen. */
const HOST = /^(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/;

/**
 * Normalises what a person actually types into a hostname.
 *
 * Note what this deliberately does NOT do: strip `www.`. A CNAME cannot
 * legally sit on an apex domain, so `www.yourname.com` is usually the only
 * host the visitor can point at us. Rewriting it to the apex would hand
 * people a record their registrar will refuse.
 */
export function normalizeHost(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/\.$/, "");
}

/** True for a bare apex like `yourname.com`, where a CNAME is not allowed. */
export function isApex(host: string): boolean {
  return host.split(".").length === 2;
}

export function isHost(value: string): boolean {
  return HOST.test(value);
}
