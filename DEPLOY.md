# Deploying YourPage to `yourpage.duckdns.org` on Plesk (Linux)

Target shape — Plesk's **Node.js extension**, which is Phusion Passenger
behind the domain's nginx:

```
visitor ──https──> nginx (Plesk, Let's Encrypt cert)
                     │
                     ├─ /shots/*.webp        served from disk (document root)
                     └─ everything else ──> Passenger ──> server.js ──> Next.js
```

`server.js` in the repo root is the startup file. There is no systemd unit and
no PM2 — Passenger owns the process lifecycle, and the panel's **Restart App**
button is how you bounce it.

Two properties of this stack cause most of the failures listed at the bottom,
so they are worth stating once, up front:

1. **`NEXT_PUBLIC_*` variables are inlined into the client bundle at *build*
   time.** Setting them in Plesk's environment-variables UI afterwards does
   nothing for the browser — they must be on disk in `.env.production`
   *before* `npm run build`, and changing one means **rebuilding**, not
   restarting.
2. **`npm install` must include devDependencies.** `next build` needs
   `typescript` and `@types/*`, which live in `devDependencies`. If `NODE_ENV`
   is already `production` when you install, npm silently skips them and the
   build dies on a missing TypeScript compiler.

---

## 0 · Point the hostname at the server

In your DuckDNS account, set `yourpage` to the Plesk server's public IPv4
address. Confirm it before touching the panel — Let's Encrypt in step 8 fails
on a stale record, and its rate limits make retrying tedious:

```bash
dig +short yourpage.duckdns.org       # must print your server's IP
```

Note that `duckdns.org` is on the Public Suffix List, so
`yourpage.duckdns.org` counts as its own registrable domain: it gets its own
certificate rate-limit budget, and its cookies cannot leak to another DuckDNS
user. Good for us on both counts.

## 1 · Add it as a domain in Plesk

**Websites & Domains → Add Domain → No hosting / blank site**, domain name
`yourpage.duckdns.org`. Add it as a **Domain**, not a Subdomain — you do not
control the `duckdns.org` zone, so Plesk must not try to manage DNS for it.
If the panel offers to create a DNS zone, decline it; DuckDNS is authoritative.

The document root Plesk creates is:

```
/var/www/vhosts/yourpage.duckdns.org/httpdocs
```

Everything below refers to that as **the application root**.

## 2 · Pick the Node version

**Websites & Domains → your domain → Node.js**. Choose **Node 22 LTS** if it
is offered, otherwise 20. Next 15.5.4 needs 18.18 or newer; 22 is the safest
version the extension reliably ships. (Local development is on Node 24, which
also works — nothing in the project depends on a version-specific API.)

Leave **Application Mode** on `development` for now. You flip it to
`production` in step 7, *after* installing, precisely because of the
devDependencies trap.

## 3 · Get the code onto the server

The project is not a git repository yet, so there are two honest options.

**Option A — upload (fastest for the first deploy).** Archive the working tree
*excluding* the build and dependency directories, then unpack it into the
application root:

```bash
# from C:\Users\fapir\Documents\Projects\Your Page
tar --exclude=node_modules --exclude=.next --exclude=.git \
    --exclude='*.tsbuildinfo' --exclude=.env.local \
    -czf yourpage.tar.gz .
```

Upload `yourpage.tar.gz` via **Files**, then extract it there. Never upload
`node_modules` — anything compiled on Windows will not load on Linux — and
never upload `.env.local`, which points at `http://localhost:3000`.

**Option B — Plesk Git (better for every deploy after the first).** Run
`git init` locally, push to a remote, then **Websites & Domains → Git** and
point it at the repo with the deployment path set to the application root.
Redeploys become one button. The existing `.gitignore` already excludes
`node_modules`, `.next` and every `.env.*` except the template.

## 4 · Write the production environment file

Copy the template into place as `.env.production` in the application root and
fill in the three Supabase values from your local `.env.local`:

```bash
cd /var/www/vhosts/yourpage.duckdns.org/httpdocs
cp deploy/env.production.template .env.production
chmod 600 .env.production          # it holds the service-role key
nano .env.production
```

Leave `STRIPE_*` and `RESEND_API_KEY` empty for the first deploy. The platform
then runs its own sandbox gateway and prints booking emails to the log, and
every surface says so — which is what you want while you are still verifying
the host. Only nine variables are read by the code; the template lists all of
them and nothing else.

> `SESSION_SECRET` is **not** used anywhere in the codebase — it is a leftover
> from a custom session layer that Supabase Auth replaced. The "Going live"
> section of `README.md` still asks for it; that line is stale.

## 5 · Install dependencies — with devDependencies

Over SSH, which is the reliable path:

```bash
cd /var/www/vhosts/yourpage.duckdns.org/httpdocs
NODE_ENV=development npm install --include=dev
```

The explicit `NODE_ENV=development` is the whole point: it stops npm from
pruning the TypeScript compiler that the next step needs.

If you would rather stay in the panel, press **NPM install** while Application
Mode is still `development` (step 2), then confirm `node_modules/typescript`
exists.

## 6 · Build

```bash
npm run typecheck      # optional but cheap — catches a bad env before the build
npm run build
```

This is also the moment `NEXT_PUBLIC_APP_URL` gets baked in, so
`.env.production` must already be correct. Expect the routes listed in
`README.md` to appear in the build output; `/p/[slug]` and `/builder/[id]`
will be marked dynamic, which is right — they read from Postgres per request.

Then verify the app can reach Supabase from *this* machine, before Passenger
is in the picture:

```bash
npm run check:supabase       # schema, RLS, storage, auth, email
```

