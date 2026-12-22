import { NextRequest, NextResponse } from "next/server";
import { validateSafeExternalUrl } from "@/lib/ssrf";

const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function rewriteM3u8(content: string, baseUrl: string, referer?: string | null): string {
  const wrap = (rawUri: string) => {
    try {
      const absolute = new URL(rawUri.trim(), baseUrl).href;
      const p = new URLSearchParams({ url: absolute });
      if (referer) p.set("ref", referer);
      return `/api/stream?${p.toString()}`;
    } catch {
      return rawUri;
    }
  };

  return content
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith("#")) {
        return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
          return `URI="${wrap(uri)}"`;
        });
      }
      return wrap(trimmed);
    })
    .join("\n");
}

export async function GET(req: NextRequest) {
  const targetRaw = req.nextUrl.searchParams.get("url");
  const referer = req.nextUrl.searchParams.get("ref");

  if (!targetRaw) {
    return NextResponse.json({ error: "Отсутствует параметр url" }, { status: 400 });
  }

  let safeUrl: URL;
  try {
    safeUrl = await validateSafeExternalUrl(targetRaw);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Запрещённый URL" },
      { status: 400 }
    );
  }

  if (referer) {
    try {
      await validateSafeExternalUrl(referer);
    } catch {
      return NextResponse.json({ error: "Некорректный referer" }, { status: 400 });
    }
  }

  const upstreamHeaders: Record<string, string> = {
    "User-Agent": CHROME_UA,
    Accept: "*/*",
  };
  if (referer) {
    upstreamHeaders.Referer = referer;
  }
  const range = req.headers.get("range");
  if (range) {
    upstreamHeaders.Range = range;
  }

  try {
    const res = await fetch(safeUrl.href, {
      method: "GET",
      headers: upstreamHeaders,
      redirect: "follow",
      cache: "no-store",
    });

    if (!res.ok && res.status !== 206) {
      return NextResponse.json(
        { error: `Upstream returned HTTP ${res.status}` },
        { status: res.status >= 400 && res.status < 600 ? res.status : 502 }
      );
    }

    // Validate redirected final URL against SSRF too
    if (res.url && res.url !== safeUrl.href) {
      try {
        await validateSafeExternalUrl(res.url);
      } catch {
        return NextResponse.json({ error: "Запрещённый редирект" }, { status: 403 });
      }
    }

    const contentType = res.headers.get("content-type") || "";
    const finalUrl = res.url || safeUrl.href;
    const isPlaylist =
      contentType.toLowerCase().includes("mpegurl") ||
      /\.m3u8(\?|$)/i.test(finalUrl) ||
      /\.m3u8(\?|$)/i.test(safeUrl.href);

    if (isPlaylist) {
      const text = await res.text();
      if (text.trimStart().startsWith("#EXTM3U")) {
        const rewritten = rewriteM3u8(text, finalUrl, referer);
        return new NextResponse(rewritten, {
          status: 200,
          headers: {
            "Content-Type": "application/vnd.apple.mpegurl; charset=utf-8",
            "Cache-Control": "no-store",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }
      return new NextResponse(text, {
        status: res.status,
        headers: {
          "Content-Type": contentType || "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    const responseHeaders = new Headers();
    responseHeaders.set(
      "Content-Type",
      contentType || "application/octet-stream"
    );
    responseHeaders.set("Accept-Ranges", res.headers.get("accept-ranges") || "bytes");
    const cl = res.headers.get("content-length");
    if (cl) responseHeaders.set("Content-Length", cl);
    const cr = res.headers.get("content-range");
    if (cr) responseHeaders.set("Content-Range", cr);
    responseHeaders.set("Cache-Control", "public, max-age=300");
    responseHeaders.set("Access-Control-Allow-Origin", "*");

    return new NextResponse(res.body, {
      status: res.status,
      headers: responseHeaders,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Ошибка проксирования потока" },
      { status: 502 }
    );
  }
}
