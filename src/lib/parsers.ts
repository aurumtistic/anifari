import type { ResolvedStream } from "./types";

const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const KODIK_HOSTS = ["kodik.cc", "kodik.info", "aniqit.com", "kodikplayer.com"];
const ANILIBRIA_HOSTS = ["anilibria.tv", "new.anilib.one", "anixart.libria.fun", "anilibria.top"];
const STUDIOMIR_HOSTS = ["studiomir.club", "api.studiomir.club"];
const ALLVIDEO_HOSTS = ["secvideo1.online", "csst.online", "sstrge.online"];
const RUTUBE_HOSTS = ["rutube.ru"];

const KODIK_API_KEY = "56a768d08f43091901c44b54fe970049";
const STUDIOMIR_API_KEY = "80b2d3e9c4ff27eb2e924c4d38f7daec";

const TIMEOUT_MS = 12_000;

async function fetchText(
  url: string,
  headers?: Record<string, string>
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": CHROME_UA,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        ...headers,
      },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return "";
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

function normalizeKodikManifest(url: string): string {
  return url.replace(":hls:hls.m3u8", ":hls:manifest.m3u8");
}

function toKodikMp4Url(url: string): string {
  return url
    .replace(":hls:manifest.m3u8", "")
    .replace(":hls:hls.m3u8", "");
}

function isHostIn(host: string, list: string[]): boolean {
  const h = host.toLowerCase();
  return list.some((item) => h === item || h.endsWith(`.${item}`));
}

