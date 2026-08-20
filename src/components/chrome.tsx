"use client";
/* ============================================================
   Marketing chrome — nav, theme toggle, footer, grain layer
   ============================================================ */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function ThemeToggle({ className = "iconbtn" }: { className?: string }) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const t = (document.documentElement.dataset.theme as "dark" | "light") || "dark";
    setTheme(t);
  }, []);

  const flip = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("yourpage-theme", next);
    } catch {
      /* private mode */
    }
    setTheme(next);
  };

  return (
    <button
      className={className}
      onClick={flip}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      title="Toggle dark / light"
    >
      {theme === "dark" ? "☀" : "☾"}
    </button>
  );
}

const LINKS = [
  { href: "/templates", label: "Templates" },
  { href: "/examples", label: "Motion Lab" },
  { href: "/pricing", label: "Pricing" },
];

export function SiteNav({ signedIn = false }: { signedIn?: boolean }) {
  const path = usePathname();
  return (
    <nav className="top">
      <Link className="brand" href="/">
        <span className="mark">Y</span>
        <span>YourPage</span>
      </Link>
      <div className="navlinks">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} data-active={path === l.href}>
            {l.label}
          </Link>
        ))}
      </div>
      <div className="actions">
        {signedIn ? (
          <>
            <Link className="btn demo" href="/dashboard">
              Backoffice
            </Link>
            <ThemeToggle />
            <form action="/api/auth/signout" method="post">
              <button className="btn keep" type="submit">
                Sign out
              </button>
            </form>
          </>
        ) : (
          <>
            <Link className="btn demo" href="/login">
              Sign in
            </Link>
            <ThemeToggle />
            <Link className="btn primary keep" href="/start">
              Start free ↗
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="site">
      <div className="shell">
        <div className="footer-cols">
          <div>
            <div className="brand" style={{ marginBottom: 14 }}>
              <span className="mark">Y</span>
              <span>YourPage</span>
            </div>
            <p style={{ margin: 0, maxWidth: 280, lineHeight: 1.7 }}>
              A page builder for the culture. Built mobile first, in Cape Verde,
              for the people who fill rooms.
            </p>
          </div>
          <div>
            <h5>Product</h5>
            <Link href="/templates">Templates</Link>
            <Link href="/examples">Motion Lab</Link>
            <Link href="/pricing">Pricing</Link>
            <Link href="/start">Create a page</Link>
          </div>
          <div>
            <h5>Platform</h5>
            <Link href="/dashboard">Backoffice</Link>
            <Link href="/dashboard/leads">Booking inbox</Link>
            <Link href="/dashboard/billing">Billing</Link>
            <Link href="/p/nvra">Live example</Link>
          </div>
          <div>
            <h5>Roadmap</h5>
            <span>DJ pages — live</span>
            <span>Clubs &amp; venues — next</span>
            <span>Tickets &amp; tables — 2027</span>
          </div>
        </div>
        <div className="footer-row">
          <div>© {new Date().getFullYear()} YourPage · Built mobile first.</div>
          <div style={{ display: "flex", gap: 18 }}>
            <Link href="/pricing">Terms</Link>
            <Link href="/pricing">Privacy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function Grain() {
  return <div className="noise" aria-hidden />;
}
