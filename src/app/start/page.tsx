import type { Metadata } from "next";
import { Grain } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";
import { StartFlow } from "@/components/start/StartFlow";
import { listSites } from "@/lib/store";
import { requireUser } from "@/lib/session";
import { entitlementsFor } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Create your page",
  description: "Three steps from nothing to a published artist page.",
};

export default async function StartPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const { template } = await searchParams;
  const user = await requireUser("/start");
  const sites = await listSites(user.id);
  const ent = entitlementsFor(user.plan);

  return (
    <>
      <Grain />
      <Nav />
      <main>
        <StartFlow
          plan={user.plan}
          email={user.email}
          preselect={template}
          siteCount={sites.length}
          maxSites={ent.sites}
        />
      </main>
    </>
  );
}
