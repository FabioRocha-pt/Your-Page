import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SiteRenderer } from "@/components/render/SiteRenderer";
import { getSiteBySlug, trackView } from "@/lib/store";
import type { HeroProps } from "@/lib/schema";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await getSiteBySlug(slug);
  if (!site) return { title: "Page not found" };
  const hero = site.blocks.find((b) => b.type === "hero");
  const p = hero?.props as HeroProps | undefined;
  return {
    title: `${site.title}${p?.role ? ` — ${p.role}` : ""}`,
    description: p?.tagline ?? `${site.title} on YourPage.`,
    openGraph: {
      title: site.title,
      description: p?.tagline ?? "",
      type: "profile",
    },
  };
}

export default async function PublishedPage({ params }: Props) {
  const { slug } = await params;
  const site = await getSiteBySlug(slug);
  if (!site) notFound();
  await trackView(slug);

  return (
    <>
      {!site.published ? (
        <div
          style={{
            position: "fixed",
            zIndex: 200,
            top: 0,
            left: 0,
            right: 0,
            padding: "9px 16px",
            textAlign: "center",
            fontSize: 12,
            background: "var(--orange)",
            color: "#0b0b0d",
            fontWeight: 700,
          }}
        >
          Draft preview — this page is not published yet
        </div>
      ) : null}
      <SiteRenderer site={site} mode="live" />
    </>
  );
}