## 7 · Configure the Node.js app

Back in **Websites & Domains → Node.js**, set:

| Field | Value |
|---|---|
| Node.js version | 22 LTS |
| Application Mode | **production** |
| Document Root | `/httpdocs/public` |
| Application Root | `/httpdocs` |
| Application Startup File | `server.js` |

The two roots differing is deliberate. With the document root pointed at
`public/`, nginx serves the eight `shots/*.webp` files straight off disk and
hands everything it cannot find — `/`, `/_next/static/*`, every API route — to
Passenger. Point the document root at `/httpdocs` instead and nginx starts
answering requests that Next.js needs to own.

You can leave Plesk's **Custom environment variables** empty: `.env.production`
already covers build and runtime, and keeping one source of truth avoids the
case where the panel and the file disagree and you cannot tell which won.

Press **Restart App**. From then on, either that button or:

```bash
mkdir -p tmp && touch tmp/restart.txt
```

## 8 · TLS, and force it

**Websites & Domains → SSL/TLS Certificates → Install a free basic
certificate** (Let's Encrypt). Include `yourpage.duckdns.org`; do **not** ask
for a wildcard — that needs a DNS-01 challenge, which Plesk cannot perform
against the DuckDNS zone. Port 80 must be reachable for HTTP-01 to complete.

Then, under **Hosting & DNS → Hosting Settings**, enable **Permanent SEO-safe
301 redirect from HTTP to HTTPS**. This matters beyond tidiness: Supabase auth
cookies are issued `Secure`, so a session established over plain HTTP will not
persist.

## 9 · Allowlist the new origin in Supabase — do not skip this

This is the step that most often makes a deployment look broken. Sign-in is a
magic link, and Supabase refuses to redirect to an origin it does not know.
`LoginForm.tsx` builds the callback as
`${window.location.origin}/auth/callback?next=…`, so the allowlist entry needs
the trailing wildcard to survive that query parameter.

**Supabase Dashboard → Authentication → URL Configuration:**

| Setting | Value |
|---|---|
| Site URL | `https://yourpage.duckdns.org` |
| Redirect URLs | `https://yourpage.duckdns.org/auth/callback*` |

Keep `http://localhost:3000/auth/callback*` in the list too, so local
development keeps working.

While you are in that dashboard, paste the SMTP settings from
`supabase/templates/` into **Authentication → Emails**. Until you do,
Supabase's built-in mailer caps sign-in links at a handful per hour — and
sign-in is the critical path, so it is the first thing real users will hit.

## 10 · Verify

Walk the path a real person takes, not just the homepage:

```bash
curl -sI  https://yourpage.duckdns.org/                   # 200
curl -sI  https://yourpage.duckdns.org/shots/main.webp    # 200 — nginx served this
curl -s   https://yourpage.duckdns.org/p/nvra | head -c 300   # the seeded page
```

Then in a browser:

1. `/examples` — press play on bench 10. Web Audio requires a secure context,
   so this passing is a real check that HTTPS is properly terminated.
2. `/login` with your own address → the link must land back on
   `yourpage.duckdns.org`, not localhost. If it lands on localhost, step 9 was
   missed or the build predates the corrected `.env.production`.
3. `/start` → build a page → **Publish** → open `/p/<slug>` in a private window.
4. The booking form on that published page → check the app log for the printed
   email (log mode) and `/dashboard/leads` for the row.
5. `/pricing` → `/checkout` → **Approve** in the sandbox gateway → confirm
   `/dashboard/billing` shows the plan.

## Redeploying

```bash
cd /var/www/vhosts/yourpage.duckdns.org/httpdocs
git pull                                    # or re-upload
NODE_ENV=development npm install --include=dev
npm run build
touch tmp/restart.txt
```

`npm run build` is not optional on a redeploy. Passenger restarts the Node
process but does not rebuild `.next`, so skipping it serves the previous
version and produces the memorable symptom of a fix that "will not deploy".

## Troubleshooting

| Symptom | Cause |
|---|---|
| 502, blank page | Startup failure. Read the app log — Passenger writes `server.js` stderr there. Usually a missing `.next` (step 6 skipped) or the wrong Node version. |
| `Cannot find module 'typescript'` during build | devDependencies were pruned. Redo step 5 with `NODE_ENV=development`. |
| Magic link redirects to `localhost:3000` | Either the Supabase redirect allowlist (step 9), or a build made before `.env.production` was correct. Fix, then **rebuild** — the URL is baked in. |
| Signed out on every navigation | HTTPS not forced (step 8). `Secure` cookies are dropped over plain HTTP. |
| CSS and JS 404 under `/_next/static/` | Document Root is `/httpdocs` instead of `/httpdocs/public`, so nginx is answering paths Next.js owns. |
| Booking emails never arrive | Expected — `RESEND_API_KEY` is empty, so it is log mode. The inbox page says so. |
| Sign-in emails stop after a few | Supabase's built-in mailer rate limit. Configure custom SMTP (step 9). |

## Known limits on this host

- **Custom customer domains will not serve.** `/api/domain` does a real DNS
  lookup and will honestly report `verified`, but answering on that hostname
  needs a wildcard certificate and host→slug routing at the edge. Neither is
  available for a DuckDNS host over HTTP-01, so the feature stays a verifier
  until the app moves to a domain you control.
- **Rate limits are per process.** `lib/ratelimit.ts` counts in process
  memory. Passenger may run more than one instance, and each keeps its own
  counters — so the booking-form brake is looser than the numbers suggest.
  Move `hit()` to Postgres when that matters; the call sites do not change.
