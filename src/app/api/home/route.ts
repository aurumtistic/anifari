import { NextRequest, NextResponse } from "next/server";
import { AnixartError, anixGet, anixPostJson } from "@/lib/anixart";
import { getAuthSession } from "@/lib/auth-cookie";
import { isDonghua } from "@/lib/content-filter";
import type { DiscoverHubResponse, Release } from "@/lib/types";

interface FilterResponse {
  code: number;
  content: Release[];
  total_count?: number;
  current_page?: number;
}

function parseExcludeLists(raw: string | null): number[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 5);
}

export async function GET(req: NextRequest) {
  try {
    const { token } = await getAuthSession();
    const sp = req.nextUrl.searchParams;
    const page = Math.max(0, Number(sp.get("page") || "0") || 0);
    const sortParam = sp.get("sort");
    const statusParam = sp.get("status_id");
    const hideDonghua = sp.get("hide_donghua") === "1";
    const excludeLists = parseExcludeLists(sp.get("exclude_lists"));

    const filterBody: Record<string, unknown> = {
      sort: sortParam !== null ? Number(sortParam) : 0,
    };
    if (statusParam !== null && statusParam !== "") {
      filterBody.status_id = Number(statusParam);
    }
    if (excludeLists.length > 0) {
      filterBody.profile_list_exclusions = excludeLists;
    }

    const [hubRes, filterRes] = await Promise.all([
      page === 0
        ? anixGet<DiscoverHubResponse>(
            "discover/hub",
            { recommendations_previous_page: -1, collections_previous_page: -1 },
            token
          ).catch(() => null)
        : Promise.resolve(null),
      anixPostJson<FilterResponse>(
        `filter/${page}`,
        filterBody,
        { extended_mode: true },
        token
      ),
    ]);

    const rawUpdates = filterRes.content || [];
    const applyDonghua = (list: Release[]) =>
      hideDonghua ? list.filter((item) => !isDonghua(item)) : list;

    return NextResponse.json({
      interesting: hubRes?.interesting || [],
      watching: applyDonghua(hubRes?.watching || []),
      recommendations: applyDonghua(hubRes?.recommendations || []),
      updates: applyDonghua(rawUpdates),
      page,
      hasMore: rawUpdates.length >= 20,
    });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка загрузки главной";
    return NextResponse.json({ error: msg }, { status });
  }
}
