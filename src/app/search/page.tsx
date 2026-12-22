"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppContext";
import {
  ReleaseCard,
  ReleaseCardSkeleton,
  ReleaseListRow,
  ReleaseListRowSkeleton,
} from "@/components/ReleaseCard";
import { appendFilterQueryParams, filterReleases } from "@/lib/content-filter";
import { t } from "@/lib/i18n";
import type { Release, ScheduleResponse } from "@/lib/types";

type ActiveTab = "search" | "schedule" | "filters";

const DAYS: Array<{
  key: keyof Omit<ScheduleResponse, "code">;
  shortRu: string;
  labelRu: string;
  shortEn: string;
  labelEn: string;
}> = [
  { key: "monday", shortRu: "Пн", labelRu: "Понедельник", shortEn: "Mon", labelEn: "Monday" },
  { key: "tuesday", shortRu: "Вт", labelRu: "Вторник", shortEn: "Tue", labelEn: "Tuesday" },
  { key: "wednesday", shortRu: "Ср", labelRu: "Среда", shortEn: "Wed", labelEn: "Wednesday" },
  { key: "thursday", shortRu: "Чт", labelRu: "Четверг", shortEn: "Thu", labelEn: "Thursday" },
  { key: "friday", shortRu: "Пт", labelRu: "Пятница", shortEn: "Fri", labelEn: "Friday" },
  { key: "saturday", shortRu: "Сб", labelRu: "Суббота", shortEn: "Sat", labelEn: "Saturday" },
  { key: "sunday", shortRu: "Вс", labelRu: "Воскресенье", shortEn: "Sun", labelEn: "Sunday" },
];

const POPULAR_GENRES = [
  "экшен",
  "приключения",
  "фэнтези",
  "комедия",
  "драма",
  "романтика",
  "фантастика",
  "детектив",
  "триллер",
  "сёнен",
  "повседневность",
  "психологическое",
];

function getTodayDayKey(): keyof Omit<ScheduleResponse, "code"> {
  const jsDay = new Date().getDay();
  const map: Array<keyof Omit<ScheduleResponse, "code">> = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  return map[jsDay] || "monday";
}

