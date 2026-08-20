# Auth email templates

Supabase's built-in templates are functional and say "Supabase". These match
the product.

## Applying them

Dashboard → **Authentication → Emails**, pick the template, paste the body.

| Template | File | Subject to set |
|---|---|---|
| Magic Link | `magic-link.html` | `Your YourPage sign-in link` |

The magic-link template also covers first sign-up, because the product has no
separate registration step: the first link a person receives creates the
account.

## Why `{{ .TokenHash }}` and not `{{ .ConfirmationURL }}`

`ConfirmationURL` hands the session back in a **URL fragment**
(`#access_token=…`). Fragments are never sent to the server, so a server-side
framework cannot read them without a client-side round trip.
`{{ .TokenHash }}` arrives as an ordinary query parameter that
`/auth/callback` verifies directly.

`/auth/callback` handles all three shapes anyway — PKCE `?code=`,
`?token_hash=`, and the implicit fragment — so switching the template will
not break anyone mid-flight. This one is simply the shortest path.

## Sending limits

The built-in mailer is capped at a handful of messages per hour and is only
meant for development. Sign-in is the critical path here, so configure real
SMTP before anyone else uses the product: **Authentication → Emails → SMTP
Settings**.

With Resend, the SMTP values are:

```
Host      smtp.resend.com
Port      465
Username  resend
Password  <your RESEND_API_KEY>
Sender    the address on a domain you verified in Resend
```

The same Resend account then serves both jobs — Supabase sends the sign-in
emails over SMTP, and the app sends booking notifications over the HTTP API
using `RESEND_API_KEY`.
