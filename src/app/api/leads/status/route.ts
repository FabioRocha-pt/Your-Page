import { NextResponse } from "next/server";
import { setLeadStatus } from "@/lib/store";
import { apiUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { id, status } = (await req.json().catch(() => ({}))) as {
    id?: string;
    status?: "new" | "read" | "won" | "lost";
  };
  if (!id || !status) {
    return NextResponse.json({ error: "id and status are required." }, { status: 400 });
  }
  const lead = await setLeadStatus(id, status);
  if (!lead) return NextResponse.json({ error: "Not found." }, { status: 404 });
  return NextResponse.json({ lead });
}
