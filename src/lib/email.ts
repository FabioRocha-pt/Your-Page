/* ============================================================
   Transactional email.

   Provider-agnostic on purpose: everything goes through `send()`, which
   talks to Resend over plain HTTP. No SDK, so swapping to Postmark or SES
   is one function body.

   With no RESEND_API_KEY the sender runs in **log mode** — it prints what
   it would have sent and reports success. Same principle as the sandbox
   checkout: the whole flow stays exercisable without a third party, and
   every surface says plainly that nothing left the building.
   ============================================================ */

export interface Mail {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** so hitting Reply in the artist's mail client reaches the promoter */
  replyTo?: string;
}

export type SendResult =
  | { ok: true; id: string; mode: "sent" | "logged" }
  | { ok: false; error: string };

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

function fromAddress(): string {
  return process.env.EMAIL_FROM || "YourPage <onboarding@resend.dev>";
}

/**
 * Never throws. A failed notification must not fail the thing it is
 * notifying about — a booking enquiry that reached the database is a
 * success even if the email bounces.
 */
export async function send(mail: Mail): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;

  if (!key) {
    console.info(
      `[email:log-mode] to=${mail.to} subject=${JSON.stringify(mail.subject)}\n` +
        mail.text.replace(/^/gm, "  ")
    );
    return { ok: true, id: "logged", mode: "logged" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress(),
        to: [mail.to],
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        ...(mail.replyTo ? { reply_to: [mail.replyTo] } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error(
        "[email] provider rejected the message:",
        res.status,
        body.slice(0, 300)
      );
      return { ok: false, error: `provider returned ${res.status}` };
    }

    const data = (await res.json()) as { id?: string };
    return { ok: true, id: data.id ?? "unknown", mode: "sent" };
  } catch (e) {
    console.error("[email] send failed:", e);
    return { ok: false, error: e instanceof Error ? e.message : "unknown" };
  }
}

/* ============================================================
   templates

   Email clients are not browsers: tables, inline styles, no flexbox, no
   custom properties, no external CSS. Kept deliberately plain so it
   survives Gmail's stripping and still reads on a phone.
   ============================================================ */

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Joins plain-text lines.
 *
 * `null`/`false` drop out (an absent field), while `""` survives as a
 * deliberate blank line — filtering on emptiness alone would collapse the
 * paragraph breaks along with the missing fields. Runs of blanks are then
 * squeezed to one and the ends trimmed, so an enquiry with every optional
 * field left empty does not arrive as a column of whitespace.
 */
function lines(parts: (string | null | false | undefined)[]): string {
  const kept = parts.filter((l): l is string => typeof l === "string");
  const squeezed: string[] = [];
  for (const line of kept) {
    if (line === "" && squeezed[squeezed.length - 1] === "") continue;
    squeezed.push(line);
  }
  while (squeezed[0] === "") squeezed.shift();
  while (squeezed[squeezed.length - 1] === "") squeezed.pop();
  return squeezed.join("\n");
}

