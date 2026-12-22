import { NextRequest, NextResponse } from "next/server";
import { AnixartError, anixGet } from "@/lib/anixart";
import { getAuthSession } from "@/lib/auth-cookie";
import type { DubType, Episode, EpisodeSource } from "@/lib/types";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ releaseId: string }> }
) {
  const { releaseId } = await context.params;
  if (!/^\d+$/.test(releaseId)) {
    return NextResponse.json({ error: "Некорректный ID релиза" }, { status: 400 });
  }

  const sp = req.nextUrl.searchParams;
  const typeId = sp.get("typeId");
  const sourceId = sp.get("sourceId");
  const sort = sp.get("sort") === "1" ? 1 : 0;

  try {
    const { token } = await getAuthSession();
    if (!typeId && !sourceId) {
      const res = await anixGet<{ code: number; types?: DubType[] }>(
        `episode/${releaseId}`,
        undefined,
        token
      );
      return NextResponse.json({ types: res.types || [] });
    }

    if (typeId && !sourceId) {
      if (!/^\d+$/.test(typeId)) {
        return NextResponse.json({ error: "Некорректный typeId" }, { status: 400 });
      }
      const res = await anixGet<{ code: number; sources?: EpisodeSource[] }>(
        `episode/${releaseId}/${typeId}`,
        undefined,
        token
      );
      return NextResponse.json({ sources: res.sources || [] });
    }

    if (!typeId || !sourceId || !/^\d+$/.test(typeId) || !/^\d+$/.test(sourceId)) {
      return NextResponse.json({ error: "Некорректные параметры серий" }, { status: 400 });
    }

    const res = await anixGet<{ code: number; episodes?: Episode[] }>(
      `episode/${releaseId}/${typeId}/${sourceId}`,
      { sort },
      token
    );
    return NextResponse.json({ episodes: res.episodes || [] });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка загрузки серий";
    return NextResponse.json({ error: msg }, { status });
  }
}
