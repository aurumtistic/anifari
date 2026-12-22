import { NextRequest, NextResponse } from "next/server";
import { AnixartError, anixPostJson } from "@/lib/anixart";
import { getAuthSession } from "@/lib/auth-cookie";
import { isDonghua } from "@/lib/content-filter";
import type { Release } from "@/lib/types";

interface FilterResponse {
  code: number;
  content: Release[];
  total_count?: number;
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
    const sort = sp.get("sort");
    const statusId = sp.get("status_id");
    const categoryId = sp.get("category_id");
    const startYear = sp.get("start_year");
    const endYear = sp.get("end_year");
    const genresRaw = sp.get("genres");
    const hideDonghua = sp.get("hide_donghua") === "1";
    const excludeLists = parseExcludeLists(sp.get("exclude_lists"));

    const body: Record<string, unknown> = {
      sort: sort !== null && sort !== "" ? Number(sort) : 0,
    };
    if (statusId && /^\d+$/.test(statusId)) body.status_id = Number(statusId);
    if (categoryId && /^\d+$/.test(categoryId)) body.category_id = Number(categoryId);
    if (startYear && /^\d{4}$/.test(startYear)) body.start_year = Number(startYear);
    if (endYear && /^\d{4}$/.test(endYear)) body.end_year = Number(endYear);
    if (genresRaw) {
      const genres = genresRaw
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean);
      if (genres.length > 0) body.genres = genres;
    }
    if (excludeLists.length > 0) {
      body.profile_list_exclusions = excludeLists;
    }

    const res = await anixPostJson<FilterResponse>(
      `filter/${page}`,
      body,
      { extended_mode: true },
      token
    );

    const rawItems = res.content || [];
    const items = hideDonghua ? rawItems.filter((item) => !isDonghua(item)) : rawItems;
    return NextResponse.json({
      items,
      page,
      hasMore: rawItems.length >= 20,
    });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка фильтрации каталога";
    return NextResponse.json({ error: msg }, { status });
  }
}
