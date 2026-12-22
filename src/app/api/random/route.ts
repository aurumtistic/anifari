import { NextRequest, NextResponse } from "next/server";
import { AnixartError, anixGet } from "@/lib/anixart";
import { getAuthSession } from "@/lib/auth-cookie";
import { BOOKMARK_TAB_TO_STATUS, type Release } from "@/lib/types";

interface ReleaseResponse {
  code: number;
  release?: Release;
}

export async function GET(req: NextRequest) {
  try {
    const { token, uid } = await getAuthSession();
    const tab = req.nextUrl.searchParams.get("tab") || "";

    let path = "release/random";
    if (tab === "favorites" && token) {
      path = "release/random/favorite";
    } else if (tab in BOOKMARK_TAB_TO_STATUS && token && uid) {
      const statusId = BOOKMARK_TAB_TO_STATUS[tab];
      path = `release/random/profile/list/${uid}/${statusId}`;
    }

    const res = await anixGet<ReleaseResponse>(
      path,
      { extended_mode: true },
      token
    );
    if (!res.release) {
      return NextResponse.json(
        { error: "Не удалось получить случайный релиз" },
        { status: 404 }
      );
    }
    return NextResponse.json({ release: res.release });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка запроса";
    return NextResponse.json({ error: msg }, { status });
  }
}
