"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppContext";
import {
  ReleaseCard,
  ReleaseCardSkeleton,
  ReleaseListRow,
  ReleaseListRowSkeleton,
} from "@/components/ReleaseCard";
import { formatRelativeTime, t, type TranslationKey } from "@/lib/i18n";
import type { Release } from "@/lib/types";

interface TabDef {
  id: TabId;
  labelKey: TranslationKey;
  colorVar: string;
  bgVar: string;
}

type TabId =
  | "history"
  | "favorites"
  | "watching"
  | "plan"
  | "completed"
  | "hold_on"
  | "dropped";

const TABS: TabDef[] = [
  { id: "history", labelKey: "status.history", colorVar: "var(--text)", bgVar: "var(--surface-elevated)" },
  { id: "favorites", labelKey: "status.favorites", colorVar: "var(--cat-fav)", bgVar: "var(--cat-fav-bg)" },
  { id: "watching", labelKey: "status.1", colorVar: "var(--cat-watching)", bgVar: "var(--cat-watching-bg)" },
  { id: "plan", labelKey: "status.2", colorVar: "var(--cat-plan)", bgVar: "var(--cat-plan-bg)" },
  { id: "completed", labelKey: "status.3", colorVar: "var(--cat-completed)", bgVar: "var(--cat-completed-bg)" },
  { id: "hold_on", labelKey: "status.4", colorVar: "var(--cat-hold)", bgVar: "var(--cat-hold-bg)" },
  { id: "dropped", labelKey: "status.5", colorVar: "var(--cat-dropped)", bgVar: "var(--cat-dropped-bg)" },
];

const SORT_GROUPS: Array<{
  key: string;
  labelKey: TranslationKey;
  descId: number;
  ascId: number;
}> = [
  { key: "added", labelKey: "bookmarks.sort_added", descId: 1, ascId: 2 },
  { key: "year", labelKey: "bookmarks.sort_year", descId: 3, ascId: 4 },
  { key: "alpha", labelKey: "bookmarks.sort_alpha", descId: 5, ascId: 6 },
  { key: "rating", labelKey: "bookmarks.sort_rating", descId: 7, ascId: 8 },
];

function getSortMeta(sortId: number) {
  for (const g of SORT_GROUPS) {
    if (sortId === g.descId) return { group: g, asc: false };
    if (sortId === g.ascId) return { group: g, asc: true };
  }
  return { group: SORT_GROUPS[0], asc: false };
}

function BookmarksPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    locale,
    authenticated,
    authLoading,
    viewMode,
    setViewMode,
    bookmarkSorts,
    setBookmarkSort,
    contextualSearch,
    setContextualSearch,
    setBookmarkTabLabel,
    localHistory,
    removeLocalHistory,
  } = useApp();

  const initialTabParam = searchParams.get("tab") as TabId | null;
  const validInitialTab: TabId =
    initialTabParam && TABS.some((item) => item.id === initialTabParam)
      ? initialTabParam
      : "watching";

  const [tab, setTab] = useState<TabId>(validInitialTab);
  const [items, setItems] = useState<Release[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [randomLoading, setRandomLoading] = useState(false);

  // Sort menu
  const [sortOpen, setSortOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement | null>(null);

  // Filter panel
  const [filterOpen, setFilterOpen] = useState(false);
  const [announceFilter, setAnnounceFilter] = useState<string>("");
  const [genreFilter, setGenreFilter] = useState<string>("");
  const [minRating, setMinRating] = useState<number>(0);

  // Debounced contextual search
  const [debouncedQuery, setDebouncedQuery] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(contextualSearch.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [contextualSearch]);

  // Sync active tab name into top header placeholder
  const currentTabDef = TABS.find((item) => item.id === tab) || TABS[2];
  useEffect(() => {
    setBookmarkTabLabel(t(locale, currentTabDef.labelKey));
    return () => setBookmarkTabLabel("");
  }, [currentTabDef, locale, setBookmarkTabLabel]);

  // Sync ?tab= changes
  useEffect(() => {
    const qTab = searchParams.get("tab") as TabId | null;
    if (qTab && TABS.some((item) => item.id === qTab)) {
      setTab(qTab);
    }
  }, [searchParams]);

  // Close sort menu on Escape / outside click
  useEffect(() => {
    if (!sortOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSortOpen(false);
    }
    function onClick(e: MouseEvent) {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [sortOpen]);

  const activeSort = bookmarkSorts[tab] ?? 1;
  const sortMeta = getSortMeta(activeSort);

  const loadTab = useCallback(
    async (
      nextTab: TabId,
      nextPage: number,
      append: boolean,
      sortId: number,
      announce: string,
      query: string
    ) => {
      if (!authenticated) return;
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          tab: nextTab,
          page: String(nextPage),
          sort: String(sortId),
        });
        if (announce) params.set("filter_announce", announce);
        if (query) params.set("q", query);

        const res = await fetch(`/api/bookmarks?${params.toString()}`, {
          cache: "no-store",
        });
        const data = (await res.json()) as {
          items?: Release[];
          totalCount?: number;
          hasMore?: boolean;
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || "Failed to load bookmarks");
        const fetched = data.items || [];
        setItems((prev) => (append ? [...prev, ...fetched] : fetched));
        setTotalCount(data.totalCount ?? fetched.length);
        setPage(nextPage);
        setHasMore(Boolean(data.hasMore));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading bookmarks");
      } finally {
        setLoading(false);
      }
    },
    [authenticated]
  );

  useEffect(() => {
    if (!authLoading && authenticated) {
      void loadTab(tab, 0, false, activeSort, announceFilter, debouncedQuery);
    }
  }, [tab, authenticated, authLoading, activeSort, announceFilter, debouncedQuery, loadTab]);

  // Available genres from loaded items for instant client filtering
  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.genres) {
        for (const g of item.genres.split(",")) {
          const clean = g.trim().toLowerCase();
          if (clean) set.add(clean);
        }
      }
    }
    return [...set].slice(0, 14);
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (minRating > 0 && (item.grade ?? 0) < minRating) return false;
      if (genreFilter && !(item.genres || "").toLowerCase().includes(genreFilter)) {
        return false;
      }
      return true;
    });
  }, [items, minRating, genreFilter]);

  const filteredLocalHistory = useMemo(() => {
    const q = debouncedQuery.toLowerCase();
    if (!q) return localHistory;
    return localHistory.filter((entry) => entry.title.toLowerCase().includes(q));
  }, [localHistory, debouncedQuery]);

  async function handleRandomFromTab() {
    setRandomLoading(true);
    try {
      if (tab === "history") {
        const pool = authenticated ? filteredItems.map((i) => i.id) : filteredLocalHistory.map((h) => h.releaseId);
        if (pool.length > 0) {
          const pick = pool[Math.floor(Math.random() * pool.length)];
          router.push(`/release/${pick}`);
        }
        return;
      }
      if (authenticated) {
        const res = await fetch(`/api/random?tab=${encodeURIComponent(tab)}`, {
          cache: "no-store",
        });
        const data = (await res.json()) as { release?: Release };
        if (data.release?.id) {
          router.push(`/release/${data.release.id}`);
          return;
        }
      }
      if (filteredItems.length > 0) {
        const pick = filteredItems[Math.floor(Math.random() * filteredItems.length)];
        router.push(`/release/${pick.id}`);
      }
    } finally {
      setRandomLoading(false);
    }
  }

  function handleSortSelect(group: (typeof SORT_GROUPS)[number]) {
    const nextSort =
      activeSort === group.descId ? group.ascId : group.descId;
    setBookmarkSort(tab, nextSort);
    setSortOpen(false);
  }

  const activeFilterCount =
    (announceFilter ? 1 : 0) + (genreFilter ? 1 : 0) + (minRating > 0 ? 1 : 0);

  const showGuestHistory = !authLoading && !authenticated && tab === "history";
  const displayCount = showGuestHistory
    ? filteredLocalHistory.length
    : genreFilter || minRating > 0
      ? filteredItems.length
      : totalCount;

  const isHistoryTab = tab === "history";

  return (
    <div className="flex flex-col gap-4">
      <h1 className="sr-only">{t(locale, "nav.bookmarks")}</h1>

      {/* Colored Category Tabs (no big "Закладки" heading) */}
      <div
        role="tablist"
        aria-label={t(locale, "nav.bookmarks")}
        className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto border-b px-3 pb-2.5 sm:mx-0 sm:flex-wrap sm:px-0"
        style={{ borderColor: "var(--border)" }}
      >
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTab(item.id);
                setGenreFilter("");
                setMinRating(0);
              }}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors"
              style={{
                borderColor: active ? item.colorVar : "var(--border)",
                backgroundColor: active ? item.bgVar : "var(--surface)",
                color: active ? item.colorVar : "var(--text)",
              }}
            >
              {item.id !== "history" ? (
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: item.colorVar }}
                  aria-hidden="true"
                />
              ) : null}
              <span>{t(locale, item.labelKey)}</span>
            </button>
          );
        })}
      </div>

      {/* Toolbar: Total Count | Sort | Filter | View Toggle | Mini Random */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm" style={{ color: "var(--text-muted)" }}>
          {authenticated || showGuestHistory ? (
            <span className="tabular-nums font-medium">
              {displayCount} {t(locale, "bookmarks.total")}
            </span>
          ) : null}
          {debouncedQuery ? (
            <button
              type="button"
              onClick={() => setContextualSearch("")}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs"
              style={{ borderColor: "var(--border)", color: "var(--text)" }}
            >
              <span>
                {t(locale, "bookmarks.search_active")} «{debouncedQuery}»
              </span>
              <span aria-hidden="true">×</span>
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {!isHistoryTab && authenticated ? (
            <>
              {/* Sort Menu */}
              <div ref={sortMenuRef} className="relative">
                <button
                  type="button"
                  aria-expanded={sortOpen}
                  aria-haspopup="menu"
                  onClick={() => setSortOpen((v) => !v)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors sm:text-sm"
                  style={{
                    borderColor: "var(--border-control)",
                    backgroundColor: "var(--surface)",
                    color: "var(--text)",
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <line x1="4" y1="6" x2="20" y2="6" />
                    <line x1="7" y1="12" x2="17" y2="12" />
                    <line x1="10" y1="18" x2="14" y2="18" />
                  </svg>
                  <span>
                    {t(locale, sortMeta.group.labelKey)} {sortMeta.asc ? "↑" : "↓"}
                  </span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>

                {sortOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 z-30 mt-1.5 w-52 overflow-hidden rounded-xl border shadow-lg"
                    style={{
                      backgroundColor: "var(--surface-elevated)",
                      borderColor: "var(--border-control)",
                    }}
                  >
                    {SORT_GROUPS.map((group) => {
                      const isCurrent = sortMeta.group.key === group.key;
                      return (
                        <button
                          key={group.key}
                          type="button"
                          role="menuitem"
                          onClick={() => handleSortSelect(group)}
                          className="flex min-h-[44px] w-full items-center justify-between px-4 text-left text-sm transition-colors hover:opacity-85"
                          style={{
                            color: isCurrent ? currentTabDef.colorVar : "var(--text)",
                            fontWeight: isCurrent ? 600 : 400,
                            backgroundColor: isCurrent ? currentTabDef.bgVar : "transparent",
                          }}
                        >
                          <span>{t(locale, group.labelKey)}</span>
                          <span aria-hidden="true" className="text-xs">
                            {isCurrent ? (sortMeta.asc ? "↑" : "↓") : "›"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              {/* Filter Button */}
              <button
                type="button"
                aria-expanded={filterOpen}
                onClick={() => setFilterOpen((v) => !v)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium sm:text-sm"
                style={{
                  borderColor:
                    filterOpen || activeFilterCount > 0
                      ? currentTabDef.colorVar
                      : "var(--border-control)",
                  backgroundColor:
                    filterOpen || activeFilterCount > 0
                      ? currentTabDef.bgVar
                      : "var(--surface)",
                  color:
                    filterOpen || activeFilterCount > 0
                      ? currentTabDef.colorVar
                      : "var(--text)",
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M3 5h18l-7 8v6l-4-2v-4L3 5z" />
                </svg>
                <span className="hidden sm:inline">{t(locale, "bookmarks.filter")}</span>
                {activeFilterCount > 0 ? (
                  <span className="tabular-nums font-bold">({activeFilterCount})</span>
                ) : null}
              </button>
            </>
          ) : null}

          {!isHistoryTab ? (
            <button
              type="button"
              onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
              aria-label={
                viewMode === "grid" ? t(locale, "home.view_list") : t(locale, "home.view_grid")
              }
              title={
                viewMode === "grid" ? t(locale, "home.view_list") : t(locale, "home.view_grid")
              }
              className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full border"
              style={{
                borderColor: "var(--border-control)",
                backgroundColor: "var(--surface)",
                color: "var(--text)",
              }}
            >
              {viewMode === "grid" ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <line x1="8" y1="6" x2="21" y2="6" />
                  <line x1="8" y1="12" x2="21" y2="12" />
                  <line x1="8" y1="18" x2="21" y2="18" />
                  <line x1="3" y1="6" x2="4" y2="6" />
                  <line x1="3" y1="12" x2="4" y2="12" />
                  <line x1="3" y1="18" x2="4" y2="18" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="3" width="7" height="7" />
                  <rect x="14" y="3" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" />
                  <rect x="14" y="14" width="7" height="7" />
                </svg>
              )}
            </button>
          ) : null}

          {/* Mini Random button */}
          <button
            type="button"
            disabled={randomLoading || (!authenticated && !showGuestHistory)}
            onClick={() => void handleRandomFromTab()}
            aria-label={t(locale, "bookmarks.random_list")}
            title={t(locale, "bookmarks.random_list")}
            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full border transition-opacity disabled:opacity-40"
            style={{
              borderColor: "var(--border-control)",
              backgroundColor: "var(--surface)",
              color: "var(--text)",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true">
              <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
            </svg>
          </button>
        </div>
      </div>

      {/* Collapsible Filter Panel */}
      {filterOpen && !isHistoryTab && authenticated ? (
        <div
          className="flex flex-col gap-3 rounded-xl border p-3.5"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--border)",
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="bm-announce" className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                {t(locale, "bookmarks.filter_announce")}
              </label>
              <select
                id="bm-announce"
                value={announceFilter}
                onChange={(e) => setAnnounceFilter(e.target.value)}
                className="min-h-[42px] rounded-lg border px-3 text-sm"
                style={{
                  borderColor: "var(--border-control)",
                  backgroundColor: "var(--surface-elevated)",
                  color: "var(--text)",
                }}
              >
                <option value="">{t(locale, "bookmarks.filter_all")}</option>
                <option value="1">{t(locale, "bookmarks.filter_no_announce")}</option>
                <option value="2">{t(locale, "bookmarks.filter_only_announce")}</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="bm-rating" className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                {t(locale, "bookmarks.sort_rating")} min
              </label>
              <select
                id="bm-rating"
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="tabular-nums min-h-[42px] rounded-lg border px-3 text-sm"
                style={{
                  borderColor: "var(--border-control)",
                  backgroundColor: "var(--surface-elevated)",
                  color: "var(--text)",
                }}
              >
                <option value={0}>{t(locale, "bookmarks.filter_all")}</option>
                <option value={3}>3.0+</option>
                <option value={3.5}>3.5+</option>
                <option value={4}>4.0+</option>
                <option value={4.5}>4.5+</option>
              </select>
            </div>
          </div>

          {availableGenres.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {availableGenres.map((g) => {
                const active = genreFilter === g;
                return (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGenreFilter(active ? "" : g)}
                    className="min-h-[34px] rounded-md border px-2.5 text-xs font-medium"
                    style={{
                      borderColor: active ? currentTabDef.colorVar : "var(--border)",
                      backgroundColor: active ? currentTabDef.bgVar : "var(--surface-elevated)",
                      color: active ? currentTabDef.colorVar : "var(--text)",
                    }}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          ) : null}

          {activeFilterCount > 0 ? (
            <div>
              <button
                type="button"
                onClick={() => {
                  setAnnounceFilter("");
                  setGenreFilter("");
                  setMinRating(0);
                }}
                className="min-h-[36px] text-xs font-semibold"
                style={{ color: currentTabDef.colorVar }}
              >
                {t(locale, "search.reset")}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Content */}
      {authLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <ReleaseCardSkeleton key={idx} />
          ))}
        </div>
      ) : !authenticated && tab !== "history" ? (
        <div
          className="flex flex-col items-start gap-4 rounded-xl border p-6"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--border)",
          }}
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold">{t(locale, "bookmarks.guest_title")}</h2>
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {t(locale, "bookmarks.guest_desc")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/profile"
              className="inline-flex min-h-[44px] items-center rounded-lg px-5 text-sm font-semibold"
              style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
            >
              {t(locale, "bookmarks.guest_cta")}
            </Link>
            <button
              type="button"
              onClick={() => setTab("history")}
              className="min-h-[44px] rounded-lg border px-4 text-sm font-medium"
              style={{ borderColor: "var(--border-control)", color: "var(--text)" }}
            >
              {t(locale, "bookmarks.local_history")}
            </button>
          </div>
        </div>
      ) : showGuestHistory ? (
        filteredLocalHistory.length === 0 ? (
          <div
            className="rounded-xl border p-6 text-center text-sm"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border)",
              color: "var(--text-muted)",
            }}
          >
            {t(locale, "bookmarks.empty_history")}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {filteredLocalHistory.map((entry) => (
              <ReleaseListRow
                key={entry.releaseId}
                release={{
                  id: entry.releaseId,
                  title_ru: entry.title,
                  title_original: entry.title,
                  image: entry.image,
                }}
                historyMeta={{
                  episodeText: [
                    entry.episodeName || `${entry.position} ${t(locale, "release.ep_short")}`,
                    entry.typeName,
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  timeText: formatRelativeTime(entry.updatedAt, locale),
                }}
                onRemove={() => removeLocalHistory(entry.releaseId)}
              />
            ))}
          </div>
        )
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border p-5 text-sm"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() =>
              void loadTab(tab, 0, false, activeSort, announceFilter, debouncedQuery)
            }
            className="min-h-[44px] rounded-lg px-4 text-sm font-semibold"
            style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
          >
            {t(locale, "home.retry")}
          </button>
        </div>
      ) : loading && items.length === 0 ? (
        viewMode === "list" || isHistoryTab ? (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <ReleaseListRowSkeleton key={idx} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <ReleaseCardSkeleton key={idx} />
            ))}
          </div>
        )
      ) : filteredItems.length === 0 ? (
        <div
          className="rounded-xl border p-6 text-center text-sm"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--border)",
            color: "var(--text-muted)",
          }}
        >
          {isHistoryTab
            ? t(locale, "bookmarks.empty_history")
            : t(locale, "bookmarks.empty_tab")}
        </div>
      ) : (
        <>
          {isHistoryTab ? (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {filteredItems.map((item) => (
                <ReleaseListRow
                  key={item.id}
                  release={item}
                  historyMeta={{
                    episodeText: [
                      item.last_view_episode_name ||
                        (item.last_view_episode?.name ??
                          (item.last_view_episode?.position
                            ? `${item.last_view_episode.position} ${t(locale, "release.ep_short")}`
                            : "")),
                      item.last_view_episode_type_name,
                    ]
                      .filter(Boolean)
                      .join(" · "),
                    timeText: formatRelativeTime(item.last_view_timestamp, locale),
                  }}
                />
              ))}
            </div>
          ) : viewMode === "list" ? (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {filteredItems.map((item) => (
                <ReleaseListRow key={item.id} release={item} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-5">
              {filteredItems.map((item) => (
                <ReleaseCard key={item.id} release={item} />
              ))}
            </div>
          )}

          {hasMore ? (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  void loadTab(
                    tab,
                    page + 1,
                    true,
                    activeSort,
                    announceFilter,
                    debouncedQuery
                  )
                }
                className="min-h-[44px] rounded-lg border px-6 text-sm font-medium disabled:opacity-50"
                style={{
                  borderColor: "var(--border-control)",
                  backgroundColor: "var(--surface)",
                  color: "var(--text)",
                }}
              >
                {loading ? t(locale, "home.loading") : t(locale, "home.load_more")}
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function BookmarksPage() {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <ReleaseCardSkeleton key={idx} />
          ))}
        </div>
      }
    >
      <BookmarksPageInner />
    </Suspense>
  );
}
