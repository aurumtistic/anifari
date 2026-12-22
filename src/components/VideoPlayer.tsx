"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import { useApp, type PreferredQuality } from "./AppContext";

interface StreamData {
  mode: "hls" | "mp4" | "iframe";
  provider: string;
  iframeUrl: string;
  referer?: string;
  qualities: Record<string, string>;
  directQualities: Record<string, string>;
  downloadableQualities?: string[];
}

interface VideoPlayerProps {
  releaseId: number;
  releaseTitle?: string;
  sourceId: number;
  position: number;
  episodeName?: string;
  poster?: string;
  fallbackUrl?: string;
  isWatched: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToggleWatched: () => void;
  onAutoWatched: () => void;
}

const QUALITY_ORDER = ["2160p", "1080p", "720p", "480p", "360p", "Default"];
const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

function pickInitialQuality(
  available: string[],
  preferred: PreferredQuality
): string {
  if (available.includes(preferred)) return preferred;
  for (const q of QUALITY_ORDER) {
    if (available.includes(q)) return q;
  }
  return available[0] || "";
}

export function VideoPlayer({
  releaseId,
  releaseTitle,
  sourceId,
  position,
  episodeName,
  poster,
  fallbackUrl,
  isWatched,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onToggleWatched,
  onAutoWatched,
}: VideoPlayerProps) {
  const { locale, prefs, updatePrefs, getResumeTime, saveResumeTime } = useApp();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<{ destroy: () => void } | null>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const lastSavedRef = useRef<number>(0);
  const autoWatchedSentRef = useRef<boolean>(false);

  const [stream, setStream] = useState<StreamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedQuality, setSelectedQuality] = useState<string>("");
  const [playerMode, setPlayerMode] = useState<"native" | "iframe">("native");
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [retryCount, setRetryCount] = useState(0);
  const [showHlsHint, setShowHlsHint] = useState(false);

  useEffect(() => {
    setShowHlsHint(false);
  }, [releaseId, sourceId, position]);

  useEffect(() => {
    let cancelled = false;
    autoWatchedSentRef.current = false;
    pendingSeekRef.current = getResumeTime(releaseId, sourceId, position) || null;
    lastSavedRef.current = 0;

    async function loadStream() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          releaseId: String(releaseId),
          sourceId: String(sourceId),
          position: String(position),
        });
        if (fallbackUrl) params.set("url", fallbackUrl);

        const res = await fetch(`/api/episodes/resolve?${params.toString()}`, {
          cache: "no-store",
        });
        const data = (await res.json()) as StreamData & { error?: string };
        if (cancelled) return;

        if (!res.ok && !data.iframeUrl) {
          setError(data.error || "Не удалось загрузить поток серии");
          setStream(null);
          return;
        }

        setStream(data);
        const map = prefs.useProxy ? data.qualities : data.directQualities;
        const available = QUALITY_ORDER.filter((q) => Boolean(map?.[q]));
        if (data.mode !== "iframe" && available.length > 0) {
          setSelectedQuality(pickInitialQuality(available, prefs.preferredQuality));
          setPlayerMode("native");
        } else {
          setSelectedQuality("");
          setPlayerMode("iframe");
        }
      } catch {
        if (!cancelled) {
          setError("Ошибка соединения при получении видео");
          setStream(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadStream();
    return () => {
      cancelled = true;
    };
  }, [releaseId, sourceId, position, fallbackUrl, retryCount]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeQualityMap = useMemo(() => {
    if (!stream) return {};
    return prefs.useProxy ? stream.qualities || {} : stream.directQualities || {};
  }, [stream, prefs.useProxy]);

  const availableQualities = useMemo(
    () => QUALITY_ORDER.filter((q) => Boolean(activeQualityMap[q])),
    [activeQualityMap]
  );

  const activeSourceUrl = selectedQuality
    ? activeQualityMap[selectedQuality] || ""
    : availableQualities[0]
      ? activeQualityMap[availableQualities[0]] || ""
      : "";

  const downloadableQualities = useMemo(
    () =>
      stream?.downloadableQualities
        ? QUALITY_ORDER.filter((q) => stream.downloadableQualities?.includes(q))
        : [],
    [stream]
  );

  const downloadQuality = useMemo(() => {
    if (downloadableQualities.length === 0) return "";
    if (selectedQuality && downloadableQualities.includes(selectedQuality)) {
      return selectedQuality;
    }
    return pickInitialQuality(downloadableQualities, prefs.preferredQuality);
  }, [downloadableQualities, selectedQuality, prefs.preferredQuality]);

  const downloadHref = useMemo(() => {
    if (!downloadQuality) return "";
    const params = new URLSearchParams({
      releaseId: String(releaseId),
      sourceId: String(sourceId),
      position: String(position),
      quality: downloadQuality,
    });
    if (releaseTitle) params.set("title", releaseTitle);
    if (fallbackUrl) params.set("url", fallbackUrl);
    return `/api/episodes/download?${params.toString()}`;
  }, [downloadQuality, releaseId, sourceId, position, releaseTitle, fallbackUrl]);

  // Attach HLS or MP4 stream to <video>
  useEffect(() => {
    const video = videoRef.current;
    if (!video || playerMode !== "native" || !activeSourceUrl || !stream) {
      return;
    }

    let cancelled = false;
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const seekOnReady = () => {
      if (pendingSeekRef.current && pendingSeekRef.current > 3) {
        try {
          video.currentTime = pendingSeekRef.current;
        } catch {
          // Ignore seek error before metadata
        }
        pendingSeekRef.current = null;
      }
      video.playbackRate = playbackRate;
    };

    const isHls = stream.mode === "hls" || activeSourceUrl.includes(".m3u8");
    const canNativeHls = Boolean(video.canPlayType("application/vnd.apple.mpegurl"));

    async function setupPlayback() {
      if (!video) return;
      if (isHls && !canNativeHls) {
        const mod = await import("hls.js");
        if (cancelled) return;
        const Hls = mod.default;
        if (Hls.isSupported()) {
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: false,
            backBufferLength: 60,
          });
          hlsRef.current = hls;
          hls.loadSource(activeSourceUrl);
          hls.attachMedia(video);
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            if (!cancelled) seekOnReady();
          });
          hls.on(Hls.Events.ERROR, (_evt, data) => {
            if (data.fatal && !cancelled) {
              setError("Ошибка воспроизведения HLS. Можно переключиться на Iframe.");
            }
          });
          return;
        }
      }

      video.src = activeSourceUrl;
      video.addEventListener("loadedmetadata", seekOnReady, { once: true });
      video.load();
    }

    void setupPlayback();

    return () => {
      cancelled = true;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeSourceUrl, playerMode, stream]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  function handleTimeUpdate() {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.currentTime)) return;
    const now = video.currentTime;
    if (Math.abs(now - lastSavedRef.current) >= 5) {
      lastSavedRef.current = now;
      saveResumeTime(releaseId, sourceId, position, now);
    }
    if (
      !autoWatchedSentRef.current &&
      !isWatched &&
      video.duration > 60 &&
      now / video.duration >= 0.75
    ) {
      autoWatchedSentRef.current = true;
      onAutoWatched();
    }
  }

  function handleEnded() {
    saveResumeTime(releaseId, sourceId, position, 0);
    if (prefs.autoNext && hasNext) {
      onNext();
    }
  }

  function handleQualityChange(q: string) {
    const current = videoRef.current?.currentTime || 0;
    if (current > 2) {
      pendingSeekRef.current = current;
    }
    setSelectedQuality(q);
    if (q === "1080p" || q === "720p" || q === "480p" || q === "360p") {
      updatePrefs({ preferredQuality: q });
    }
    setPlayerMode("native");
    setError(null);
  }

  function handleSkipOpening() {
    const video = videoRef.current;
    if (!video) return;
    const target = video.duration
      ? Math.min(video.duration - 2, video.currentTime + 85)
      : video.currentTime + 85;
    video.currentTime = Math.max(0, target);
  }

  const label = episodeName || `${position} серия`;

  return (
    <section
      aria-label="Видеоплеер"
      className="overflow-hidden rounded-xl border"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--border)",
      }}
    >
      <div className="relative aspect-video w-full bg-black">
        {loading ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-sm text-neutral-200">
            <div
              className="h-7 w-7 animate-spin rounded-full border-2 border-neutral-600 border-t-rose-500"
              aria-hidden="true"
            />
            <span>Получение потока для «{label}»...</span>
          </div>
        ) : playerMode === "iframe" && stream?.iframeUrl ? (
          <iframe
            key={stream.iframeUrl}
            src={stream.iframeUrl}
            title={`Плеер: ${label}`}
            width={1280}
            height={720}
            allowFullScreen
            allow="autoplay; fullscreen; picture-in-picture"
            className="h-full w-full border-0"
          />
        ) : activeSourceUrl ? (
          <video
            key={`${releaseId}-${sourceId}-${position}-${prefs.useProxy ? "p" : "d"}`}
            ref={videoRef}
            controls
            playsInline
            preload="metadata"
            poster={poster}
            width={1280}
            height={720}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleEnded}
            onError={() => {
              if (prefs.useProxy && stream?.directQualities?.[selectedQuality]) {
                setError("Не удалось загрузить видео через прокси. Попробуйте Iframe.");
              } else {
                setError("Не удалось воспроизвести поток. Попробуйте Iframe.");
              }
            }}
            className="h-full w-full bg-black object-contain"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-4 text-center text-sm text-neutral-200">
            <p>{error || "Видеопоток не найден для этой серии."}</p>
            <button
              type="button"
              onClick={() => setRetryCount((c) => c + 1)}
              className="min-h-[44px] rounded-lg px-4 text-sm font-semibold"
              style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
            >
              Повторить
            </button>
          </div>
        )}
      </div>

      {error && !loading ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-xs"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--surface-elevated)",
            color: "var(--text)",
          }}
        >
          <span>{error}</span>
          {stream?.iframeUrl && playerMode !== "iframe" ? (
            <button
              type="button"
              onClick={() => {
                setPlayerMode("iframe");
                setError(null);
              }}
              className="min-h-[36px] rounded px-3 text-xs font-semibold"
              style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
            >
              Открыть Iframe
            </button>
          ) : null}
        </div>
      ) : null}

      <div
        className="flex flex-col gap-3 border-t p-3 md:flex-row md:items-center md:justify-between md:px-4"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={!hasPrev}
            className="pressable min-h-[44px] rounded-lg border px-3 text-sm font-medium disabled:opacity-40"
            style={{
              borderColor: "var(--border-control)",
              backgroundColor: "var(--surface-elevated)",
              color: "var(--text)",
            }}
          >
            Пред.
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!hasNext}
            className="pressable min-h-[44px] rounded-lg border px-3 text-sm font-medium disabled:opacity-40"
            style={{
              borderColor: "var(--border-control)",
              backgroundColor: "var(--surface-elevated)",
              color: "var(--text)",
            }}
          >
            След.
          </button>

          {playerMode === "native" && activeSourceUrl ? (
            <button
              type="button"
              onClick={handleSkipOpening}
              className="pressable tabular-nums min-h-[44px] rounded-lg border px-3 text-sm font-medium hover:opacity-90"
              style={{
                borderColor: "var(--border-control)",
                color: "var(--text)",
              }}
            >
              +85с опенинг
            </button>
          ) : null}

          <button
            type="button"
            onClick={onToggleWatched}
            aria-pressed={isWatched}
            className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-sm font-medium"
            style={{
              borderColor: isWatched ? "var(--cat-watching)" : "var(--border-control)",
              backgroundColor: isWatched ? "var(--cat-watching-bg)" : "transparent",
              color: isWatched ? "var(--cat-watching)" : "var(--text)",
              boxShadow: "none",
            }}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
            <span>{t(locale, "player.watched")}</span>
          </button>

          {!loading && stream ? (
            downloadHref ? (
              <a
                href={downloadHref}
                download
                className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-sm font-medium hover:opacity-90"
                style={{
                  borderColor: "var(--border-control)",
                  backgroundColor: "var(--surface-elevated)",
                  color: "var(--text)",
                }}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3v12" />
                  <path d="M7 10l5 5 5-5" />
                  <path d="M5 21h14" />
                </svg>
                <span>
                  {t(locale, "player.download")}
                  {downloadQuality && downloadQuality !== "Default"
                    ? ` ${downloadQuality}`
                    : ""}
                </span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setShowHlsHint((v) => !v)}
                title={t(locale, "player.download_hls_hint")}
                aria-expanded={showHlsHint}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium opacity-75"
                style={{
                  borderColor: "var(--border)",
                  backgroundColor: "transparent",
                  color: "var(--text-muted)",
                }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v4" />
                  <path d="M12 16h.01" />
                </svg>
                <span>{t(locale, "player.download_hls_only")}</span>
              </button>
            )
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {availableQualities.length > 0 && playerMode === "native" ? (
            <label className="inline-flex items-center gap-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
              <span>Качество</span>
              <select
                aria-label="Качество видео"
                value={selectedQuality || availableQualities[0]}
                onChange={(e) => handleQualityChange(e.target.value)}
                className="tabular-nums h-[44px] rounded-lg border px-2.5 py-0 text-sm font-medium"
                style={{
                  borderColor: "var(--border-control)",
                  backgroundColor: "var(--surface-elevated)",
                  color: "var(--text)",
                }}
              >
                {availableQualities.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {playerMode === "native" ? (
            <label className="inline-flex items-center gap-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
              <span>Скорость</span>
              <select
                aria-label="Скорость воспроизведения"
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                className="tabular-nums h-[44px] rounded-lg border px-2.5 py-0 text-sm font-medium"
                style={{
                  borderColor: "var(--border-control)",
                  backgroundColor: "var(--surface-elevated)",
                  color: "var(--text)",
                }}
              >
                {SPEED_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}x
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {stream?.iframeUrl && availableQualities.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setPlayerMode((prev) => (prev === "native" ? "iframe" : "native"));
                setError(null);
              }}
              className="pressable min-h-[44px] rounded-lg border px-3 text-xs font-medium"
              style={{
                borderColor: "var(--border-control)",
                color: "var(--text)",
              }}
            >
              {playerMode === "native" ? "Iframe" : "Нативный"}
            </button>
          ) : null}

          {stream?.provider ? (
            <span className="px-1 text-xs" style={{ color: "var(--text-muted)" }}>
              {stream.provider}
            </span>
          ) : null}
        </div>
      </div>

      {showHlsHint ? (
        <div
          role="status"
          className="anim-slide-down border-t px-4 py-2.5 text-xs"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--surface-elevated)",
            color: "var(--text-muted)",
          }}
        >
          {t(locale, "player.download_hls_hint")}
        </div>
      ) : null}
    </section>
  );
}
