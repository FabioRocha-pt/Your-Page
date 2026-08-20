import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Grain } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";
import { SandboxPayment } from "@/components/checkout/SandboxPayment";
import { getOrder } from "@/lib/store";
import { isSandbox } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Confirm payment" };

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  if (!isSandbox()) redirect("/pricing");
  const { order: id } = await searchParams;
  if (!id) notFound();
  const order = await getOrder(id);
  if (!order) notFound();
  if (order.status === "paid") redirect(`/checkout/success?order=${order.id}`);

  return (
    <>
      <Grain />
      <Nav />
      <main>
        <SandboxPayment order={order} />
      </main>
    </>
  );
}