async function parseKodik(inputUrl: string): Promise<ResolvedStream | null> {
  const full = normalizeUrl(inputUrl);
  let link: string;
  let d = "";
  const idx = full.indexOf("d=");
  if (idx !== -1) {
    const part0 = full.slice(0, idx);
    d = full.slice(idx + 2);
    const trimmed = part0.length > 0 ? part0.slice(0, -1) : part0;
    link = trimmed.replace(/^https?:\/\//i, "//");
  } else {
    link = full.replace(/^https?:\/\//i, "//");
  }

  const apiUrl = `https://kodikres.com/api/video-links?p=${KODIK_API_KEY}&link=${link}&d=${d}`;
  const content = await fetchText(apiUrl);
  if (!content) return null;

  const directQualities: Record<string, string> = {};
  const downloadQualities: Record<string, string> = {};
  const patterns: Array<[string, RegExp]> = [
    ["1080p", /"1080":\{"[sS]rc":"(.*?)"/],
    ["720p", /"720":\{"[sS]rc":"(.*?)"/],
    ["480p", /"480":\{"[sS]rc":"(.*?)"/],
    ["360p", /"360":\{"[sS]rc":"(.*?)"/],
  ];

  for (const [label, regex] of patterns) {
    const match = content.match(regex);
    if (match && match[1]) {
      let src = match[1].replace(/\\\//g, "/");
      if (!/^https?:\/\//i.test(src)) {
        src = `https:${src}`;
      }
      directQualities[label] = normalizeKodikManifest(src);
      downloadQualities[label] = toKodikMp4Url(src);
    }
  }

  if (Object.keys(directQualities).length === 0) return null;

  return {
    mode: "hls",
    provider: "Kodik",
    iframeUrl: full,
    qualities: {},
    directQualities,
    downloadQualities,
  };
}

async function parseAniLibria(inputUrl: string): Promise<ResolvedStream | null> {
  const full = normalizeUrl(inputUrl);
  const directQualities: Record<string, string> = {};
  const idMatch = full.match(/id=(\d+)&ep=(\d+)/);
  if (idMatch) {
    const releaseId = idMatch[1];
    const epNum = Number(idMatch[2]);
    try {
      const jsonText = await fetchText(
        `https://anilibria.top/api/v1/anime/releases/${releaseId}`
      );
      if (jsonText) {
        const data = JSON.parse(jsonText) as {
          episodes?: Array<{
            ordinal?: number;
            hls_1080?: string;
            hls_720?: string;
            hls_480?: string;
          }>;
        };
        const ep = data.episodes?.find((item) => item.ordinal === epNum);
        if (ep) {
          if (ep.hls_1080?.trim()) directQualities["1080p"] = ep.hls_1080.trim();
          if (ep.hls_720?.trim()) directQualities["720p"] = ep.hls_720.trim();
          if (ep.hls_480?.trim()) directQualities["480p"] = ep.hls_480.trim();
        }
      }
    } catch {
      // Fallback to HTML scrape below
    }

    if (Object.keys(directQualities).length === 0) {
      const html = await fetchText(full);
      const regex = new RegExp(`"s${epNum}".*?"file":"(.*?)"`);
      const match = html.match(regex);
      if (match && match[1]) {
        const raw = match[1].replace(/\\\//g, "/");
        const qMatches = [...raw.matchAll(/\[(\d+p)](.*?)(,|$)/g)];
        if (qMatches.length === 0) {
          directQualities["Default"] = raw;
        } else {
          for (const qm of qMatches) {
            directQualities[qm[1]] = qm[2];
          }
        }
      }
    }
  }

  if (Object.keys(directQualities).length === 0) return null;

  return {
    mode: "hls",
    provider: "AniLibria",
    iframeUrl: full,
    qualities: {},
    directQualities,
  };
}

async function fetchLocation(url: string, referer?: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      redirect: "manual",
      headers: {
        "User-Agent": CHROME_UA,
        ...(referer ? { Referer: referer } : {}),
      },
      signal: controller.signal,
      cache: "no-store",
    });
    return res.headers.get("location");
  } finally {
    clearTimeout(timer);
  }
}

async function parseSibnet(inputUrl: string): Promise<ResolvedStream | null> {
  const full = normalizeUrl(inputUrl);
  const html = await fetchText(full);
  const match = html.match(/src:\s*"(.*?)"/);
  if (!match || !match[1]) return null;

  let videoUrl = `https://video.sibnet.ru${match[1]}`;
  const loc1 = await fetchLocation(videoUrl, full);
  if (loc1) {
    const step = loc1.startsWith("http") ? loc1 : `https:${loc1}`;
    const loc2 = await fetchLocation(step);
    videoUrl = (loc2 || step).replace(":443", "");
  }

  return {
    mode: "mp4",
    provider: "Sibnet",
    iframeUrl: full,
    referer: full,
    qualities: {},
    directQualities: { Default: videoUrl },
    downloadQualities: { Default: videoUrl },
  };
}

async function parseStudioMir(inputUrl: string): Promise<ResolvedStream | null> {
  const full = normalizeUrl(inputUrl);
  const aniMatch = full.match(/[?&]ani=(\d+)/);
  const epMatch = full.match(/[&?]ep=(\d+)/);
  if (!aniMatch || !epMatch) return null;

  const aniId = aniMatch[1];
  const epNum = Number(epMatch[1]);
  const text = await fetchText(
    `https://api.studiomir.club/api?ani=${aniId}&apikey=${STUDIOMIR_API_KEY}`
  );
  if (!text) return null;

  const parsed = JSON.parse(text) as Array<{
    players?: {
      tsm?: Array<{
        episode: number;
        type?: string;
        url?: string;
        hls?: {
          hls_2160?: string;
          hls_1080?: string;
          hls_720?: string;
        };
      }>;
    };
  }>;
  const list = parsed?.[0]?.players?.tsm || [];
  const matching = list.filter((item) => item.episode === epNum);
  const target =
    matching.find((item) => item.type === "TV") ||
    matching.find((item) => item.type !== "TR") ||
    matching[0];
  if (!target) return null;

  const directQualities: Record<string, string> = {};
  if (target.hls?.hls_2160?.trim()) directQualities["2160p"] = target.hls.hls_2160.trim();
  if (target.hls?.hls_1080?.trim()) directQualities["1080p"] = target.hls.hls_1080.trim();
  if (target.hls?.hls_720?.trim()) directQualities["720p"] = target.hls.hls_720.trim();
  if (Object.keys(directQualities).length === 0 && target.url?.trim()) {
    directQualities["Default"] = target.url.trim();
  }
  if (Object.keys(directQualities).length === 0) return null;

  const first = Object.values(directQualities)[0] || "";
  const downloadQualities: Record<string, string> = {};
  for (const [label, url] of Object.entries(directQualities)) {
    if (!url.includes(".m3u8")) {
      downloadQualities[label] = url;
    }
  }
  return {
    mode: first.includes(".m3u8") ? "hls" : "mp4",
    provider: "StudioMir",
    iframeUrl: full,
    qualities: {},
    directQualities,
    ...(Object.keys(downloadQualities).length > 0 ? { downloadQualities } : {}),
  };
}

async function parseRuTube(inputUrl: string): Promise<ResolvedStream | null> {
  const full = normalizeUrl(inputUrl);
  let videoId = "";
  let privateKey = "";
  const priv = full.match(/rutube\.ru\/video\/private\/([a-f0-9]{32})(?:\?p=([^&]+))?/);
  if (priv) {
    videoId = priv[1];
    privateKey = priv[2] || "";
  } else {
    const pub = full.match(/rutube\.ru\/(?:video|play\/embed|shorts)\/([a-f0-9]{32})/);
    if (pub) videoId = pub[1];
  }
  if (!videoId) return null;

  let apiUrl = `https://rutube.ru/api/play/options/${videoId}/?no_404=true&referer&pver=v2`;
  if (privateKey) apiUrl += `&p=${privateKey}`;
  const text = await fetchText(apiUrl, { Referer: "https://rutube.ru/" });
  if (!text) return null;

  const data = JSON.parse(text) as {
    detail?: { type?: string };
    video_balancer?: { m3u8?: string };
  };
  if (data.detail || !data.video_balancer?.m3u8) return null;

  const master = await fetchText(data.video_balancer.m3u8, {
    Referer: "https://rutube.ru/",
  });
  const directQualities: Record<string, string> = {};
  if (master) {
    const lines = master.trim().split("\n");
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].startsWith("#EXT-X-STREAM-INF:") && i + 1 < lines.length) {
        const resMatch = lines[i].match(/RESOLUTION=(\d+)x(\d+)/);
        const uri = lines[i + 1].trim();
        if (resMatch && uri && !uri.startsWith("#")) {
          const maxDim = Math.max(Number(resMatch[1]), Number(resMatch[2]));
          const label =
            maxDim >= 1920
              ? "1080p"
              : maxDim >= 1280
                ? "720p"
                : maxDim >= 854
                  ? "480p"
                  : maxDim >= 640
                    ? "360p"
                    : null;
          if (label && !directQualities[label]) {
            directQualities[label] = uri;
          }
        }
      }
    }
  }
  if (Object.keys(directQualities).length === 0) {
    directQualities["Default"] = data.video_balancer.m3u8;
  }

  return {
    mode: "hls",
    provider: "RuTube",
    iframeUrl: full,
    referer: "https://rutube.ru/",
    qualities: {},
    directQualities,
  };
}

async function parseSovetRomantica(inputUrl: string): Promise<ResolvedStream | null> {
  const full = normalizeUrl(inputUrl);
  const html = await fetchText(full);
  const fileMatch = html.match(/"file":"(.*?)"/);
  if (!fileMatch || !fileMatch[1]) return null;
  const masterUrl = fileMatch[1].replace(/\\\//g, "/");
  const baseMatch = masterUrl.match(/(.+\/).*\.m3u8/);
  const base = baseMatch ? baseMatch[1] : "";
  const m3u8 = await fetchText(masterUrl);
  const directQualities: Record<string, string> = {};
  for (const m of m3u8.matchAll(/RESOLUTION=\d+x(\d+)\s*\n([^\s#]+)/g)) {
    const h = m[1];
    if (["360", "480", "720", "1080"].includes(h)) {
      const uri = m[2].startsWith("http") ? m[2] : `${base}${m[2]}`;
      directQualities[`${h}p`] = uri;
    }
  }
  if (Object.keys(directQualities).length === 0) {
    directQualities["Default"] = masterUrl;
  }
  return {
    mode: "hls",
    provider: "SovetRomantica",
    iframeUrl: full,
    qualities: {},
    directQualities,
  };
}

async function parseAllvideo(inputUrl: string): Promise<ResolvedStream | null> {
  const full = normalizeUrl(inputUrl);
  const html = await fetchText(full);
  const fileMatch = html.match(/file:"(.*?)"/);
  if (!fileMatch || !fileMatch[1]) return null;
  const raw = fileMatch[1];
  const directQualities: Record<string, string> = {};
  const qMatches = [...raw.matchAll(/\[(\d+p)](.*?)(,|$)/g)];
  if (qMatches.length === 0) {
    directQualities["Default"] = raw;
  } else {
    for (const qm of qMatches) {
      directQualities[qm[1]] = qm[2];
    }
  }
  const first = Object.values(directQualities)[0] || "";
  const downloadQualities: Record<string, string> = {};
  for (const [label, url] of Object.entries(directQualities)) {
    if (!url.includes(".m3u8")) {
      downloadQualities[label] = url;
    }
  }
  return {
    mode: first.includes(".m3u8") ? "hls" : "mp4",
    provider: "Allvideo",
    iframeUrl: full,
    qualities: {},
    directQualities,
    ...(Object.keys(downloadQualities).length > 0 ? { downloadQualities } : {}),
  };
}

export async function resolveVideoStreams(rawUrl: string): Promise<ResolvedStream> {
  const full = normalizeUrl(rawUrl);
  let host = "";
  try {
    host = new URL(full).hostname.toLowerCase();
  } catch {
    return {
      mode: "iframe",
      provider: "Embed",
      iframeUrl: full,
      qualities: {},
      directQualities: {},
    };
  }

  let parsed: ResolvedStream | null = null;
  try {
    if (isHostIn(host, KODIK_HOSTS)) {
      parsed = await parseKodik(full);
    } else if (host === "video.sibnet.ru") {
      parsed = await parseSibnet(full);
    } else if (isHostIn(host, ANILIBRIA_HOSTS)) {
      parsed = await parseAniLibria(full);
    } else if (isHostIn(host, STUDIOMIR_HOSTS)) {
      parsed = await parseStudioMir(full);
    } else if (isHostIn(host, RUTUBE_HOSTS)) {
      parsed = await parseRuTube(full);
    } else if (host === "sovetromantica.com") {
      parsed = await parseSovetRomantica(full);
    } else if (isHostIn(host, ALLVIDEO_HOSTS)) {
      parsed = await parseAllvideo(full);
    }
  } catch {
    parsed = null;
  }

  if (parsed && Object.keys(parsed.directQualities).length > 0) {
    return parsed;
  }

  return {
    mode: "iframe",
    provider: host || "Embed",
    iframeUrl: full,
    qualities: {},
    directQualities: {},
  };
}

export function buildProxyUrl(targetUrl: string, referer?: string): string {
  const params = new URLSearchParams({ url: targetUrl });
  if (referer) params.set("ref", referer);
  return `/api/stream?${params.toString()}`;
}