function SearchPageInner() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const { locale, viewMode, setViewMode, setContextualSearch, contentFilters } = useApp();

  const [tab, setTab] = useState<ActiveTab>(initialQuery ? "search" : "schedule");

  // Search state
  const [query, setQuery] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [results, setResults] = useState<Release[]>([]);
  const [searchPage, setSearchPage] = useState(0);
  const [searchHasMore, setSearchHasMore] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Schedule state
  const [schedule, setSchedule] = useState<Omit<ScheduleResponse, "code"> | null>(null);
  const [selectedDay, setSelectedDay] = useState<keyof Omit<ScheduleResponse, "code">>("monday");
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  // Filter state
  const [sort, setSort] = useState("0");
  const [statusId, setStatusId] = useState("");
  const [startYear, setStartYear] = useState("");
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [filterItems, setFilterItems] = useState<Release[]>([]);
  const [filterPage, setFilterPage] = useState(0);
  const [filterHasMore, setFilterHasMore] = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [filterError, setFilterError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDay(getTodayDayKey());
  }, []);

  const runSearch = useCallback(async (q: string, page: number, append: boolean) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setResults([]);
      setSubmittedQuery("");
      setSearchHasMore(false);
      return;
    }
    setSearchLoading(true);
    setSearchError(null);
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(trimmed)}&page=${page}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as {
        items?: Release[];
        hasMore?: boolean;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Search failed");
      setResults((prev) =>
        append ? [...prev, ...(data.items || [])] : data.items || []
      );
      setSubmittedQuery(trimmed);
      setSearchPage(page);
      setSearchHasMore(Boolean(data.hasMore));
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearchLoading(false);
    }
  }, []);

  // Sync URL ?q= when user searches from slim top header
  useEffect(() => {
    const qParam = (searchParams.get("q") || "").trim();
    if (qParam) {
      setTab("search");
      setQuery(qParam);
      setContextualSearch(qParam);
      void runSearch(qParam, 0, false);
    }
  }, [searchParams, runSearch, setContextualSearch]);

  // Debounced search
  useEffect(() => {
    if (tab !== "search") return;
    const trimmed = query.trim();
    if (trimmed === submittedQuery) return;
    if (trimmed.length < 2) {
      if (trimmed.length === 0) {
        setResults([]);
        setSubmittedQuery("");
      }
      return;
    }
    const timer = setTimeout(() => {
      void runSearch(trimmed, 0, false);
    }, 450);
    return () => clearTimeout(timer);
  }, [query, tab, submittedQuery, runSearch]);

  const loadSchedule = useCallback(async () => {
    setScheduleLoading(true);
    setScheduleError(null);
    try {
      const res = await fetch("/api/schedule", { cache: "no-store" });
      const data = (await res.json()) as Omit<ScheduleResponse, "code"> & {
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Failed to load schedule");
      setSchedule(data);
    } catch (err) {
      setScheduleError(
        err instanceof Error ? err.message : "Failed to load schedule"
      );
    } finally {
      setScheduleLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === "schedule" && !schedule && !scheduleLoading) {
      void loadSchedule();
    }
  }, [tab, schedule, scheduleLoading, loadSchedule]);

  const runFilter = useCallback(
    async (page: number, append: boolean) => {
      setFilterLoading(true);
      setFilterError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          sort,
        });
        if (statusId) params.set("status_id", statusId);
        if (startYear) params.set("start_year", startYear);
        if (selectedGenres.length > 0) params.set("genres", selectedGenres.join(","));
        appendFilterQueryParams(params, contentFilters);

        const res = await fetch(`/api/catalog?${params.toString()}`, {
          cache: "no-store",
        });
        const data = (await res.json()) as {
          items?: Release[];
          hasMore?: boolean;
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || "Filter failed");
        setFilterItems((prev) =>
          append ? [...prev, ...(data.items || [])] : data.items || []
        );
        setFilterPage(page);
        setFilterHasMore(Boolean(data.hasMore));
      } catch (err) {
        setFilterError(err instanceof Error ? err.message : "Filter failed");
      } finally {
        setFilterLoading(false);
      }
    },
    [sort, statusId, startYear, selectedGenres, contentFilters.hideDonghua, contentFilters.hiddenListStatuses]
  );

  useEffect(() => {
    if (tab === "filters" && filterItems.length === 0 && !filterLoading && !filterError) {
      void runFilter(0, false);
    }
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  function toggleGenre(genre: string) {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  }

  function renderItems(items: Release[]) {
    if (viewMode === "list") {
      return (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {items.map((item) => (
            <ReleaseListRow key={item.id} release={item} />
          ))}
        </div>
      );
    }
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-5">
        {items.map((item) => (
          <ReleaseCard key={item.id} release={item} />
        ))}
      </div>
    );
  }

  function renderSkeletons() {
    if (viewMode === "list") {
      return (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <ReleaseListRowSkeleton key={idx} />
          ))}
        </div>
      );
    }
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-5">
        {Array.from({ length: 10 }).map((_, idx) => (
          <ReleaseCardSkeleton key={idx} />
        ))}
      </div>
    );
  }

  const visibleResults = filterReleases(results, contentFilters);
  const visibleFilterItems = filterReleases(filterItems, contentFilters);
  const dayList = filterReleases(schedule?.[selectedDay] || [], contentFilters);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="sr-only">{t(locale, "search.heading")}</h1>
        <div
          role="tablist"
          aria-label={t(locale, "search.heading")}
          className="flex flex-wrap gap-2"
        >
          {(
            [
              { id: "schedule", label: t(locale, "search.tab_schedule") },
              { id: "filters", label: t(locale, "search.tab_filters") },
              { id: "search", label: t(locale, "search.tab_search") },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={active}
                aria-controls={`panel-${item.id}`}
                onClick={() => setTab(item.id)}
                className="min-h-[42px] rounded-lg border px-4 text-sm font-medium transition-colors"
                style={{
                  borderColor: active ? "var(--accent)" : "var(--border-control)",
                  backgroundColor: active ? "var(--accent)" : "var(--surface)",
                  color: active ? "var(--accent-fg)" : "var(--text)",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label={t(locale, "options.view_mode")}
          className="inline-flex shrink-0 overflow-hidden rounded-lg border"
          style={{ borderColor: "var(--border-control)" }}
        >
          <button
            type="button"
            aria-label={t(locale, "home.view_grid")}
            aria-pressed={viewMode === "grid"}
            onClick={() => setViewMode("grid")}
            className="inline-flex h-[40px] w-[40px] items-center justify-center"
            style={{
              backgroundColor: viewMode === "grid" ? "var(--accent)" : "var(--surface)",
              color: viewMode === "grid" ? "var(--accent-fg)" : "var(--text)",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
            </svg>
          </button>
          <button
            type="button"
            aria-label={t(locale, "home.view_list")}
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
            className="inline-flex h-[40px] w-[40px] items-center justify-center border-l"
            style={{
              borderColor: "var(--border-control)",
              backgroundColor: viewMode === "list" ? "var(--accent)" : "var(--surface)",
              color: viewMode === "list" ? "var(--accent-fg)" : "var(--text)",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="4" y2="6" />
              <line x1="3" y1="12" x2="4" y2="12" />
              <line x1="3" y1="18" x2="4" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {tab === "search" ? (
        <div role="tabpanel" id="panel-search" aria-labelledby="tab-search" className="flex flex-col gap-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runSearch(query, 0, false);
            }}
            className="flex flex-col gap-2 sm:flex-row sm:items-end"
          >
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor="search-input" className="text-sm font-medium" style={{ color: "var(--text)" }}>
                {t(locale, "search.input_label")}
              </label>
              <input
                id="search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(locale, "search.placeholder")}
                className="min-h-[44px] w-full rounded-lg border px-3.5 text-base"
                style={{
                  borderColor: "var(--border-control)",
                  backgroundColor: "var(--surface)",
                  color: "var(--text)",
                }}
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="min-h-[44px] flex-1 rounded-lg px-5 text-sm font-semibold sm:flex-none"
                style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
              >
                {t(locale, "search.submit")}
              </button>
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setContextualSearch("");
                    setResults([]);
                    setSubmittedQuery("");
                  }}
                  className="min-h-[44px] rounded-lg border px-3.5 text-sm font-medium"
                  style={{ borderColor: "var(--border-control)", color: "var(--text)" }}
                >
                  {t(locale, "search.clear")}
                </button>
              ) : null}
            </div>
          </form>

          {searchError ? (
            <div
              role="alert"
              className="rounded-xl border p-4 text-sm"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
            >
              {searchError}
            </div>
          ) : searchLoading && visibleResults.length === 0 ? (
            renderSkeletons()
          ) : visibleResults.length > 0 ? (
            <>
              {renderItems(visibleResults)}
              {searchHasMore ? (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    disabled={searchLoading}
                    onClick={() => void runSearch(submittedQuery, searchPage + 1, true)}
                    className="min-h-[44px] rounded-lg border px-6 text-sm font-medium disabled:opacity-50"
                    style={{
                      borderColor: "var(--border-control)",
                      backgroundColor: "var(--surface)",
                      color: "var(--text)",
                    }}
                  >
                    {searchLoading ? t(locale, "home.loading") : t(locale, "home.load_more")}
                  </button>
                </div>
              ) : null}
            </>
          ) : submittedQuery ? (
            <div
              className="rounded-xl border p-6 text-center text-sm"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--border)",
                color: "var(--text-muted)",
              }}
            >
              {t(locale, "search.not_found")} ({submittedQuery})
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
              {t(locale, "search.min_chars")}
            </div>
          )}
        </div>
      ) : null}

      {tab === "schedule" ? (
        <div role="tabpanel" id="panel-schedule" aria-labelledby="tab-schedule" className="flex flex-col gap-5">
          <div
            role="group"
            aria-label={locale === "en" ? "Day of week" : "День недели"}
            className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5 sm:mx-0 sm:flex-wrap sm:px-0"
          >
            {DAYS.map((day) => {
              const active = selectedDay === day.key;
              return (
                <button
                  key={day.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedDay(day.key)}
                  className="min-h-[44px] shrink-0 rounded-lg border px-3.5 text-sm font-medium"
                  style={{
                    borderColor: active ? "var(--accent)" : "var(--border-control)",
                    backgroundColor: active ? "var(--accent)" : "var(--surface)",
                    color: active ? "var(--accent-fg)" : "var(--text)",
                  }}
                >
                  <span className="sm:hidden">{locale === "en" ? day.shortEn : day.shortRu}</span>
                  <span className="hidden sm:inline">{locale === "en" ? day.labelEn : day.labelRu}</span>
                </button>
              );
            })}
          </div>

          {scheduleError ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-3 rounded-xl border p-4 text-sm"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
            >
              <span>{scheduleError}</span>
              <button
                type="button"
                onClick={() => void loadSchedule()}
                className="min-h-[44px] rounded-lg px-4 text-sm font-semibold"
                style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
              >
                {t(locale, "home.retry")}
              </button>
            </div>
          ) : scheduleLoading ? (
            renderSkeletons()
          ) : dayList.length === 0 ? (
            <div
              className="rounded-xl border p-6 text-center text-sm"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--border)",
                color: "var(--text-muted)",
              }}
            >
              {t(locale, "search.not_found")}
            </div>
          ) : (
            renderItems(dayList)
          )}
        </div>
      ) : null}

      {tab === "filters" ? (
        <div role="tabpanel" id="panel-filters" aria-labelledby="tab-filters" className="flex flex-col gap-5">
          <div
            className="flex flex-col gap-4 rounded-xl border p-4"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="filter-sort" className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                  {t(locale, "search.sort")}
                </label>
                <select
                  id="filter-sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="min-h-[44px] rounded-lg border px-3 text-sm"
                  style={{
                    borderColor: "var(--border-control)",
                    backgroundColor: "var(--surface-elevated)",
                    color: "var(--text)",
                  }}
                >
                  <option value="0">{t(locale, "home.filter_fresh")}</option>
                  <option value="1">{t(locale, "home.filter_popular")}</option>
                  <option value="2">{t(locale, "home.filter_rating")}</option>
                  <option value="3">{t(locale, "bookmarks.sort_year")}</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="filter-status" className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                  {t(locale, "search.status")}
                </label>
                <select
                  id="filter-status"
                  value={statusId}
                  onChange={(e) => setStatusId(e.target.value)}
                  className="min-h-[44px] rounded-lg border px-3 text-sm"
                  style={{
                    borderColor: "var(--border-control)",
                    backgroundColor: "var(--surface-elevated)",
                    color: "var(--text)",
                  }}
                >
                  <option value="">{t(locale, "search.any")}</option>
                  <option value="2">{t(locale, "home.filter_ongoing")}</option>
                  <option value="1">{t(locale, "home.filter_completed")}</option>
                  <option value="3">{t(locale, "status.soon")}</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="filter-year" className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                  {t(locale, "search.year_from")}
                </label>
                <input
                  id="filter-year"
                  type="number"
                  min={1970}
                  max={2027}
                  value={startYear}
                  onChange={(e) => setStartYear(e.target.value)}
                  placeholder="2020"
                  className="tabular-nums min-h-[44px] rounded-lg border px-3 text-sm"
                  style={{
                    borderColor: "var(--border-control)",
                    backgroundColor: "var(--surface-elevated)",
                    color: "var(--text)",
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                {t(locale, "search.genres")}
              </span>
              <div className="flex flex-wrap gap-2">
                {POPULAR_GENRES.map((genre) => {
                  const active = selectedGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleGenre(genre)}
                      className="min-h-[40px] rounded-lg border px-3 text-xs font-medium"
                      style={{
                        borderColor: active ? "var(--accent)" : "var(--border-control)",
                        backgroundColor: active ? "var(--accent)" : "transparent",
                        color: active ? "var(--accent-fg)" : "var(--text)",
                      }}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void runFilter(0, false)}
                className="min-h-[44px] rounded-lg px-5 text-sm font-semibold"
                style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
              >
                {t(locale, "search.apply")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSort("0");
                  setStatusId("");
                  setStartYear("");
                  setSelectedGenres([]);
                }}
                className="min-h-[44px] rounded-lg border px-4 text-sm font-medium"
                style={{ borderColor: "var(--border-control)", color: "var(--text)" }}
              >
                {t(locale, "search.reset")}
              </button>
            </div>
          </div>

          {filterError ? (
            <div role="alert" className="rounded-xl border p-4 text-sm" style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}>
              {filterError}
            </div>
          ) : filterLoading && visibleFilterItems.length === 0 ? (
            renderSkeletons()
          ) : visibleFilterItems.length === 0 ? (
            <div className="rounded-xl border p-6 text-center text-sm" style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)", color: "var(--text-muted)" }}>
              {t(locale, "search.not_found")}
            </div>
          ) : (
            <>
              {renderItems(visibleFilterItems)}
              {filterHasMore ? (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    disabled={filterLoading}
                    onClick={() => void runFilter(filterPage + 1, true)}
                    className="min-h-[44px] rounded-lg border px-6 text-sm font-medium disabled:opacity-50"
                    style={{
                      borderColor: "var(--border-control)",
                      backgroundColor: "var(--surface)",
                      color: "var(--text)",
                    }}
                  >
                    {filterLoading ? t(locale, "home.loading") : t(locale, "home.load_more")}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function SearchPage() {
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
      <SearchPageInner />
    </Suspense>
  );
}
