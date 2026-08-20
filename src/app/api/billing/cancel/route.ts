import { NextResponse } from "next/server";
import { cancelPlan } from "@/lib/store";
import { apiUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const user = await apiUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const updated = await cancelPlan(user.id);
  return NextResponse.json({ user: updated });
}
