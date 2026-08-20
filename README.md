# YourPage — platform

A mobile-first page builder for DJs, artists, clubs and nightlife. Next.js 15
App Router, TypeScript, hand-written CSS. The original
`yourpage_landing_v3_standalone.html` is preserved in `legacy/` — its design
system (tokens, tilted ticker, glass card deck, 3D hero panels) is the visual
foundation the whole platform is built on.

```bash
npm install
cp .env.example .env.local     # then fill in the Supabase keys
npm run check:supabase         # schema, RLS, storage, auth, email
npm run seed                   # demo account + published page
npm run dev                    # http://localhost:3000
```

Data lives in Supabase Postgres; sign-in is a magic link. Payments still run
in sandbox until Stripe keys are added, so the whole purchase flow is
exercisable without a payment provider.

---

## What is here

| Surface | Route | What it does |
|---|---|---|
| Landing | `/` | The v3 landing, componentised, plus the builder introduction |
| Motion Lab | `/examples` | **Twelve live, adjustable effect benches** |
| Templates | `/templates` | The five template directions, with their motion character |
| Pricing | `/pricing` | Plans, EUR/CVE, comparison matrix, FAQ |
| Onboarding | `/start` | Three steps: name → direction → account |
| Builder | `/builder/[id]` | Three-pane studio: sections, live preview, inspector |
| Published page | `/p/[slug]` | What the artist's audience actually sees |
| Backoffice | `/dashboard` | Pages, analytics, booking inbox, billing |
| Checkout | `/checkout` | Billing identity → gateway → entitlement grant |

---

## The Motion Lab

`/examples` is the answer to "make the examples interactive". Each of the twelve
effects gets a **bench**: a live stage on the left, real controls on the right,
the actual source underneath, and a footer that sends the setting to the
builder.

Nothing on that page is a video or a screenshot. The benches drive real inline
styles and real listeners:

| # | Effect | What you can move | Plan |
|---|---|---|---|
| 01 | Parallax depth | depth, active layers, direction — scroll inside the panel | Free |
| 02 | 3D pointer tilt | max rotation, specular strength, perspective, Z-lift | Pro |
| 03 | Scroll reveal | five characters, travel distance, stagger, replay | Free |
| 04 | Glass card deck | fan spread, card rotation, arc lift, open/closed | Pro |
| 05 | Tilted ticker | words or artwork, loop duration, band tilt, item gap | Free |
| 06 | Cursor spotlight | light radius, intensity, follow on/off | Pro |
| 07 | Magnetic buttons | pull strength, field radius, field visualisation | Pro |
| 08 | Flowing gradient type | flow duration, gradient width, sample, pause | Free |
| 09 | Sticky stack | sticky offset, card gap, depth scaling | Pro |
| 10 | Audio-reactive bars | **real Web Audio** — press play, then gain / smoothing / mirror | Premium |
| 11 | Cursor trail | trail length, dot size, follow lag | Premium |
| 12 | Grain & bloom | on/off comparison, opacity, noise frequency, bloom | Free |

Bench 10 synthesises a 124 bpm loop in the browser and analyses it with a real
`AnalyserNode`, so the visualiser is driven by an FFT rather than a fake
animation. Before you press play it runs a deterministic synthetic spectrum, so
the bench is never dead.

**Use this** stores the effect's `fx` patch in `localStorage` under
`yourpage-fx-presets`. The builder's Motion tab reads that key and offers the
saved settings as one-click presets — that is the link between the marketing
page and the product.

---

## Architecture

```
src/
  lib/
    schema.ts       page document model — blocks, fx, theme, domains
    plans.ts        plans, prices, entitlements, VAT, comparison matrix, FAQ
    effects.ts      the motion catalog shared by /examples and the builder
    templates.ts    template library + block factories + site factory
    store.ts        persistence — Supabase Postgres
    session.ts      identity — Supabase Auth
    supabase/       server / browser / service-role clients + row types
    stripe.ts       Stripe adapter + sandbox fallback
    email.ts        transactional email + templates, with a log-mode fallback
    art.ts          generated SVG artwork — no external image hosts
    ratelimit.ts    fixed-window counters for the public endpoints
    domains.ts      CNAME target + hostname normalisation
  components/
    fx.tsx                  the motion runtime (hooks used everywhere)
    render/                 the page renderer — one component per block type
    builder/                the studio, inspector and field primitives
    lab/                    the twelve benches and their control primitives
  styles/
    tokens.css base.css landing.css lab.css builder.css render.css
```

### One renderer, two modes

`SiteRenderer` draws both the builder preview and the published page.
`mode="editor"` adds selection outlines and neutralises outbound links; there is
no second code path, so the preview cannot drift from what publishes.

### The `fx` contract

Every block carries an `fx` object:

