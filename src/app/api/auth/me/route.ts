import { NextResponse } from "next/server";
import { anixGet } from "@/lib/anixart";
import { clearAuthSession, getAuthSession } from "@/lib/auth-cookie";
import type { Profile } from "@/lib/types";

interface ProfileResponse {
  code: number;
  profile?: Profile;
}

export async function GET() {
  const { token, uid } = await getAuthSession();
  if (!token || !uid) {
    return NextResponse.json({ authenticated: false, profile: null });
  }

  try {
    const res = await anixGet<ProfileResponse>(`profile/${uid}`, undefined, token);
    if (res.code !== 0 || !res.profile) {
      await clearAuthSession();
      return NextResponse.json({ authenticated: false, profile: null });
    }
    return NextResponse.json({ authenticated: true, profile: res.profile });
  } catch {
    return NextResponse.json({ authenticated: false, profile: null });
  }
}
