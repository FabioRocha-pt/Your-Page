import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { Studio } from "@/components/builder/Studio";
import { getSite, listSites } from "@/lib/store";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Builder" };

export default async function BuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser(`/builder/${id}`);

  // "new" is a convenience entry point: open the most recent page
  if (id === "new") {
    const sites = await listSites(user.id);
    if (!sites.length) redirect("/start");
    redirect(`/builder/${sites[0].id}`);
  }

  const site = await getSite(id);
  if (!site) notFound();
  if (site.ownerId !== user.id) redirect("/dashboard");

  // the page always carries the owner's current plan
  return <Studio initial={{ ...site, plan: user.plan }} />;
}