```ts
{ parallax, tilt, reveal, revealDistance, stagger, spotlight, magnetic }
```

The Motion Lab writes it, the inspector edits it, and `components/fx.tsx`
executes it. One scroll listener and one pointer listener serve the whole
document, everything animates on `transform`/`opacity` only, and every hook
short-circuits under `prefers-reduced-motion`.

### Entitlements

Defined once in `lib/plans.ts` and enforced where they are visible:

- **Adding** — the builder refuses to add a section the plan does not cover, with an upsell.
- **Publishing** — `SiteRenderer` is the single gate: it renders only plan-allowed section types, capped at the plan's section count. It also decides the YourPage badge and the ad slot.
- **Saving** — deliberately permissive. A document may hold more than the plan publishes (after a downgrade, or a template swap). Deleting the overflow would destroy work someone paid for, so it is kept and simply not published. `PUT /api/sites/:id` returns `hiddenByPlan` and the studio warns. Upgrading brings everything back untouched.

Ownership, plan, publish state and stats are server-owned on every save — the client is never trusted with them.

---

## The purchase system

```
/pricing  →  /checkout  →  gateway  →  settlement  →  entitlement grant
```

1. **`/pricing`** — cycle (monthly/yearly, 2 months free) and currency (EUR/CVE, at the fixed 110.265 peg) travel to the checkout as query params.
2. **`/checkout`** — collects billing identity, resolves VAT (23% for EU countries without a VAT ID, reverse-charge with one), and shows a live order summary.
3. **`POST /api/checkout`** — writes an `Order`, signs the buyer in, then:
   - with `STRIPE_SECRET_KEY` → creates a real Stripe Checkout subscription session and returns its URL;
   - without → returns a local sandbox URL.
4. **Settlement** — `POST /api/webhooks/stripe` in production, `POST /api/checkout/confirm` in sandbox. **Both call the same `activatePlan()`**, so entitlements cannot drift between environments. Replays are idempotent.
5. **`/checkout/success`** — shows the receipt and settles defensively if the webhook has not landed yet.
6. **`/dashboard/billing`** — plan, renewal date, lifetime paid, invoice history, plan switching and cancellation.

### Sandbox mode

With no Stripe keys the platform runs its own gateway page at
`/checkout/confirm`, with **Approve** and **Simulate a decline** buttons. The
order record, the entitlement grant and the receipt are all real. Every surface
that would say "Stripe" says "sandbox" instead, so it is never mistaken for a
live payment path.

### Going live

Copy `.env.example` to `.env.local` and fill in:

```
STRIPE_SECRET_KEY=sk_live_…
STRIPE_WEBHOOK_SECRET=whsec_…
STRIPE_PRICE_PRO_MONTHLY=price_…      # optional — inline price data is used if absent
NEXT_PUBLIC_APP_URL=https://yourpage.app
SESSION_SECRET=<a long random string>
```

Point a Stripe webhook at `/api/webhooks/stripe` for
`checkout.session.completed`, `customer.subscription.updated` and
`customer.subscription.deleted`. No other code changes.

---

## Analytics, limits and domains

**Analytics are measured, not decorated.** `views` counts a render of a
published page; `clicks` counts a visitor acting on it — one delegated
listener at the renderer root, reported with `sendBeacon` so it survives the
navigation it describes. The YourPage badge is excluded, since that click is
ours and not the artist's. Both land in `page_stats`, one row per page per
day, through a `security definer` function. Week-over-week movement is
computed from those rows; with no history to compare against the dashboard
says "first week of data" rather than inventing a number.

**Rate limits.** `POST /api/leads` is public by necessity — it is the booking
form on every published page — so it carries two fixed windows: 5 per sender
per 10 minutes, and 30 per target page per hour, so nobody can flood one
artist's inbox even from many addresses. `POST /api/track` is capped at 60 per
minute per visitor. The counters live in process memory (`lib/ratelimit.ts`);
behind several instances an attacker gets N times the allowance, so treat it as
a spam brake and move `hit()` to Redis or Postgres when you scale out.

**Custom domains do a real DNS lookup.** `POST /api/domain` resolves the
CNAME with `node:dns` and reports one of four states — `unset`, `pending`
(no record yet), `mismatch` (a CNAME exists but points elsewhere, and the
builder shows you where), or `verified`. Note that `www.` is deliberately
**not** stripped: a CNAME cannot legally sit on an apex domain, so `www.` is
usually the only host a customer can point at you. The builder warns when
someone enters a bare apex. `CNAME_TARGET` lives in `lib/domains.ts` so the
record shown in the UI can never drift from the one the verifier looks for.

*Not implemented:* actually serving a page on a verified domain. That needs
host-level routing (a wildcard cert and a proxy that maps host → slug), which
belongs to the deployment, not the app.

