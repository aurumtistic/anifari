import { NextRequest, NextResponse } from "next/server";
import { AnixartError, anixGet } from "@/lib/anixart";
import { buildProxyUrl, resolveVideoStreams } from "@/lib/parsers";
import type { Episode } from "@/lib/types";

interface TargetResponse {
  code: number;
  episode?: Episode;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const releaseId = sp.get("releaseId");
  const sourceId = sp.get("sourceId");
  const position = sp.get("position");
  const fallbackUrl = sp.get("url") || "";

  let rawEpisodeUrl = fallbackUrl;

  try {
    if (
      releaseId &&
      sourceId &&
      position !== null &&
      /^\d+$/.test(releaseId) &&
      /^\d+$/.test(sourceId) &&
      /^\d+$/.test(position)
    ) {
      try {
        const target = await anixGet<TargetResponse>(
          `episode/target/${releaseId}/${sourceId}/${position}`
        );
        if (target.episode?.url) {
          rawEpisodeUrl = target.episode.url;
        }
      } catch {
        // Fallback to query url if target fails
      }
    }

    if (!rawEpisodeUrl) {
      return NextResponse.json(
        { error: "Не удалось получить ссылку на серию" },
        { status: 404 }
      );
    }

    const resolved = await resolveVideoStreams(rawEpisodeUrl);
    const qualities: Record<string, string> = {};
    for (const [label, url] of Object.entries(resolved.directQualities)) {
      qualities[label] = buildProxyUrl(url, resolved.referer);
    }

    return NextResponse.json({
      mode: resolved.mode,
      provider: resolved.provider,
      iframeUrl: resolved.iframeUrl,
      referer: resolved.referer,
      qualities,
      directQualities: resolved.directQualities,
      downloadableQualities: Object.keys(resolved.downloadQualities || {}),
    });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка извлечения видеопотока";
    return NextResponse.json(
      {
        error: msg,
        mode: rawEpisodeUrl ? "iframe" : undefined,
        iframeUrl: rawEpisodeUrl || undefined,
      },
      { status }
    );
  }
}
