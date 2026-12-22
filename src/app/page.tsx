"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppContext";
import {
  ReleaseCard,
  ReleaseCardSkeleton,
  ReleaseListRow,
  ReleaseListRowSkeleton,
} from "@/components/ReleaseCard";
import { appendFilterQueryParams, filterReleases } from "@/lib/content-filter";
import { t, type TranslationKey } from "@/lib/i18n";
import type { InterestingItem, Release } from "@/lib/types";

interface HomePayload {
  interesting: InterestingItem[];
  watching: Release[];
  recommendations: Release[];
  updates: Release[];
  page: number;
  hasMore: boolean;
  error?: string;
}

const FEED_FILTERS: ReadonlyArray<{
  id: string;
  labelKey: TranslationKey;
  sort: number;
  statusId: string;
}> = [
  { id: "fresh", labelKey: "home.filter_fresh", sort: 0, statusId: "" },
  { id: "ongoing", labelKey: "home.filter_ongoing", sort: 0, statusId: "2" },
  { id: "rating", labelKey: "home.filter_rating", sort: 2, statusId: "" },
  { id: "popular", labelKey: "home.filter_popular", sort: 1, statusId: "" },
  { id: "completed", labelKey: "home.filter_completed", sort: 0, statusId: "1" },
];

export default function HomePage() {
  const router = useRouter();
  const { locale, viewMode, setViewMode, contentFilters } = useApp();
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const [activeFilter, setActiveFilter] = useState<string>("fresh");
  const [interesting, setInteresting] = useState<InterestingItem[]>([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [watching, setWatching] = useState<Release[]>([]);
  const [updates, setUpdates] = useState<Release[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [randomLoading, setRandomLoading] = useState(false);

  const loadFeed = useCallback(
    async (filterId: string, nextPage: number, append: boolean) => {
      const f = FEED_FILTERS.find((item) => item.id === filterId) || FEED_FILTERS[0];
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
      }

      try {
        const params = new URLSearchParams({
          page: String(nextPage),
          sort: String(f.sort),
        });
        if (f.statusId) params.set("status_id", f.statusId);
        appendFilterQueryParams(params, contentFilters);

        const res = await fetch(`/api/home?${params.toString()}`, {
          cache: "no-store",
        });
        const data = (await res.json()) as HomePayload;
        if (!res.ok) {
          throw new Error(data.error || "Failed to load home feed");
        }

        if (nextPage === 0) {
          if (data.interesting?.length) setInteresting(data.interesting);
          if (data.watching?.length) setWatching(data.watching);
        }
        setUpdates((prev) =>
          append ? [...prev, ...(data.updates || [])] : data.updates || []
        );
        setPage(nextPage);
        setHasMore(Boolean(data.hasMore));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading data");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [contentFilters.hideDonghua, contentFilters.hiddenListStatuses]
  );

  useEffect(() => {
    void loadFeed(activeFilter, 0, false);
  }, [activeFilter, loadFeed]);

  async function handleRandom() {
    setRandomLoading(true);
    try {
      const res = await fetch("/api/random", { cache: "no-store" });
      const data = (await res.json()) as { release?: Release };
      if (data.release?.id) {
        router.push(`/release/${data.release.id}`);
      }
    } finally {
      setRandomLoading(false);
    }
  }

  const slides = interesting
    .filter((item) => item.image && item.type === 1 && item.action && /^\d+$/.test(item.action))
    .slice(0, 8);
  const visibleWatching = filterReleases(watching, contentFilters);
  const visibleUpdates = filterReleases(updates, contentFilters);

  function scrollToSlide(index: number) {
    const el = carouselRef.current;
    if (!el || slides.length === 0) return;
    const clamped = (index + slides.length) % slides.length;
    el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
    setActiveSlide(clamped);
  }

  function handleCarouselScroll() {
    const el = carouselRef.current;
    if (!el || !el.clientWidth) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeSlide && idx >= 0 && idx < slides.length) {
      setActiveSlide(idx);
    }
  }

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <h1 className="sr-only">
        {t(locale, "home.title")} - {t(locale, "nav.home")}
      </h1>

      {slides.length > 0 ? (
        <section
          aria-label={locale === "en" ? "Featured titles" : "Главные тайтлы"}
          className="relative overflow-hidden rounded-xl border"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "#0D0E11",
          }}
        >
          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto scroll-smooth"
          >
            {slides.map((slide, idx) => (
              <div
                key={slide.id}
                className="relative aspect-[16/9] w-full shrink-0 snap-center sm:aspect-[21/9]"
              >
                {slide.image ? (
                  <img
                    src={slide.image}
                    alt={slide.title}
                    width={1280}
                    height={548}
                    fetchPriority={idx === 0 ? "high" : "auto"}
                    loading={idx === 0 ? "eager" : "lazy"}
                    className="h-full w-full object-cover"
                  />
                ) : null}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(13,14,17,0.92) 0%, rgba(13,14,17,0.68) 54%, rgba(13,14,17,0.22) 100%)",
                  }}
                  aria-hidden="true"
                />
                <div className="absolute inset-0 flex flex-col justify-end p-4 pb-8 sm:p-6 sm:pb-8 md:max-w-[66%] md:p-8">
                  <h2 className="line-clamp-2 text-lg font-bold text-white sm:text-2xl md:text-3xl">
                    {slide.title}
                  </h2>
                  {slide.description ? (
                    <p className="mt-1 line-clamp-2 text-xs text-neutral-200 sm:mt-1.5 sm:text-sm md:text-base">
                      {slide.description}
                    </p>
                  ) : null}
                  <div className="mt-3 sm:mt-4">
                    <Link
                      href={`/release/${slide.action}`}
                      className="inline-flex min-h-[40px] items-center rounded-lg px-4 text-sm font-semibold transition-opacity hover:opacity-90 sm:min-h-[44px] sm:px-5"
                      style={{
                        backgroundColor: "var(--accent)",
                        color: "var(--accent-fg)",
                      }}
                    >
                      {t(locale, "home.open_title")}
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {slides.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => scrollToSlide(activeSlide - 1)}
                aria-label={t(locale, "home.prev_slide")}
                className="absolute top-1/2 left-3 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white transition-colors hover:bg-black/80 sm:flex"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                  <path d="M15 6l-6 6 6 6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => scrollToSlide(activeSlide + 1)}
                aria-label={t(locale, "home.next_slide")}
                className="absolute top-1/2 right-3 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white transition-colors hover:bg-black/80 sm:flex"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
              <div
                className="absolute right-3 bottom-2.5 flex items-center gap-1.5 sm:right-5 sm:bottom-3.5"
                role="tablist"
                aria-label={locale === "en" ? "Featured slides" : "Слайды баннера"}
              >
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={activeSlide === idx}
                    aria-label={`${t(locale, "home.slide")} ${idx + 1}`}
                    onClick={() => scrollToSlide(idx)}
                    className="h-2 rounded-full transition-all"
                    style={{
                      width: activeSlide === idx ? "20px" : "8px",
                      backgroundColor:
                        activeSlide === idx ? "var(--accent)" : "rgba(255,255,255,0.55)",
                    }}
                  />
                ))}
              </div>
            </>
          ) : null}
        </section>
      ) : null}

      {visibleWatching.length > 0 ? (
        <section aria-labelledby="watching-heading" className="flex flex-col gap-3">
          <h2 id="watching-heading" className="text-lg font-semibold md:text-xl">
            {t(locale, "home.watching")}
          </h2>
          <div className="no-scrollbar -mx-3 flex gap-3 overflow-x-auto px-3 pb-1 md:mx-0 md:gap-4 md:px-0">
            {visibleWatching.slice(0, 12).map((item, idx) => (
              <div key={item.id} className="w-[136px] shrink-0 sm:w-[162px]">
                <ReleaseCard release={item} priority={idx < 3 && slides.length === 0} />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="catalog-heading" className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 id="catalog-heading" className="text-lg font-semibold md:text-xl">
            {t(locale, "home.collection")}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRandom}
              disabled={randomLoading}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors hover:opacity-90 disabled:opacity-50 sm:text-sm"
              style={{
                borderColor: "var(--border-control)",
                backgroundColor: "var(--surface)",
                color: "var(--text)",
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true">
                <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
              </svg>
              <span>{randomLoading ? t(locale, "home.random_loading") : t(locale, "home.random")}</span>
            </button>

            <div
              role="group"
              aria-label={t(locale, "options.view_mode")}
              className="inline-flex overflow-hidden rounded-lg border"
              style={{ borderColor: "var(--border-control)" }}
            >
              <button
                type="button"
                aria-label={t(locale, "home.view_grid")}
                aria-pressed={viewMode === "grid"}
                onClick={() => setViewMode("grid")}
                className="inline-flex h-[40px] w-[40px] items-center justify-center transition-colors"
                style={{
                  backgroundColor:
                    viewMode === "grid" ? "var(--accent)" : "var(--surface)",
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
                className="inline-flex h-[40px] w-[40px] items-center justify-center border-l transition-colors"
                style={{
                  borderColor: "var(--border-control)",
                  backgroundColor:
                    viewMode === "list" ? "var(--accent)" : "var(--surface)",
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
        </div>

        <div
          role="group"
          aria-label={locale === "en" ? "Catalog filters" : "Фильтры подборки"}
          className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {FEED_FILTERS.map((f) => {
            const selected = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveFilter(f.id)}
                className="min-h-[40px] shrink-0 rounded-lg border px-3.5 text-sm font-medium transition-colors"
                style={{
                  borderColor: selected ? "var(--accent)" : "var(--border-control)",
                  backgroundColor: selected ? "var(--accent)" : "var(--surface)",
                  color: selected ? "var(--accent-fg)" : "var(--text)",
                }}
              >
                {t(locale, f.labelKey)}
              </button>
            );
          })}
        </div>

        {error ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-3 rounded-xl border p-5"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border)",
            }}
          >
            <p className="text-sm font-medium" style={{ color: "var(--text)" }}>
              {error}
            </p>
            <button
              type="button"
              onClick={() => void loadFeed(activeFilter, 0, false)}
              className="min-h-[44px] rounded-lg px-4 text-sm font-semibold"
              style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
            >
              {t(locale, "home.retry")}
            </button>
          </div>
        ) : loading ? (
          viewMode === "list" ? (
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
        ) : visibleUpdates.length === 0 ? (
          <div
            className="rounded-xl border p-6 text-center text-sm"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border)",
              color: "var(--text-muted)",
            }}
          >
            {t(locale, "home.empty")}
          </div>
        ) : (
          <>
            {viewMode === "list" ? (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {visibleUpdates.map((item) => (
                  <ReleaseListRow key={item.id} release={item} />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-5">
                {visibleUpdates.map((item) => (
                  <ReleaseCard key={item.id} release={item} />
                ))}
              </div>
            )}

            {hasMore ? (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void loadFeed(activeFilter, page + 1, true)}
                  className="min-h-[44px] rounded-lg border px-6 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
                  style={{
                    borderColor: "var(--border-control)",
                    backgroundColor: "var(--surface)",
                    color: "var(--text)",
                  }}
                >
                  {loadingMore ? t(locale, "home.loading") : t(locale, "home.load_more")}
                </button>
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
