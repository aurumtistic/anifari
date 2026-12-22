import { NextResponse } from "next/server";
import { clearAuthSession } from "@/lib/auth-cookie";

export async function POST() {
  await clearAuthSession();
  return NextResponse.json({ ok: true });
}
