/* ============================================================
   Rate limiting — a fixed-window counter held in process memory.

   Scope note: this is per server instance. Behind several instances an
   attacker gets N times the allowance, so it is a spam brake rather than
   a security boundary. Point `hit()` at Redis (or Supabase) when the
   platform runs on more than one node — the call sites do not change.
   ============================================================ */

interface Window {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Window>();
let lastSweep = Date.now();

/** drops expired windows so the map cannot grow without bound */
function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, w] of buckets) if (w.resetAt <= now) buckets.delete(key);
}

export interface Limit {
  ok: boolean;
  remaining: number;
  retryAfter: number;
}

export function hit(key: string, max: number, windowMs: number): Limit {
  const now = Date.now();
  sweep(now);

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: max - 1, retryAfter: 0 };
  }

  existing.count += 1;
  const retryAfter = Math.ceil((existing.resetAt - now) / 1000);
  return {
    ok: existing.count <= max,
    remaining: Math.max(0, max - existing.count),
    retryAfter,
  };
}

/**
 * Best-effort client address. Proxy headers are spoofable, so this is only
 * ever used to spread the limit across callers, never to authorise anything.
 */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return (
    req.headers.get("x-real-ip") ??
    req.headers.get("cf-connecting-ip") ??
    "unknown"
  );
}

export function tooMany(limit: Limit, message: string) {
  return Response.json(
    { error: message, retryAfter: limit.retryAfter },
    { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
  );
}