function shell(inner: string, preheader: string): string {
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light"></head>
<body style="margin:0;padding:0;background:#08080a;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#08080a;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#111115;border:1px solid rgba(255,255,255,.12);border-radius:20px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Helvetica,Arial,sans-serif;">
${inner}
<tr><td style="padding:20px 28px 28px;border-top:1px solid rgba(255,255,255,.10);">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
    <td style="width:24px;height:24px;background:#ff6a00;border-radius:8px;color:#111;font-weight:900;font-size:13px;text-align:center;line-height:24px;">Y</td>
    <td style="padding-left:9px;color:#a4a4ae;font-size:12px;">Sent by YourPage</td>
  </tr></table>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

const row = (label: string, value: string) =>
  value
    ? `<tr>
  <td style="padding:7px 0;color:#a4a4ae;font-size:13px;width:38%;">${esc(label)}</td>
  <td style="padding:7px 0;color:#f7f7f8;font-size:13px;font-weight:600;">${esc(value)}</td>
</tr>`
    : "";

export interface LeadMailInput {
  artistName: string;
  pageTitle: string;
  pageSlug: string;
  name: string;
  email: string;
  date: string;
  city: string;
  budget: string;
  eventType: string;
  message: string;
  appUrl: string;
}

/** To the artist: a new booking enquiry. */
export function leadNotification(i: LeadMailInput): Mail {
  const subject = `New enquiry — ${i.name}${i.date ? ` · ${i.date}` : ""}`;
  const replySubject = `Re: ${i.eventType || "Booking"}${i.date ? ` — ${i.date}` : ""}`;

  const html = shell(
    `<tr><td style="padding:28px 28px 4px;">
  <div style="color:#ff9d47;font-size:11px;letter-spacing:.16em;text-transform:uppercase;">New booking enquiry</div>
  <div style="color:#f7f7f8;font-size:26px;font-weight:800;letter-spacing:-.03em;padding-top:8px;">${esc(i.name)}</div>
  <div style="color:#a4a4ae;font-size:13px;padding-top:4px;">via ${esc(i.pageTitle)}</div>
</td></tr>
<tr><td style="padding:18px 28px 0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    ${row("Date", i.date)}
    ${row("City / venue", i.city)}
    ${row("Event type", i.eventType)}
    ${row("Budget", i.budget)}
    ${row("Contact", i.email)}
  </table>
</td></tr>
${
  i.message
    ? `<tr><td style="padding:18px 28px 0;">
  <div style="background:#17171d;border:1px solid rgba(255,255,255,.10);border-radius:14px;padding:16px;color:#d6d6dd;font-size:14px;line-height:1.65;white-space:pre-wrap;">${esc(i.message)}</div>
</td></tr>`
    : ""
}
<tr><td style="padding:22px 28px 26px;">
  <a href="mailto:${esc(i.email)}?subject=${encodeURIComponent(replySubject)}"
     style="display:inline-block;background:#ff6a00;color:#0b0b0d;font-weight:800;font-size:14px;text-decoration:none;padding:13px 20px;border-radius:999px;">Reply to ${esc(i.name)}</a>
  <a href="${esc(i.appUrl)}/dashboard/leads"
     style="display:inline-block;color:#a4a4ae;font-size:13px;text-decoration:none;padding:13px 14px;">Open inbox</a>
</td></tr>`,
    `${i.name} wants to book you${i.date ? ` on ${i.date}` : ""}.`
  );

  const text = lines([
    `NEW BOOKING ENQUIRY — ${i.pageTitle}`,
    "",
    `From:    ${i.name} <${i.email}>`,
    i.date && `Date:    ${i.date}`,
    i.city && `Where:   ${i.city}`,
    i.eventType && `Type:    ${i.eventType}`,
    i.budget && `Budget:  ${i.budget}`,
    "",
    i.message || null,
    i.message ? "" : null,
    `Reply straight to this email — it goes to ${i.email}.`,
    `Inbox: ${i.appUrl}/dashboard/leads`,
  ]);

  // replyTo means the artist just presses Reply; `to` is filled by the caller
  return { to: "", subject, html, text, replyTo: i.email };
}

/** To the promoter: confirmation that the enquiry landed. */
export function leadConfirmation(i: LeadMailInput): Mail {
  const subject = `Your enquiry reached ${i.artistName}`;

  // with no date, city, type or budget there is nothing to recap
  const hasDetails = Boolean(i.date || i.city || i.eventType || i.budget);

  const html = shell(
    `<tr><td style="padding:28px;">
  <div style="color:#ff9d47;font-size:11px;letter-spacing:.16em;text-transform:uppercase;">Enquiry received</div>
  <div style="color:#f7f7f8;font-size:24px;font-weight:800;letter-spacing:-.03em;padding-top:8px;">It reached ${esc(i.artistName)}.</div>
  <div style="color:#a4a4ae;font-size:14px;line-height:1.65;padding-top:12px;">
    Nothing else to do — they reply to you directly, usually within a day.${
      hasDetails || i.message ? " Here is what you sent, for your records." : ""
    }
  </div>
</td></tr>
<tr><td style="padding:0 28px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    ${row("Date", i.date)}
    ${row("City / venue", i.city)}
    ${row("Event type", i.eventType)}
    ${row("Budget", i.budget)}
  </table>
</td></tr>
${
  i.message
    ? `<tr><td style="padding:16px 28px 0;">
  <div style="background:#17171d;border:1px solid rgba(255,255,255,.10);border-radius:14px;padding:16px;color:#d6d6dd;font-size:14px;line-height:1.65;white-space:pre-wrap;">${esc(i.message)}</div>
</td></tr>`
    : ""
}
<tr><td style="padding:22px 28px 26px;">
  <a href="${esc(i.appUrl)}/p/${esc(i.pageSlug)}"
     style="display:inline-block;border:1px solid rgba(255,255,255,.18);color:#f7f7f8;font-size:13px;text-decoration:none;padding:12px 18px;border-radius:999px;">View ${esc(i.artistName)}</a>
</td></tr>`,
    `${i.artistName} has your enquiry and will reply directly.`
  );

  const text = lines([
    `Your enquiry reached ${i.artistName}.`,
    "",
    "They reply to you directly, usually within a day.",
    "",
    hasDetails && "What you sent:",
    i.date && `  Date:   ${i.date}`,
    i.city && `  Where:  ${i.city}`,
    i.eventType && `  Type:   ${i.eventType}`,
    i.budget && `  Budget: ${i.budget}`,
    "",
    i.message || null,
    i.message ? "" : null,
    `${i.appUrl}/p/${i.pageSlug}`,
  ]);

  return { to: i.email, subject, html, text };
}
