import { NextRequest, NextResponse } from "next/server";
import { AnixartError, anixGet } from "@/lib/anixart";
import { resolveVideoStreams } from "@/lib/parsers";
import { validateSafeExternalUrl } from "@/lib/ssrf";
import type { Episode } from "@/lib/types";

interface TargetResponse {
  code: number;
  episode?: Episode;
}

const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const QUALITY_ORDER = ["1080p", "720p", "480p", "360p", "Default"];
const MAX_REDIRECTS = 5;

function sanitizeFileSegment(raw: string): string {
  return raw
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 90);
}

function encodeRfc5987(str: string): string {
  return encodeURIComponent(str)
    .replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/\*/g, "%2A");
}

function pickDownloadUrl(
  downloadQualities: Record<string, string>,
  requested?: string | null
): { quality: string; url: string } | null {
  if (requested && downloadQualities[requested]) {
    return { quality: requested, url: downloadQualities[requested] };
  }
  for (const q of QUALITY_ORDER) {
    if (downloadQualities[q]) {
      return { quality: q, url: downloadQualities[q] };
    }
  }
  const entries = Object.entries(downloadQualities);
  if (entries.length > 0) {
    return { quality: entries[0][0], url: entries[0][1] };
  }
  return null;
}

async function fetchWithSafeRedirects(
  initialUrl: string,
  method: "GET" | "HEAD",
  headers: Record<string, string>
): Promise<Response> {
  let currentUrl = initialUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const safeUrl = await validateSafeExternalUrl(currentUrl);
    const res = await fetch(safeUrl.toString(), {
      method,
      headers,
      redirect: "manual",
      cache: "no-store",
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) {
        return res;
      }
      currentUrl = new URL(loc, safeUrl).toString();
      continue;
    }
    return res;
  }
  throw new Error("Слишком много перенаправлений");
}

async function handleDownload(
  req: NextRequest,
  method: "GET" | "HEAD"
): Promise<NextResponse> {
  const sp = req.nextUrl.searchParams;
  const releaseId = sp.get("releaseId");
  const sourceId = sp.get("sourceId");
  const position = sp.get("position");
  const requestedQuality = sp.get("quality");
  const titleParam = sp.get("title") || "";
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
        const downloadTarget = await anixGet<TargetResponse>(
          `episode/target/${releaseId}/${sourceId}/${position}`,
          { download: "true" }
        );
        if (downloadTarget.episode?.url) {
          rawEpisodeUrl = downloadTarget.episode.url;
        }
      } catch {
        // Fallback to standard target endpoint below
      }

      if (!rawEpisodeUrl) {
        try {
          const standardTarget = await anixGet<TargetResponse>(
            `episode/target/${releaseId}/${sourceId}/${position}`
          );
          if (standardTarget.episode?.url) {
            rawEpisodeUrl = standardTarget.episode.url;
          }
        } catch {
          // Fallback to query url
        }
      }
    }

    if (!rawEpisodeUrl) {
      return NextResponse.json(
        { error: "Не удалось получить ссылку на серию" },
        { status: 404 }
      );
    }

    const resolved = await resolveVideoStreams(rawEpisodeUrl);
    const downloadMap = resolved.downloadQualities || {};
    const picked = pickDownloadUrl(downloadMap, requestedQuality);

    if (!picked) {
      return NextResponse.json(
        {
          error: "Этот источник отдаёт только HLS, прямое скачивание MP4 недоступно.",
          hlsOnly: true,
        },
        { status: 400 }
      );
    }

    const reqHeaders: Record<string, string> = {
      "User-Agent": CHROME_UA,
      Accept: "*/*",
    };
    if (resolved.referer) {
      reqHeaders.Referer = resolved.referer;
    }
    const range = req.headers.get("range");
    if (range) {
      reqHeaders.Range = range;
    }

    const upstream = await fetchWithSafeRedirects(picked.url, method, reqHeaders);
    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { error: `Источник вернул HTTP ${upstream.status}` },
        { status: 502 }
      );
    }

    const upstreamType = upstream.headers.get("content-type") || "";
    const contentType = upstreamType.startsWith("video/") ? upstreamType : "video/mp4";

    const safeId = releaseId && /^\d+$/.test(releaseId) ? releaseId : "episode";
    const safePos = position && /^\d+$/.test(position) ? position : "0";
    const qSuffix = picked.quality && picked.quality !== "Default" ? `_${picked.quality}` : "";
    const asciiFilename = `anifari-${safeId}-ep${safePos}${qSuffix}.mp4`;

    const cleanTitle = sanitizeFileSegment(titleParam);
    const utf8Filename = cleanTitle
      ? `${cleanTitle} - ${safePos} серия${picked.quality && picked.quality !== "Default" ? ` (${picked.quality})` : ""}.mp4`
      : asciiFilename;

    const outHeaders = new Headers();
    outHeaders.set("Content-Type", contentType);
    outHeaders.set(
      "Content-Disposition",
      `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodeRfc5987(utf8Filename)}`
    );
    outHeaders.set("Cache-Control", "no-store");
    outHeaders.set("X-Content-Type-Options", "nosniff");

    const contentLength = upstream.headers.get("content-length");
    if (contentLength) outHeaders.set("Content-Length", contentLength);
    const acceptRanges = upstream.headers.get("accept-ranges");
    if (acceptRanges) outHeaders.set("Accept-Ranges", acceptRanges);
    const contentRange = upstream.headers.get("content-range");
    if (contentRange) outHeaders.set("Content-Range", contentRange);

    if (method === "HEAD") {
      return new NextResponse(null, {
        status: upstream.status,
        headers: outHeaders,
      });
    }

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: outHeaders,
    });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка скачивания серии";
    return NextResponse.json({ error: msg }, { status });
  }
}

export function GET(req: NextRequest) {
  return handleDownload(req, "GET");
}

export function HEAD(req: NextRequest) {
  return handleDownload(req, "HEAD");
}