## Edit history

Every document change in the builder goes through one `commit()`, backed by a
pure reducer in `Studio.tsx`. Undo is <kbd>Ctrl</kbd>+<kbd>Z</kbd>, redo is
<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd>, both also in the toolbar, 60
steps deep. Continuous edits — typing a headline, dragging a slider — coalesce
into a single entry within 600ms, so undo does not walk back one keystroke at a
time. The reducer is pure specifically so React's development double-invoke
cannot push duplicate entries, and shortcuts stand down while the caret is in a
field so the browser's own text undo still works.

Sections reorder by drag **or** keyboard: focus a row and press
<kbd>Alt</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd>. Focus follows the row that moved.

## Email

Two jobs, one Resend account, deliberately kept apart:

| What | How | Configured where |
|---|---|---|
| Sign-in links | Supabase sends them over SMTP | Dashboard → Authentication → Emails |
| Booking notifications | the app calls Resend's HTTP API | `RESEND_API_KEY` |

**Booking notifications.** When an enquiry arrives, two messages go out: the
artist gets the details with `Reply-To` set to the promoter, so pressing
Reply just works; the promoter gets a confirmation so they are not left
wondering whether the form did anything. Both are awaited rather than
fired-and-forgotten, because serverless runtimes kill the process the moment
the response is returned — but a failure is only logged. **An enquiry that
reached the database is a success even if the mail bounces**, otherwise a
provider outage would make promoters submit the same booking three times.

Looking up who to notify goes through the service role: an anonymous visitor
correctly cannot read `profiles`, since knowing a page exists must not reveal
who owns it.

**Log mode.** With no `RESEND_API_KEY` nothing is sent — the message is
printed to the server console and the app reports success. The booking inbox
says so on the page, the same way the checkout says it is in sandbox. Neither
is ever mistaken for the real thing.

**Auth emails.** `supabase/templates/` holds a branded magic-link template
and the SMTP settings to paste in. Do this before real users arrive: the
built-in mailer is capped at a handful of messages an hour, and sign-in is
the critical path.

## Data and identity

**Postgres, five tables.** `profiles`, `sites`, `page_stats`, `leads`,
`orders` — see `supabase/migrations/0001_init.sql`, which carries the
reasoning inline. Page documents keep `blocks`/`theme`/`domain` as `jsonb`:
the page *is* a document, and normalising it would cost a join per section
on every render for nothing.

**Ownership keys off `auth.users.id`, never email.** People change address;
the uuid does not. `profiles.email` exists for display and for matching
Stripe events.

**Two independent gates.** Every table has RLS, and the API routes keep
their own ownership checks on top. Neither is load-bearing alone. Verified:
a second account gets 403 from the app *and* reads zero rows when it queries
Supabase directly with the anon key, bypassing the app entirely.

**Where the service role is used, and why.** Only three places, each one
without a user to act as: creating and settling orders, the Stripe webhook,
and the seed script. Everything else runs as the signed-in user and is
subject to policy.

**Analytics are a daily rollup.** `track_event()` is `security definer`, so
an anonymous visitor can register a view without holding update rights on
someone else's page. `site_trend()` returns the gap-filled 14-day series.

**Sign-in is a magic link.** No password by design — the audience signs in
from a phone at 2am. `/auth/callback` handles all three shapes Supabase can
deliver a session in (`?code=` PKCE, `?token_hash=` server-side, and the
implicit `#access_token=` fragment, which the server cannot read and so is
handed back over POST). Getting only the first one right produces links that
look fine in the inbox and die on arrival.

**Media uploads** land in `media/{user-id}/…`, the only prefix a given
account's storage policy allows it to write.

### Still to do before production

- **Serving verified domains.** `/api/domain` proves the CNAME with a real
  DNS lookup, but actually answering on that host needs a wildcard
  certificate and host→slug routing at the edge. That belongs to the
  deployment.
- **Rate limits are per instance.** `lib/ratelimit.ts` counts in process
  memory. Behind several nodes an attacker gets N times the allowance — move
  `hit()` to Postgres or Redis when you scale out. Call sites do not change.
- **Custom SMTP for auth.** The one step that cannot be done from code:
  paste the Resend SMTP details into Supabase (see `supabase/templates/`).
  Until then sign-in links are rate-limited to a handful an hour.

## Demo data

```bash
npm run seed              # idempotent — leaves existing data alone
npm run seed -- --reset   # wipes what a previous seed created first
```

Creates `demo@yourpage.app` on Pro, a published page at **`/p/nvra`**, a
fortnight of `page_stats`, and two booking enquiries.

To sign in as it you would need that mailbox, so for local work use your own
address at `/login` — the first sign-in creates the account, and you can walk
the free-plan limits and the upgrade path from scratch.
