import { NextResponse } from "next/server";
import { signOut } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  await signOut();
  return NextResponse.redirect(new URL("/", req.url), { status: 303 });
}
