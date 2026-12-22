"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useApp } from "@/components/AppContext";
import { PosterLightbox } from "@/components/PosterLightbox";
import { ReleaseCard } from "@/components/ReleaseCard";
import { ReleaseComments } from "@/components/ReleaseComments";
import { VideoPlayer } from "@/components/VideoPlayer";
import {
  formatAgeRating,
  formatBroadcastDay,
  formatCompactCount,
  formatGrade,
  formatSeason,
  getRatingColor,
  getStatusMeta,
  t,
} from "@/lib/i18n";
import {
  type BookmarkStatus,
  type DubType,
  type Episode,
  type EpisodeSource,
  type Release,
} from "@/lib/types";

const STATUS_OPTIONS: Array<Exclude<BookmarkStatus, 0>> = [1, 2, 3, 4, 5];

export default function ReleasePage() {
  const params = useParams<{ id: string }>();
  const releaseId = Number(params?.id || "0");
  const { authenticated, locale, prefs, saveLocalHistory, localHistory } = useApp();

  const [release, setRelease] = useState<Release | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [descExpanded, setDescExpanded] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [voteOpen, setVoteOpen] = useState(false);
  const [forceComments, setForceComments] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const statusMenuRef = useRef<HTMLDivElement | null>(null);

  const [listStatus, setListStatus] = useState<BookmarkStatus>(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favCount, setFavCount] = useState(0);
  const [yourVote, setYourVote] = useState<number>(0);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [types, setTypes] = useState<DubType[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState<number | null>(null);
  const [sources, setSources] = useState<EpisodeSource[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<number | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [episodeSort, setEpisodeSort] = useState<0 | 1>(0);
  const [selectedPosition, setSelectedPosition] = useState<number | null>(null);
  const [episodeRangeIdx, setEpisodeRangeIdx] = useState(0);
  const [epLoading, setEpLoading] = useState(false);
  const [epError, setEpError] = useState<string | null>(null);

  const loadRelease = useCallback(async () => {
    if (!releaseId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/release/${releaseId}`, { cache: "no-store" });
      const data = (await res.json()) as { release?: Release; error?: string };
      if (!res.ok || !data.release) {
        throw new Error(data.error || "Not found");
      }
      setRelease(data.release);
      setListStatus((data.release.profile_list_status ?? 0) as BookmarkStatus);
      setIsFavorite(Boolean(data.release.is_favorite));
      setFavCount(data.release.favorites_count ?? 0);
      setYourVote(data.release.your_vote ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading release");
    } finally {
      setLoading(false);
    }
  }, [releaseId]);

  useEffect(() => {
    void loadRelease();
  }, [loadRelease]);

  // Close status popover on Escape / outside click
  useEffect(() => {
    if (!statusMenuOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setStatusMenuOpen(false);
    }
    function onClick(e: MouseEvent) {
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target as Node)) {
        setStatusMenuOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [statusMenuOpen]);

  // Load dub types
  useEffect(() => {
    if (!releaseId) return;
    let cancelled = false;
    async function loadTypes() {
      setEpLoading(true);
      setEpError(null);
      try {
        const res = await fetch(`/api/episodes/${releaseId}`, { cache: "no-store" });
        const data = (await res.json()) as { types?: DubType[]; error?: string };
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Failed to load dub types");
        const list = data.types || [];
        setTypes(list);
        if (list.length > 0) {
          const hist = localHistory.find((h) => h.releaseId === releaseId);
          const preferred =
            hist && list.some((item) => item.id === hist.typeId)
              ? hist.typeId
              : list[0].id;
          setSelectedTypeId(preferred);
        } else {
          setEpLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setEpError(err instanceof Error ? err.message : "Error loading dubs");
          setEpLoading(false);
        }
      }
    }
    void loadTypes();
    return () => {
      cancelled = true;
    };
  }, [releaseId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load sources for selected dub type
  useEffect(() => {
    if (!releaseId || !selectedTypeId) return;
    let cancelled = false;
    async function loadSources() {
      setEpLoading(true);
      setSources([]);
      setSelectedSourceId(null);
      setEpisodes([]);
      try {
        const res = await fetch(
          `/api/episodes/${releaseId}?typeId=${selectedTypeId}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as { sources?: EpisodeSource[] };
        if (cancelled) return;
        const list = data.sources || [];
        setSources(list);
        if (list.length > 0) {
          const hist = localHistory.find((h) => h.releaseId === releaseId);
          const preferred =
            hist && list.some((s) => s.id === hist.sourceId)
              ? hist.sourceId
              : list[0].id;
          setSelectedSourceId(preferred);
        } else {
          setEpLoading(false);
        }
      } catch {
        if (!cancelled) setEpLoading(false);
      }
    }
    void loadSources();
    return () => {
      cancelled = true;
    };
  }, [releaseId, selectedTypeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load episodes
  useEffect(() => {
    if (!releaseId || !selectedTypeId || !selectedSourceId) return;
    let cancelled = false;
    async function loadEpisodes() {
      setEpLoading(true);
      setEpError(null);
      try {
        const res = await fetch(
          `/api/episodes/${releaseId}?typeId=${selectedTypeId}&sourceId=${selectedSourceId}&sort=${episodeSort}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as { episodes?: Episode[]; error?: string };
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Failed to load episodes");
        const list = data.episodes || [];
        setEpisodes(list);
        setSelectedPosition((prev) => {
          if (prev !== null && list.some((e) => e.position === prev)) return prev;
          const hist = localHistory.find((h) => h.releaseId === releaseId);
          if (hist && list.some((e) => e.position === hist.position)) {
            return hist.position;
          }
          return list.length > 0 ? list[0].position : null;
        });
      } catch (err) {
        if (!cancelled) {
          setEpError(err instanceof Error ? err.message : "Error loading episodes");
        }
      } finally {
        if (!cancelled) setEpLoading(false);
      }
    }
    void loadEpisodes();
    return () => {
      cancelled = true;
    };
  }, [releaseId, selectedTypeId, selectedSourceId, episodeSort]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeEpisodeIndex = useMemo(
    () => episodes.findIndex((e) => e.position === selectedPosition),
    [episodes, selectedPosition]
  );
  const activeEpisode = activeEpisodeIndex >= 0 ? episodes[activeEpisodeIndex] : null;

  const RANGE_SIZE = 50;
  const episodeRanges = useMemo(() => {
    if (episodes.length <= RANGE_SIZE) return [];
    const ranges: Array<{ label: string; start: number; end: number }> = [];
    for (let i = 0; i < episodes.length; i += RANGE_SIZE) {
      const slice = episodes.slice(i, i + RANGE_SIZE);
      const firstPos = slice[0]?.position ?? i + 1;
      const lastPos = slice[slice.length - 1]?.position ?? i + slice.length;
      ranges.push({
        label: `${firstPos}-${lastPos}`,
        start: i,
        end: Math.min(i + RANGE_SIZE, episodes.length),
      });
    }
    return ranges;
  }, [episodes]);

  useEffect(() => {
    if (episodeRanges.length === 0) {
      setEpisodeRangeIdx(0);
      return;
    }
    if (activeEpisodeIndex >= 0) {
      const nextIdx = Math.floor(activeEpisodeIndex / RANGE_SIZE);
      setEpisodeRangeIdx(Math.min(nextIdx, episodeRanges.length - 1));
    } else if (episodeRangeIdx >= episodeRanges.length) {
      setEpisodeRangeIdx(0);
    }
  }, [activeEpisodeIndex, episodeRanges.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const visibleEpisodes = useMemo(() => {
    if (episodeRanges.length === 0) return episodes;
    const range = episodeRanges[episodeRangeIdx] || episodeRanges[0];
    return episodes.slice(range.start, range.end);
  }, [episodes, episodeRanges, episodeRangeIdx]);

  const hasFillerInRange = useMemo(
    () => visibleEpisodes.some((ep) => Boolean(ep.is_filler)),
    [visibleEpisodes]
  );

  async function applyAutoStatusIfNeeded(ep: Episode, finished: boolean) {
    if (!authenticated || !prefs.autoStatus || !release) return;
    const total = release.episodes_total || 0;
    if (finished && total > 0 && ep.position >= total && listStatus !== 3) {
      await handleListStatusChange(3, true);
    } else if (listStatus === 0 || listStatus === 2) {
      await handleListStatusChange(1, true);
    }
  }

  function recordHistory(ep: Episode) {
    if (!release || !selectedSourceId || !selectedTypeId) return;
    const activeType = types.find((item) => item.id === selectedTypeId);
    saveLocalHistory({
      releaseId: release.id,
      title: release.title_ru || release.title_original,
      image: release.image,
      sourceId: selectedSourceId,
      typeId: selectedTypeId,
      position: ep.position,
      episodeName: ep.name,
      typeName: activeType?.name,
      updatedAt: Date.now(),
    });
    if (authenticated) {
      void fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          releaseId: release.id,
          sourceId: selectedSourceId,
          position: ep.position,
        }),
      });
    }
    void applyAutoStatusIfNeeded(ep, false);
  }

  function selectEpisode(ep: Episode) {
    setSelectedPosition(ep.position);
    recordHistory(ep);
  }

  async function updateWatched(ep: Episode, nextWatched: boolean) {
    setEpisodes((prev) =>
      prev.map((item) =>
        item.position === ep.position ? { ...item, is_watched: nextWatched } : item
      )
    );
    if (nextWatched) {
      void applyAutoStatusIfNeeded(ep, true);
    }
    if (!authenticated || !selectedSourceId) return;
    try {
      await fetch("/api/episodes/watch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          releaseId,
          sourceId: selectedSourceId,
          position: ep.position,
          watched: nextWatched,
        }),
      });
    } catch {
      // Keep UI optimistic
    }
  }

  async function handleListStatusChange(nextStatus: BookmarkStatus, silent = false) {
    if (!authenticated) {
      if (!silent) {
        setActionMessage(
          locale === "en"
            ? "Sign in on the Profile page to save lists."
            : "Войдите в аккаунт Anixart в разделе «Профиль», чтобы сохранять списки."
        );
      }
      setStatusMenuOpen(false);
      return;
    }
    const prev = listStatus;
    setListStatus(nextStatus);
    setStatusMenuOpen(false);
    if (!silent) setActionMessage(null);
    try {
      const res = await fetch(`/api/release/${releaseId}/list`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, prevStatus: prev }),
      });
      if (!res.ok) throw new Error();
      if (!silent) {
        const meta = getStatusMeta(nextStatus, locale);
        setActionMessage(meta ? meta.label : t(locale, "status.0"));
      }
    } catch {
      setListStatus(prev);
      if (!silent) setActionMessage("Error");
    }
  }

  async function handleToggleFavorite() {
    if (!authenticated) {
      setActionMessage(
        locale === "en"
          ? "Sign in on the Profile page to favorite."
          : "Войдите в аккаунт Anixart в разделе «Профиль», чтобы добавлять в избранное."
      );
      return;
    }
    const next = !isFavorite;
    setIsFavorite(next);
    setFavCount((c) => Math.max(0, c + (next ? 1 : -1)));
    setActionMessage(null);
    try {
      const res = await fetch(`/api/release/${releaseId}/favorite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ favorite: next }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setIsFavorite(!next);
      setFavCount((c) => Math.max(0, c + (next ? -1 : 1)));
    }
  }

  async function handleVote(vote: number) {
    if (!authenticated) {
      setActionMessage(
        locale === "en"
          ? "Sign in on the Profile page to rate."
          : "Войдите в аккаунт Anixart, чтобы ставить оценки."
      );
      return;
    }
    const next = yourVote === vote ? 0 : vote;
    setYourVote(next);
    setVoteOpen(false);
    try {
      await fetch(`/api/release/${releaseId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vote: next }),
      });
    } catch {
      // Ignore transient errors
    }
  }

  if (loading) {
    return (
      <div className="anim-skeleton flex flex-col gap-5" aria-busy="true">
        <div
          className="h-72 w-full rounded-xl border"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
        />
        <div
          className="aspect-video w-full rounded-xl border"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
        />
      </div>
    );
  }

  if (error || !release) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-xl border p-6"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
      >
        <h1 className="text-xl font-bold">{error || "Not found"}</h1>
        <button
          type="button"
          onClick={() => void loadRelease()}
          className="min-h-[44px] rounded-lg px-4 text-sm font-semibold"
          style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
        >
          {t(locale, "home.retry")}
        </button>
      </div>
    );
  }

  const title = release.title_ru || release.title_original;
  const ageLabel = formatAgeRating(release.age_rating);
  const seasonLabel = formatSeason(release.season, locale);
  const isOngoing = release.status?.id === 2 || release.status_id === 2;
  const broadcastShort = isOngoing ? formatBroadcastDay(release.broadcast, locale, "short") : null;
  const broadcastFull = isOngoing ? formatBroadcastDay(release.broadcast, locale, "full") : null;
  const statusBaseLabel = release.status?.name || release.category?.name || "";
  const statusMetricLabel = broadcastShort
    ? `${statusBaseLabel || (locale === "en" ? "Airing" : "Выходит")} · ${broadcastShort}`
    : statusBaseLabel;
  const statusMetricTitle = broadcastFull
    ? `${statusBaseLabel || (locale === "en" ? "Airing" : "Выходит")} ${broadcastFull}`
    : statusBaseLabel;
  const grade = formatGrade(release.grade, locale) || null;
  const gradeColor = getRatingColor(release.grade, false);
  const posterUrl = release.image || "";
  const isHttpUrl = (u?: string): u is string =>
    Boolean(u && /^https?:\/\//i.test(u.trim()));
  const lightboxImages = Array.from(
    new Set(
      [release.image, release.poster, ...(release.screenshot_images || [])].filter(
        isHttpUrl
      )
    )
  );
  const currentStatusMeta = getStatusMeta(listStatus, locale);
  const commentCount = release.comment_count ?? release.comments_count ?? 0;

  const listSegments = [
    { key: "watching", label: t(locale, "status.1"), value: release.watching_count ?? 0, color: "var(--cat-watching)" },
    { key: "plan", label: t(locale, "status.2"), value: release.plan_count ?? 0, color: "var(--cat-plan)" },
    { key: "completed", label: t(locale, "status.3"), value: release.completed_count ?? 0, color: "var(--cat-completed)" },
    { key: "hold", label: t(locale, "status.4"), value: release.hold_on_count ?? 0, color: "var(--cat-hold)" },
    { key: "dropped", label: t(locale, "status.5"), value: release.dropped_count ?? 0, color: "var(--cat-dropped)" },
  ];
  const totalInLists = listSegments.reduce((s, item) => s + item.value, 0);

  const detailRows = [
    release.country ? { label: t(locale, "release.country"), value: release.country } : null,
    seasonLabel || release.year
      ? { label: t(locale, "release.season"), value: [seasonLabel, release.year].filter(Boolean).join(" ") }
      : null,
    release.episodes_released || release.episodes_total
      ? {
          label: t(locale, "release.episodes"),
          value: `${release.episodes_released ?? 0} / ${release.episodes_total || "?"}${
            release.duration ? ` (~${release.duration} ${t(locale, "release.min")})` : ""
          }`,
        }
      : null,
    release.status?.name || release.category?.name
      ? {
          label: t(locale, "release.exit_status"),
          value: [
            release.category?.name,
            release.status?.name
              ? broadcastFull
                ? `${release.status.name} (${broadcastFull})`
                : release.status.name
              : null,
          ]
            .filter(Boolean)
            .join(", "),
        }
      : null,
    release.studio ? { label: t(locale, "release.studio"), value: release.studio } : null,
    release.author ? { label: t(locale, "release.author"), value: release.author } : null,
    release.director ? { label: t(locale, "release.director"), value: release.director } : null,
    release.source ? { label: t(locale, "release.source"), value: release.source } : null,
    release.genres ? { label: t(locale, "release.genres"), value: release.genres } : null,
  ].filter(Boolean) as Array<{ label: string; value: string }>;

  const sortedByNum = [...episodes].sort((a, b) => a.position - b.position);
  const currentSortedIdx = sortedByNum.findIndex((e) => e.position === selectedPosition);
  const hasPrev = currentSortedIdx > 0;
  const hasNext = currentSortedIdx >= 0 && currentSortedIdx < sortedByNum.length - 1;
  const localHist = localHistory.find((h) => h.releaseId === releaseId);

  return (
    <div className="anim-fade-in flex flex-col gap-6 md:gap-8">
      {/* Redesigned Compact Hero Header */}
      <section
        className="relative rounded-2xl border p-4 sm:p-6"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border)",
        }}
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-[220px_1fr] md:gap-7">
          <div className="mx-auto w-[176px] sm:w-[200px] md:mx-0 md:w-full">
            {posterUrl ? (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={t(locale, "release.open_poster")}
                className="pressable group relative block aspect-[2/3] w-full overflow-hidden rounded-xl border hover:opacity-95"
                style={{
                  backgroundColor: "var(--surface-elevated)",
                  borderColor: "var(--border)",
                }}
              >
                <img
                  src={release.image || posterUrl}
                  alt={title}
                  width={220}
                  height={330}
                  fetchPriority="high"
                  loading="eager"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
                <span
                  className="pointer-events-none absolute right-2 bottom-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white opacity-90 transition-opacity group-hover:opacity-100"
                  aria-hidden="true"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M15 3h6v6" />
                    <path d="M9 21H3v-6" />
                    <path d="M21 3l-7 7" />
                    <path d="M3 21l7-7" />
                  </svg>
                </span>
              </button>
            ) : (
              <div
                className="aspect-[2/3] w-full overflow-hidden rounded-xl border"
                style={{
                  backgroundColor: "var(--surface-elevated)",
                  borderColor: "var(--border)",
                }}
              />
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div className="text-center md:text-left">
              <div className="inline-flex flex-wrap items-center justify-center gap-2 md:justify-start">
                <h1 className="text-2xl leading-tight font-bold md:text-3xl">{title}</h1>
                {ageLabel ? (
                  <span
                    className="rounded border px-1.5 py-0.5 text-xs font-semibold"
                    style={{
                      borderColor: "var(--border-control)",
                      color: "var(--text-muted)",
                    }}
                  >
                    {ageLabel}
                  </span>
                ) : null}
              </div>
              {release.title_original && release.title_original !== title ? (
                <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
                  {release.title_original}
                </p>
              ) : null}
            </div>

            {/* 3-Column Metrics Strip */}
            <div
              className="grid grid-cols-3 divide-x rounded-xl border py-2.5 text-center"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--surface-elevated)",
              }}
            >
              <div className="px-2">
                <p
                  className="tabular-nums text-base font-bold sm:text-lg"
                  style={{ color: grade ? gradeColor : "var(--text)" }}
                >
                  {grade ? `${grade} ★` : "?"}
                </p>
                <p className="tabular-nums text-[11px]" style={{ color: "var(--text-muted)" }}>
                  {release.vote_count
                    ? `${formatCompactCount(release.vote_count, locale)} ${t(locale, "release.votes")}`
                    : t(locale, "release.votes")}
                </p>
              </div>
              <div className="px-2" style={{ borderColor: "var(--border)" }}>
                <p className="tabular-nums text-base font-bold sm:text-lg">
                  {release.episodes_released ?? 0}/{release.episodes_total || "?"}
                </p>
                <p className="tabular-nums text-[11px]" style={{ color: "var(--text-muted)" }}>
                  {release.duration
                    ? `${t(locale, "release.ep_short")} ${release.duration} ${t(locale, "release.min")}`
                    : t(locale, "release.ep_short")}
                </p>
              </div>
              <div className="px-2" style={{ borderColor: "var(--border)" }}>
                <p className="truncate text-sm font-bold sm:text-base">
                  {[seasonLabel, release.year].filter(Boolean).join(" ") || "?"}
                </p>
                <p
                  className="truncate text-[11px]"
                  style={{ color: "var(--text-muted)" }}
                  title={statusMetricTitle || undefined}
                >
                  {statusMetricLabel}
                </p>
              </div>
            </div>

            {/* Primary Full-Width Watch CTA */}
            <button
              type="button"
              onClick={() => {
                document
                  .getElementById("player-section")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="pressable inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-base font-semibold hover:opacity-90"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-fg)",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
              <span>
                {localHist
                  ? `${t(locale, "release.continue")} · ${localHist.position} ${t(locale, "release.ep_short")}`
                  : t(locale, "release.watch")}
              </span>
            </button>

            {/* 4-Tile Action Bar */}
            <div className="grid grid-cols-4 gap-2">
              {/* Status Picker Tile */}
              <div ref={statusMenuRef} className="relative">
                <button
                  type="button"
                  aria-expanded={statusMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setStatusMenuOpen((v) => !v)}
                  className="pressable flex min-h-[60px] w-full flex-col items-center justify-center gap-1 rounded-xl border px-1 text-[11px] font-medium"
                  style={{
                    borderColor: currentStatusMeta
                      ? currentStatusMeta.colorVar
                      : "var(--border)",
                    backgroundColor: currentStatusMeta
                      ? currentStatusMeta.bgVar
                      : "var(--surface-elevated)",
                    color: currentStatusMeta
                      ? currentStatusMeta.colorVar
                      : "var(--text)",
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M8.5 12.2l2.3 2.3 4.7-5" />
                  </svg>
                  <span className="truncate max-w-full">
                    {currentStatusMeta
                      ? currentStatusMeta.label
                      : locale === "en"
                        ? "Add"
                        : "В список"}
                  </span>
                </button>

                {statusMenuOpen ? (
                  <div
                    role="menu"
                    className="anim-pop-in absolute top-full left-0 z-30 mt-1.5 w-48 overflow-hidden rounded-xl border shadow-lg"
                    style={{
                      backgroundColor: "var(--surface-elevated)",
                      borderColor: "var(--border-control)",
                    }}
                  >
                    {STATUS_OPTIONS.map((st) => {
                      const meta = getStatusMeta(st, locale)!;
                      const active = listStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          role="menuitem"
                          onClick={() => void handleListStatusChange(st)}
                          className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 text-left text-sm"
                          style={{
                            color: active ? meta.colorVar : "var(--text)",
                            backgroundColor: active ? meta.bgVar : "transparent",
                            fontWeight: active ? 600 : 400,
                          }}
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: meta.colorVar }}
                            aria-hidden="true"
                          />
                          <span>{meta.label}</span>
                        </button>
                      );
                    })}
                    {listStatus !== 0 ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleListStatusChange(0)}
                        className="flex min-h-[44px] w-full items-center border-t px-3.5 text-left text-sm"
                        style={{
                          borderColor: "var(--border)",
                          color: "var(--text-muted)",
                        }}
                      >
                        {t(locale, "status.0")}
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {/* Favorite Tile */}
              <button
                type="button"
                aria-pressed={isFavorite}
                onClick={() => void handleToggleFavorite()}
                className="pressable flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border px-1 text-[11px] font-medium"
                style={{
                  borderColor: isFavorite ? "var(--cat-fav)" : "var(--border)",
                  backgroundColor: isFavorite
                    ? "var(--cat-fav-bg)"
                    : "var(--surface-elevated)",
                  color: isFavorite ? "var(--cat-fav)" : "var(--text)",
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill={isFavorite ? "currentColor" : "none"}
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M6 3h12v18l-6-4-6 4V3z" />
                </svg>
                <span className="tabular-nums truncate max-w-full">
                  {favCount > 0 ? formatCompactCount(favCount, locale) : t(locale, "release.favorite")}
                </span>
              </button>

              {/* Vote Tile */}
              <button
                type="button"
                aria-expanded={voteOpen}
                onClick={() => setVoteOpen((v) => !v)}
                className="pressable flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border px-1 text-[11px] font-medium"
                style={{
                  borderColor: yourVote > 0 ? "var(--accent)" : "var(--border)",
                  backgroundColor: "var(--surface-elevated)",
                  color: yourVote > 0 ? "var(--accent-text)" : "var(--text)",
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill={yourVote > 0 ? "currentColor" : "none"}
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <polygon points="12 2 15 9 22 9.5 16.5 14 18.2 21 12 17.3 5.8 21 7.5 14 2 9.5 9 9 12 2" />
                </svg>
                <span className="tabular-nums truncate max-w-full">
                  {yourVote > 0 ? `${yourVote} / 5` : t(locale, "release.rate")}
                </span>
              </button>

              {/* Comments Jump Tile */}
              <button
                type="button"
                onClick={() => {
                  setForceComments(true);
                  document
                    .getElementById("comments-section")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="pressable flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border px-1 text-[11px] font-medium"
                style={{
                  borderColor: "var(--border)",
                  backgroundColor: "var(--surface-elevated)",
                  color: "var(--text)",
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span className="tabular-nums truncate max-w-full">
                  {commentCount > 0 ? formatCompactCount(commentCount, locale) : t(locale, "release.comments")}
                </span>
              </button>
            </div>

            {voteOpen ? (
              <div
                role="group"
                aria-label={t(locale, "release.rate")}
                className="anim-pop-in flex items-center justify-center gap-2 rounded-xl border p-2 md:justify-start"
                style={{
                  borderColor: "var(--border)",
                  backgroundColor: "var(--surface-elevated)",
                }}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-pressed={yourVote === star}
                    onClick={() => void handleVote(star)}
                    className="tabular-nums min-h-[42px] min-w-[44px] rounded-lg border text-sm font-bold"
                    style={{
                      borderColor: star <= yourVote ? "var(--accent)" : "var(--border-control)",
                      color: star <= yourVote ? "var(--accent-text)" : "var(--text)",
                    }}
                  >
                    {star} ★
                  </button>
                ))}
              </div>
            ) : null}

            {actionMessage ? (
              <p role="status" className="text-xs font-medium" style={{ color: "var(--accent-text)" }}>
                {actionMessage}
              </p>
            ) : null}

            {release.description ? (
              <div className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                <p className={descExpanded ? "" : "line-clamp-3"}>{release.description}</p>
                {release.description.length > 180 ? (
                  <button
                    type="button"
                    onClick={() => setDescExpanded((v) => !v)}
                    className="mt-1 min-h-[32px] text-xs font-semibold"
                    style={{ color: "var(--text)" }}
                  >
                    {descExpanded ? t(locale, "release.collapse") : t(locale, "release.more")}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Player Section */}
      <section id="player-section" aria-labelledby="watch-heading" className="flex scroll-mt-16 flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="watch-heading" className="text-xl font-bold">
            {t(locale, "release.watch_online")}
          </h2>
          {episodes.length > 1 ? (
            <button
              type="button"
              onClick={() => setEpisodeSort((s) => (s === 0 ? 1 : 0))}
              className="min-h-[40px] rounded-lg border px-3 text-xs font-medium sm:text-sm"
              style={{
                borderColor: "var(--border-control)",
                backgroundColor: "var(--surface)",
                color: "var(--text)",
              }}
            >
              {episodeSort === 0 ? t(locale, "release.sort_first") : t(locale, "release.sort_new")}
            </button>
          ) : null}
        </div>

        {types.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="dub-select" className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                {t(locale, "release.dub")}
              </label>
              <select
                id="dub-select"
                value={selectedTypeId ?? ""}
                onChange={(e) => setSelectedTypeId(Number(e.target.value))}
                className="min-h-[44px] rounded-lg border px-3 text-sm font-medium"
                style={{
                  borderColor: "var(--border-control)",
                  backgroundColor: "var(--surface)",
                  color: "var(--text)",
                }}
              >
                {types.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.episodes_count})
                  </option>
                ))}
              </select>
            </div>

            {sources.length > 0 ? (
              <div className="flex flex-col gap-1">
                <label htmlFor="source-select" className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                  {t(locale, "release.player_source")}
                </label>
                <select
                  id="source-select"
                  value={selectedSourceId ?? ""}
                  onChange={(e) => setSelectedSourceId(Number(e.target.value))}
                  className="min-h-[44px] rounded-lg border px-3 text-sm font-medium"
                  style={{
                    borderColor: "var(--border-control)",
                    backgroundColor: "var(--surface)",
                    color: "var(--text)",
                  }}
                >
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.episodes_count})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
        ) : null}

        {epError ? (
          <div role="alert" className="rounded-xl border p-4 text-sm" style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}>
            {epError}
          </div>
        ) : activeEpisode && selectedSourceId ? (
          <VideoPlayer
            releaseId={release.id}
            releaseTitle={title}
            sourceId={selectedSourceId}
            position={activeEpisode.position}
            episodeName={activeEpisode.name}
            poster={release.image}
            fallbackUrl={activeEpisode.url}
            isWatched={Boolean(activeEpisode.is_watched)}
            hasPrev={hasPrev}
            hasNext={hasNext}
            onPrev={() => {
              if (hasPrev) selectEpisode(sortedByNum[currentSortedIdx - 1]);
            }}
            onNext={() => {
              if (hasNext) selectEpisode(sortedByNum[currentSortedIdx + 1]);
            }}
            onToggleWatched={() =>
              void updateWatched(activeEpisode, !activeEpisode.is_watched)
            }
            onAutoWatched={() => void updateWatched(activeEpisode, true)}
          />
        ) : epLoading ? (
          <div
            className="flex aspect-video w-full items-center justify-center rounded-xl border text-sm"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border)",
              color: "var(--text-muted)",
            }}
          >
            {t(locale, "home.loading")}
          </div>
        ) : (
          <div
            className="rounded-xl border p-6 text-center text-sm"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border)",
              color: "var(--text-muted)",
            }}
          >
            {t(locale, "release.no_episodes")}
          </div>
        )}

        {episodes.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold" style={{ color: "var(--text-muted)" }}>
                {t(locale, "release.episodes_count")} ({episodes.length})
              </h3>
              {hasFillerInRange ? (
                <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: "var(--cat-hold)" }}
                    aria-hidden="true"
                  />
                  <span>{t(locale, "release.filler")}</span>
                </span>
              ) : null}
            </div>

            {episodeRanges.length > 0 ? (
              <div
                role="tablist"
                aria-label={t(locale, "release.episode_range")}
                className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5"
              >
                {episodeRanges.map((range, idx) => {
                  const selected = idx === episodeRangeIdx;
                  return (
                    <button
                      key={`${range.start}-${range.end}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setEpisodeRangeIdx(idx)}
                      className="pressable tabular-nums min-h-[38px] shrink-0 rounded-lg border px-3 text-xs font-semibold"
                      style={{
                        borderColor: selected ? "var(--accent)" : "var(--border)",
                        backgroundColor: selected ? "var(--accent)" : "var(--surface)",
                        color: selected ? "var(--accent-fg)" : "var(--text-muted)",
                      }}
                    >
                      {range.label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="grid grid-cols-5 gap-2 sm:grid-cols-7 md:grid-cols-10">
              {visibleEpisodes.map((ep) => {
                const active = ep.position === selectedPosition;
                const watched = Boolean(ep.is_watched);
                const filler = Boolean(ep.is_filler);
                const shortLabel = ep.name
                  ? ep.name.replace(/\s*серия$/i, "").replace(/\s*ep\.?$/i, "").trim()
                  : String(ep.position);
                const tooltip = [
                  ep.name || `${ep.position} ${t(locale, "release.ep_short")}`,
                  watched ? t(locale, "release.watched_badge") : "",
                  filler ? t(locale, "release.filler") : "",
                ]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <button
                    key={ep.position}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectEpisode(ep)}
                    className="pressable tabular-nums relative inline-flex min-h-[44px] items-center justify-center rounded-xl border px-1.5 text-sm font-medium"
                    style={{
                      borderColor: active
                        ? "var(--accent)"
                        : watched
                          ? "var(--cat-watching)"
                          : "var(--border)",
                      backgroundColor: active
                        ? "var(--accent)"
                        : watched
                          ? "var(--cat-watching-bg)"
                          : "var(--surface)",
                      color: active
                        ? "var(--accent-fg)"
                        : watched
                          ? "var(--cat-watching)"
                          : "var(--text)",
                    }}
                    title={tooltip}
                  >
                    <span className="truncate">{shortLabel}</span>
                    {filler ? (
                      <span
                        className="absolute top-1.5 left-1.5 h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: active ? "#fef08a" : "var(--cat-hold)",
                        }}
                        aria-hidden="true"
                      />
                    ) : null}
                    {watched ? (
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className="absolute top-1 right-1"
                        style={{
                          color: active ? "var(--accent-fg)" : "var(--cat-watching)",
                        }}
                      >
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>

      {/* Community List Distribution Bar ("В списках у людей") */}
      {totalInLists > 0 ? (
        <section
          aria-labelledby="in-lists-heading"
          className="flex flex-col gap-3 rounded-xl border p-4 sm:p-5"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--border)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="in-lists-heading" className="text-base font-bold">
              {t(locale, "release.in_lists")}
            </h2>
            <span className="tabular-nums text-sm" style={{ color: "var(--text-muted)" }}>
              {formatCompactCount(totalInLists, locale)}
            </span>
          </div>

          <div className="flex h-3 w-full overflow-hidden rounded-full" role="img" aria-label={t(locale, "release.in_lists")}>
            {listSegments
              .filter((s) => s.value > 0)
              .map((s) => (
                <div
                  key={s.key}
                  style={{
                    width: `${(s.value / totalInLists) * 100}%`,
                    backgroundColor: s.color,
                  }}
                />
              ))}
          </div>

          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3 sm:text-sm">
            {listSegments.map((s) => (
              <li key={s.key} className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: s.color }}
                  aria-hidden="true"
                />
                <span style={{ color: "var(--text-muted)" }}>{s.label}</span>
                <span className="tabular-nums font-semibold" style={{ color: "var(--text)" }}>
                  {formatCompactCount(s.value, locale)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Compact Collapsible Details Accordion (collapsed by default) */}
      {detailRows.length > 0 ? (
        <section
          className="overflow-hidden rounded-xl border"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--border)",
          }}
        >
          <button
            type="button"
            aria-expanded={detailsOpen}
            onClick={() => setDetailsOpen((v) => !v)}
            className="flex min-h-[52px] w-full items-center justify-between px-4 text-left text-base font-bold sm:px-5"
            style={{ color: "var(--text)" }}
          >
            <span>{t(locale, "release.details")}</span>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
              className={`transition-transform duration-200 ${detailsOpen ? "rotate-180" : ""}`}
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>

          {detailsOpen ? (
            <dl
              className="anim-slide-down divide-y border-t"
              style={{ borderColor: "var(--border)" }}
            >
              {detailRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-start justify-between gap-4 px-4 py-3 text-sm sm:px-5"
                >
                  <dt className="shrink-0" style={{ color: "var(--text-muted)" }}>
                    {row.label}
                  </dt>
                  <dd className="text-right font-medium" style={{ color: "var(--text)" }}>
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </section>
      ) : null}

      {/* Lazy Comments Section */}
      <ReleaseComments
        releaseId={release.id}
        initialCount={commentCount}
        forceLoad={forceComments}
      />

      {/* Related & Recommended Rails */}
      {release.related_releases && release.related_releases.length > 0 ? (
        <section aria-labelledby="related-heading" className="flex flex-col gap-3">
          <h2 id="related-heading" className="text-lg font-semibold md:text-xl">
            {t(locale, "release.related")}
          </h2>
          <div className="no-scrollbar -mx-3 flex gap-3 overflow-x-auto px-3 pb-1 md:mx-0 md:gap-4 md:px-0">
            {release.related_releases.map((item) => (
              <div key={item.id} className="w-[136px] shrink-0 sm:w-[162px]">
                <ReleaseCard release={item} />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {release.recommended_releases && release.recommended_releases.length > 0 ? (
        <section aria-labelledby="rec-heading" className="flex flex-col gap-3">
          <h2 id="rec-heading" className="text-lg font-semibold md:text-xl">
            {t(locale, "release.recommended")}
          </h2>
          <div className="no-scrollbar -mx-3 flex gap-3 overflow-x-auto px-3 pb-1 md:mx-0 md:gap-4 md:px-0">
            {release.recommended_releases.map((item) => (
              <div key={item.id} className="w-[136px] shrink-0 sm:w-[162px]">
                <ReleaseCard release={item} />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {lightboxOpen && lightboxImages.length > 0 ? (
        <PosterLightbox
          images={lightboxImages}
          alt={title}
          onClose={() => setLightboxOpen(false)}
        />
      ) : null}
    </div>
  );
}
