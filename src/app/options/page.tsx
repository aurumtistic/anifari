"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useApp,
  type PreferredQuality,
  type ThemeMode,
  type ViewMode,
} from "@/components/AppContext";
import {
  COMMON_FILTER_GENRES,
  FILTER_CATEGORY_KEYS,
  type FilterCategoryKey,
} from "@/lib/content-filter";
import { getStatusMeta, t, type Locale, type TranslationKey } from "@/lib/i18n";
import type { BookmarkStatus } from "@/lib/types";

const CATEGORY_LABEL_KEYS: Record<FilterCategoryKey, TranslationKey> = {
  adult: "options.cat_adult",
  movies: "options.cat_movies",
  ova: "options.cat_ova",
  specials: "options.cat_specials",
  announces: "options.cat_announces",
};

const LIST_STATUS_ORDER: Array<Exclude<BookmarkStatus, 0>> = [1, 2, 3, 4, 5];

export default function OptionsPage() {
  const {
    theme,
    setTheme,
    locale,
    setLocale,
    viewMode,
    setViewMode,
    profile,
    authenticated,
    prefs,
    updatePrefs,
    contentFilters,
    updateContentFilters,
    resetContentFilters,
    resetBookmarkSorts,
  } = useApp();

  const [resetMessage, setResetMessage] = useState(false);
  const [filtersResetMessage, setFiltersResetMessage] = useState(false);

  function toggleCategory(key: FilterCategoryKey) {
    const exists = contentFilters.hiddenCategories.includes(key);
    updateContentFilters({
      hiddenCategories: exists
        ? contentFilters.hiddenCategories.filter((c) => c !== key)
        : [...contentFilters.hiddenCategories, key],
    });
  }

  function toggleHiddenGenre(match: string) {
    const exists = contentFilters.hiddenGenres.includes(match);
    updateContentFilters({
      hiddenGenres: exists
        ? contentFilters.hiddenGenres.filter((g) => g !== match)
        : [...contentFilters.hiddenGenres, match],
    });
  }

  function toggleHiddenListStatus(status: Exclude<BookmarkStatus, 0>) {
    const exists = contentFilters.hiddenListStatuses.includes(status);
    updateContentFilters({
      hiddenListStatuses: exists
        ? contentFilters.hiddenListStatuses.filter((s) => s !== status)
        : [...contentFilters.hiddenListStatuses, status],
    });
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
        {t(locale, "options.title")}
      </h1>

      {/* Compact Profile Link Card */}
      <Link
        href="/profile"
        className="flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors hover:opacity-95"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div className="flex items-center gap-3">
          {authenticated && profile?.avatar ? (
            <img
              src={profile.avatar}
              alt={profile.login}
              width={48}
              height={48}
              className="h-12 w-12 rounded-full border object-cover"
              style={{ borderColor: "var(--border)" }}
            />
          ) : (
            <div
              className="flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold"
              style={{
                backgroundColor: authenticated ? "var(--accent)" : "var(--surface-elevated)",
                color: authenticated ? "var(--accent-fg)" : "var(--text)",
              }}
            >
              {authenticated && profile ? profile.login.slice(0, 1).toUpperCase() : "?"}
            </div>
          )}
          <div>
            <p className="text-base font-bold">
              {authenticated && profile ? profile.login : t(locale, "options.sign_in_prompt")}
            </p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {authenticated ? t(locale, "options.open_profile") : t(locale, "profile.title")}
            </p>
          </div>
        </div>
        <span aria-hidden="true" className="text-lg" style={{ color: "var(--text-muted)" }}>
          ›
        </span>
      </Link>

      {/* Appearance */}
      <section
        aria-labelledby="appearance-heading"
        className="flex flex-col gap-4 rounded-xl border p-4 sm:p-5"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
      >
        <h2 id="appearance-heading" className="text-base font-bold">
          {t(locale, "options.appearance")}
        </h2>

        <div className="flex flex-col gap-2 border-b pb-4" style={{ borderColor: "var(--border)" }}>
          <span className="text-sm font-medium">{t(locale, "options.view_mode")}</span>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label={t(locale, "options.view_mode")}>
            {(["grid", "list"] as ViewMode[]).map((mode) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setViewMode(mode)}
                  className="min-h-[44px] rounded-lg border px-3 text-sm font-medium transition-colors"
                  style={{
                    borderColor: active ? "var(--accent)" : "var(--border-control)",
                    backgroundColor: active ? "var(--accent)" : "var(--surface-elevated)",
                    color: active ? "var(--accent-fg)" : "var(--text)",
                  }}
                >
                  {mode === "grid" ? t(locale, "home.view_grid") : t(locale, "home.view_list")}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-b pb-4" style={{ borderColor: "var(--border)" }}>
          <span className="text-sm font-medium">{t(locale, "options.theme")}</span>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={t(locale, "options.theme")}>
            {(
              [
                { id: "dark", labelKey: "options.theme_dark" },
                { id: "oled", labelKey: "options.theme_oled" },
                { id: "light", labelKey: "options.theme_light" },
              ] as const
            ).map((opt) => {
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(opt.id as ThemeMode)}
                  className="min-h-[44px] rounded-lg border px-2 text-sm font-medium transition-colors"
                  style={{
                    borderColor: active ? "var(--accent)" : "var(--border-control)",
                    backgroundColor: active ? "var(--accent)" : "var(--surface-elevated)",
                    color: active ? "var(--accent-fg)" : "var(--text)",
                  }}
                >
                  {t(locale, opt.labelKey)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">{t(locale, "options.language")}</span>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label={t(locale, "options.language")}>
            {(
              [
                { id: "ru", label: "Русский" },
                { id: "en", label: "English" },
              ] as Array<{ id: Locale; label: string }>
            ).map((lang) => {
              const active = locale === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLocale(lang.id)}
                  className="min-h-[44px] rounded-lg border px-3 text-sm font-medium transition-colors"
                  style={{
                    borderColor: active ? "var(--accent)" : "var(--border-control)",
                    backgroundColor: active ? "var(--accent)" : "var(--surface-elevated)",
                    color: active ? "var(--accent-fg)" : "var(--text)",
                  }}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Player */}
      <section
        aria-labelledby="player-settings-heading"
        className="flex flex-col gap-4 rounded-xl border p-4 sm:p-5"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
      >
        <h2 id="player-settings-heading" className="text-base font-bold">
          {t(locale, "options.player")}
        </h2>

        <div className="flex items-center justify-between gap-4 border-b pb-3.5" style={{ borderColor: "var(--border)" }}>
          <label htmlFor="pref-quality" className="text-sm font-medium">
            {t(locale, "options.default_quality")}
          </label>
          <select
            id="pref-quality"
            value={prefs.preferredQuality}
            onChange={(e) =>
              updatePrefs({ preferredQuality: e.target.value as PreferredQuality })
            }
            className="tabular-nums min-h-[42px] rounded-lg border px-3 text-sm font-medium"
            style={{
              borderColor: "var(--border-control)",
              backgroundColor: "var(--surface-elevated)",
              color: "var(--text)",
            }}
          >
            <option value="1080p">1080p</option>
            <option value="720p">720p</option>
            <option value="480p">480p</option>
            <option value="360p">360p</option>
          </select>
        </div>

        <label className="flex items-center justify-between gap-4 border-b pb-3.5" style={{ borderColor: "var(--border)" }}>
          <div>
            <span className="block text-sm font-medium">{t(locale, "options.auto_next")}</span>
            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
              {t(locale, "options.auto_next_desc")}
            </span>
          </div>
          <input
            type="checkbox"
            checked={prefs.autoNext}
            onChange={(e) => updatePrefs({ autoNext: e.target.checked })}
            className="h-5 w-5 shrink-0 accent-[#E11D48]"
          />
        </label>

        <label className="flex items-center justify-between gap-4">
          <div>
            <span className="block text-sm font-medium">{t(locale, "options.proxy")}</span>
            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
              {t(locale, "options.proxy_desc")}
            </span>
          </div>
          <input
            type="checkbox"
            checked={prefs.useProxy}
            onChange={(e) => updatePrefs({ useProxy: e.target.checked })}
            className="h-5 w-5 shrink-0 accent-[#E11D48]"
          />
        </label>
      </section>

      {/* Bookmarks Preferences */}
      <section
        aria-labelledby="bm-settings-heading"
        className="flex flex-col gap-4 rounded-xl border p-4 sm:p-5"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
      >
        <h2 id="bm-settings-heading" className="text-base font-bold">
          {t(locale, "options.bookmarks_section")}
        </h2>

        <label className="flex items-center justify-between gap-4 border-b pb-3.5" style={{ borderColor: "var(--border)" }}>
          <div>
            <span className="block text-sm font-medium">{t(locale, "options.auto_status")}</span>
            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
              {t(locale, "options.auto_status_desc")}
            </span>
          </div>
          <input
            type="checkbox"
            checked={prefs.autoStatus}
            onChange={(e) => updatePrefs({ autoStatus: e.target.checked })}
            className="h-5 w-5 shrink-0 accent-[#E11D48]"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              resetBookmarkSorts();
              setResetMessage(true);
              setTimeout(() => setResetMessage(false), 2500);
            }}
            className="min-h-[42px] rounded-lg border px-4 text-sm font-medium"
            style={{ borderColor: "var(--border-control)", color: "var(--text)" }}
          >
            {t(locale, "options.reset_sorts")}
          </button>
          {resetMessage ? (
            <span role="status" className="text-xs font-medium" style={{ color: "var(--cat-watching)" }}>
              {t(locale, "options.sorts_reset_done")}
            </span>
          ) : null}
        </div>
      </section>

      {/* Content Filtering */}
      <section
        aria-labelledby="content-filters-heading"
        className="flex flex-col gap-4 rounded-xl border p-4 sm:p-5"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div className="flex flex-col gap-1">
          <h2 id="content-filters-heading" className="text-base font-bold">
            {t(locale, "options.filters_section")}
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            {t(locale, "options.filters_desc")}
          </p>
        </div>

        <label className="flex items-center justify-between gap-4 border-b pb-3.5" style={{ borderColor: "var(--border)" }}>
          <div>
            <span className="block text-sm font-medium">{t(locale, "options.hide_donghua")}</span>
            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
              {t(locale, "options.hide_donghua_desc")}
            </span>
          </div>
          <input
            type="checkbox"
            checked={contentFilters.hideDonghua}
            onChange={(e) => updateContentFilters({ hideDonghua: e.target.checked })}
            className="h-5 w-5 shrink-0 accent-[#E11D48]"
          />
        </label>

        <div className="flex flex-col gap-2 border-b pb-4" style={{ borderColor: "var(--border)" }}>
          <span className="text-sm font-medium">{t(locale, "options.hidden_categories")}</span>
          <div className="flex flex-wrap gap-2">
            {FILTER_CATEGORY_KEYS.map((key) => {
              const active = contentFilters.hiddenCategories.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleCategory(key)}
                  className="min-h-[40px] rounded-lg border px-3 text-xs font-medium transition-colors"
                  style={{
                    borderColor: active ? "var(--accent)" : "var(--border-control)",
                    backgroundColor: active ? "var(--accent)" : "var(--surface-elevated)",
                    color: active ? "var(--accent-fg)" : "var(--text)",
                  }}
                >
                  {t(locale, CATEGORY_LABEL_KEYS[key])}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-b pb-4" style={{ borderColor: "var(--border)" }}>
          <span className="text-sm font-medium">{t(locale, "options.hidden_genres")}</span>
          <div className="flex flex-wrap gap-2">
            {COMMON_FILTER_GENRES.map((genre) => {
              const active = contentFilters.hiddenGenres.includes(genre.match);
              return (
                <button
                  key={genre.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleHiddenGenre(genre.match)}
                  className="min-h-[38px] rounded-lg border px-3 text-xs font-medium transition-colors"
                  style={{
                    borderColor: active ? "var(--accent)" : "var(--border-control)",
                    backgroundColor: active ? "var(--accent)" : "var(--surface-elevated)",
                    color: active ? "var(--accent-fg)" : "var(--text)",
                  }}
                >
                  {locale === "en" ? genre.en : genre.ru}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-b pb-4" style={{ borderColor: "var(--border)" }}>
          <div>
            <span className="block text-sm font-medium">{t(locale, "options.hidden_lists")}</span>
            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
              {t(locale, "options.hidden_lists_desc")}
            </span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {LIST_STATUS_ORDER.map((status) => {
              const meta = getStatusMeta(status, locale);
              if (!meta) return null;
              const active = contentFilters.hiddenListStatuses.includes(status);
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleHiddenListStatus(status)}
                  className="min-h-[40px] rounded-lg border px-3 text-xs font-semibold transition-colors"
                  style={{
                    borderColor: active ? meta.colorVar : "var(--border-control)",
                    backgroundColor: active ? meta.bgVar : "var(--surface-elevated)",
                    color: active ? meta.colorVar : "var(--text)",
                  }}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              resetContentFilters();
              setFiltersResetMessage(true);
              setTimeout(() => setFiltersResetMessage(false), 2500);
            }}
            className="min-h-[42px] rounded-lg border px-4 text-sm font-medium"
            style={{ borderColor: "var(--border-control)", color: "var(--text)" }}
          >
            {t(locale, "options.reset_filters")}
          </button>
          {filtersResetMessage ? (
            <span role="status" className="text-xs font-medium" style={{ color: "var(--cat-watching)" }}>
              {t(locale, "options.filters_reset_done")}
            </span>
          ) : null}
        </div>
      </section>

      {/* iOS PWA */}
      <section
        aria-labelledby="ios-pwa-heading"
        className="flex flex-col gap-2 rounded-xl border p-4 sm:p-5"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
      >
        <h2 id="ios-pwa-heading" className="text-base font-bold">
          {t(locale, "options.pwa_title")}
        </h2>
        <ol className="list-inside list-decimal space-y-1 text-sm" style={{ color: "var(--text-muted)" }}>
          <li>{t(locale, "options.pwa_step1")}</li>
          <li>{t(locale, "options.pwa_step2")}</li>
          <li>{t(locale, "options.pwa_step3")}</li>
        </ol>
      </section>

      <p className="pb-2 text-center text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
        Anifari v1.2.2
      </p>
    </div>
  );
}
