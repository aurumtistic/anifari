import { NextRequest, NextResponse } from "next/server";
import { AnixartError, anixPostJson } from "@/lib/anixart";
import { getAuthSession } from "@/lib/auth-cookie";
import type { Release } from "@/lib/types";

interface SearchResponse {
  code: number;
  releases?: Release[];
  content?: Release[];
  related?: Release;
}

export async function GET(req: NextRequest) {
  try {
    const { token } = await getAuthSession();
    const sp = req.nextUrl.searchParams;
    const query = (sp.get("q") || "").trim();
    const page = Math.max(0, Number(sp.get("page") || "0") || 0);

    if (!query) {
      return NextResponse.json({ items: [], page, hasMore: false });
    }

    const res = await anixPostJson<SearchResponse>(
      `search/releases/${page}`,
      { query, searchBy: 0 },
      undefined,
      token
    );

    const items = res.releases || res.content || [];
    return NextResponse.json({
      items,
      page,
      hasMore: items.length >= 20,
    });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка поиска";
    return NextResponse.json({ error: msg }, { status });
  }
}
