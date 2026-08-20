import Link from "next/link";
import { Grain } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";

export default function NotFound() {
  return (
    <>
      <Grain />
      <Nav />
      <main>
        <div className="shell success-wrap">
          <div
            className="success-mark"
            style={{ background: "var(--surface)", color: "var(--muted)", border: "1px solid var(--line)" }}
          >
            ?
          </div>
          <h1>
            Nothing on stage
            <br />
            <span className="gradient">at this address.</span>
          </h1>
          <p>
            The page you were looking for is not here. It may have been renamed, or the
            artist has not published it yet.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <Link className="btn accent" href="/">
              Back to YourPage
            </Link>
            <Link className="btn" href="/templates">
              Browse templates
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
