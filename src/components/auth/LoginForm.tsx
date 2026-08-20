"use client";
/* ============================================================
   Magic-link sign in.

   No password by design: the audience is DJs signing in from a phone at
   2am, and a password is one more thing to lose. Holding the mailbox is
   the proof.
   ============================================================ */
import Link from "next/link";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export function LoginForm({
  next = "/dashboard",
  initialError,
}: {
  next?: string;
  initialError?: string;
}) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(initialError ?? null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setState("sending");
    try {
      const supabase = supabaseBrowser();
      const { error: err } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });
      if (err) {
        setError(err.message);
        setState("idle");
        return;
      }
      setState("sent");
    } catch {
      setError("Could not reach the sign-in service. Try again.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="co-panel" style={{ textAlign: "center" }}>
        <div className="success-mark" style={{ width: 64, height: 64, fontSize: 28 }}>
          ✦
        </div>
        <h2>Check your inbox</h2>
        <p className="sub" style={{ marginBottom: 20 }}>
          We sent a sign-in link to <b style={{ color: "var(--text)" }}>{email}</b>.
          Open it on this device and you are in — no password to remember.
        </p>
        <p className="micro" style={{ lineHeight: 1.7 }}>
          Nothing after a minute? Check spam, then{" "}
          <button
            className="btn sm ghost"
            style={{ padding: "2px 8px" }}
            onClick={() => setState("idle")}
          >
            try another address
          </button>
        </p>
      </div>
    );
  }

  return (
    <div className="co-panel">
      <h2>Sign in</h2>
      <p className="sub">
        One email, no password. New here? This creates your account too.
      </p>

      {error ? (
        <div
          className="sandbox-note"
          style={{
            borderColor: "var(--red)",
            background: "color-mix(in srgb,var(--red) 8%,transparent)",
          }}
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={send}>
        <div className="field">
          <label>Email</label>
          <input
            type="email"
            required
            autoFocus
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@artist.com"
          />
        </div>
        <button
          className="btn accent block"
          disabled={state === "sending" || !email.includes("@")}
        >
          {state === "sending" ? "Sending…" : "Send me a link ↗"}
        </button>
      </form>

      <p className="micro" style={{ marginTop: 16, lineHeight: 1.7 }}>
        By continuing you agree to the YourPage terms. Booking enquiries from
        your page arrive at this address.
      </p>

      <div className="divider" />
      <p className="micro" style={{ textAlign: "center" }}>
        Just looking? <Link href="/p/nvra">See a live page</Link> or{" "}
        <Link href="/examples">open the Motion Lab</Link>.
      </p>
    </div>
  );
}
