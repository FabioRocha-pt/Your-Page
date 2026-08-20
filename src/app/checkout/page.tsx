import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Grain } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { getPlan, isSandbox, type BillingCycle, type Currency } from "@/lib/plans";
import { requireUser } from "@/lib/session";
import type { PlanId } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined));

  const planId = (one("plan") ?? "pro") as PlanId;
  const plan = getPlan(planId);
  if (plan.monthly === 0) redirect("/start");

  // buying requires an identity we can attach the subscription to
  const user = await requireUser(
    `/checkout?plan=${plan.id}&cycle=${one("cycle") ?? "monthly"}&currency=${one("currency") ?? "EUR"}`
  );

  return (
    <>
      <Grain />
      <Nav />
      <main>
        <CheckoutForm
          plan={plan.id}
          cycle={(one("cycle") === "yearly" ? "yearly" : "monthly") as BillingCycle}
          currency={(one("currency") === "CVE" ? "CVE" : "EUR") as Currency}
          sandbox={isSandbox()}
          email={user.email}
          canceled={one("canceled") === "1"}
        />
      </main>
    </>
  );
}
