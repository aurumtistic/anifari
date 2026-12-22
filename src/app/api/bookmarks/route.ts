import { NextRequest, NextResponse } from "next/server";
import { AnixartError, anixGet, anixPostJson } from "@/lib/anixart";
import { getAuthSession } from "@/lib/auth-cookie";
import { BOOKMARK_TAB_TO_STATUS, type Release } from "@/lib/types";

interface PageableResponse {
  code: number;
  content?: Release[];
  total_count?: number;
}

export async function GET(req: NextRequest) {
  const { token } = await getAuthSession();
  if (!token) {
    return NextResponse.json({ error: "Требуется вход в аккаунт" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const tab = sp.get("tab") || "watching";
  const page = Math.max(0, Number(sp.get("page") || "0") || 0);
  const sort = sp.get("sort") || "1";
  const filterAnnounce = sp.get("filter_announce");
  const q = (sp.get("q") || "").trim();

  try {
    let res: PageableResponse;

    if (q) {
      if (tab === "favorites") {
        res = await anixPostJson<PageableResponse>(
          `search/favorites/${page}`,
          { query: q, searchBy: 0 },
          undefined,
          token
        );
      } else if (tab === "history") {
        res = await anixPostJson<PageableResponse>(
          `search/history/${page}`,
          { query: q, searchBy: 0 },
          undefined,
          token
        );
      } else {
        const statusId = BOOKMARK_TAB_TO_STATUS[tab] ?? 1;
        res = await anixPostJson<PageableResponse>(
          `search/profile/list/${statusId}/${page}`,
          { query: q, searchBy: 0 },
          undefined,
          token
        );
      }
    } else if (tab === "favorites") {
      res = await anixGet<PageableResponse>(
        `favorite/all/${page}`,
        { sort, filter_announce: filterAnnounce || undefined },
        token
      );
    } else if (tab === "history") {
      res = await anixGet<PageableResponse>(`history/${page}`, undefined, token);
    } else {
      const statusId = BOOKMARK_TAB_TO_STATUS[tab] ?? 1;
      res = await anixGet<PageableResponse>(
        `profile/list/all/${statusId}/${page}`,
        { sort, filter_announce: filterAnnounce || undefined },
        token
      );
    }

    const items = res.content || [];
    return NextResponse.json({
      items,
      page,
      totalCount: res.total_count ?? items.length,
      hasMore: items.length >= 20,
    });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка загрузки закладок";
    return NextResponse.json({ error: msg }, { status });
  }
}
