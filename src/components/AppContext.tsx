"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Locale } from "@/lib/i18n";
import {
  DEFAULT_CONTENT_FILTERS,
  type ContentFilterPrefs,
} from "@/lib/content-filter";
import type { LocalHistoryEntry, Profile } from "@/lib/types";

export type ThemeMode = "dark" | "oled" | "light";
export type ViewMode = "grid" | "list";
export type PreferredQuality = "1080p" | "720p" | "480p" | "360p";

export interface PlayerPrefs {
  preferredQuality: PreferredQuality;
  autoNext: boolean;
  useProxy: boolean;
  autoStatus: boolean;
}

const DEFAULT_PREFS: PlayerPrefs = {
  preferredQuality: "720p",
  autoNext: true,
  useProxy: true,
  autoStatus: false,
};

const HISTORY_KEY = "anifari-local-history";
const RESUME_KEY = "anifari-resume";
const PREFS_KEY = "anifari-prefs";
const THEME_KEY = "anifari-theme";
const LOCALE_KEY = "anifari-locale";
const VIEW_MODE_KEY = "anifari-view-mode";
const BOOKMARK_SORTS_KEY = "anifari-bookmark-sorts";
const CONTENT_FILTERS_KEY = "anifari-content-filters";

interface AppContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  toggleViewMode: () => void;
  bookmarkSorts: Record<string, number>;
  setBookmarkSort: (tab: string, sort: number) => void;
  resetBookmarkSorts: () => void;
  contextualSearch: string;
  setContextualSearch: (q: string) => void;
  bookmarkTabLabel: string;
  setBookmarkTabLabel: (label: string) => void;
  profile: Profile | null;
  authenticated: boolean;
  authLoading: boolean;
  refreshMe: () => Promise<void>;
  setAuthState: (profile: Profile | null) => void;
  logout: () => Promise<void>;
  prefs: PlayerPrefs;
  updatePrefs: (patch: Partial<PlayerPrefs>) => void;
  contentFilters: ContentFilterPrefs;
  updateContentFilters: (patch: Partial<ContentFilterPrefs>) => void;
  resetContentFilters: () => void;
  localHistory: LocalHistoryEntry[];
  saveLocalHistory: (entry: LocalHistoryEntry) => void;
  removeLocalHistory: (releaseId: number) => void;
  getResumeTime: (releaseId: number, sourceId: number, position: number) => number;
  saveResumeTime: (
    releaseId: number,
    sourceId: number,
    position: number,
    seconds: number
  ) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [locale, setLocaleState] = useState<Locale>("ru");
  const [viewMode, setViewModeState] = useState<ViewMode>("grid");
  const [bookmarkSorts, setBookmarkSortsState] = useState<Record<string, number>>({});
  const [contextualSearch, setContextualSearch] = useState("");
  const [bookmarkTabLabel, setBookmarkTabLabel] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [prefs, setPrefs] = useState<PlayerPrefs>(DEFAULT_PREFS);
  const [contentFilters, setContentFilters] = useState<ContentFilterPrefs>(
    DEFAULT_CONTENT_FILTERS
  );
  const [localHistory, setLocalHistory] = useState<LocalHistoryEntry[]>([]);

  useEffect(() => {
    const currentAttr = document.documentElement.getAttribute("data-theme");
    if (currentAttr === "light" || currentAttr === "dark" || currentAttr === "oled") {
      setThemeState(currentAttr);
    }
    try {
      const savedLocale = window.localStorage.getItem(LOCALE_KEY);
      if (savedLocale === "en" || savedLocale === "ru") {
        setLocaleState(savedLocale);
        document.documentElement.lang = savedLocale;
      }
      const savedView = window.localStorage.getItem(VIEW_MODE_KEY);
      if (savedView === "grid" || savedView === "list") {
        setViewModeState(savedView);
      }
    } catch {
      // Ignore storage errors
    }
    const savedPrefs = readJson<Partial<PlayerPrefs>>(PREFS_KEY, {});
    setPrefs({ ...DEFAULT_PREFS, ...savedPrefs });
    const savedFilters = readJson<Partial<ContentFilterPrefs>>(CONTENT_FILTERS_KEY, {});
    setContentFilters({
      hideDonghua: Boolean(savedFilters.hideDonghua),
      hiddenCategories: Array.isArray(savedFilters.hiddenCategories)
        ? savedFilters.hiddenCategories
        : [],
      hiddenGenres: Array.isArray(savedFilters.hiddenGenres)
        ? savedFilters.hiddenGenres
        : [],
      hiddenListStatuses: Array.isArray(savedFilters.hiddenListStatuses)
        ? savedFilters.hiddenListStatuses
        : [],
    });
    setLocalHistory(readJson<LocalHistoryEntry[]>(HISTORY_KEY, []));
    setBookmarkSortsState(readJson<Record<string, number>>(BOOKMARK_SORTS_KEY, {}));
  }, []);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "oled" : theme === "oled" ? "light" : "dark");
  }, [theme, setTheme]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.documentElement.lang = next;
    try {
      window.localStorage.setItem(LOCALE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setViewMode = useCallback((mode: ViewMode) => {
    setViewModeState(mode);
    try {
      window.localStorage.setItem(VIEW_MODE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleViewMode = useCallback(() => {
    setViewMode(viewMode === "grid" ? "list" : "grid");
  }, [viewMode, setViewMode]);

  const setBookmarkSort = useCallback((tab: string, sort: number) => {
    setBookmarkSortsState((prev) => {
      const next = { ...prev, [tab]: sort };
      try {
        window.localStorage.setItem(BOOKMARK_SORTS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const resetBookmarkSorts = useCallback(() => {
    setBookmarkSortsState({});
    try {
      window.localStorage.removeItem(BOOKMARK_SORTS_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshMe = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          authenticated: boolean;
          profile: Profile | null;
        };
        setProfile(data.authenticated ? data.profile : null);
      } else {
        setProfile(null);
      }
    } catch {
      setProfile(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const setAuthState = useCallback((nextProfile: Profile | null) => {
    setProfile(nextProfile);
    setAuthLoading(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setProfile(null);
    }
  }, []);

  const updatePrefs = useCallback((patch: Partial<PlayerPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const updateContentFilters = useCallback((patch: Partial<ContentFilterPrefs>) => {
    setContentFilters((prev) => {
      const next: ContentFilterPrefs = { ...prev, ...patch };
      try {
        window.localStorage.setItem(CONTENT_FILTERS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const resetContentFilters = useCallback(() => {
    setContentFilters(DEFAULT_CONTENT_FILTERS);
    try {
      window.localStorage.removeItem(CONTENT_FILTERS_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const saveLocalHistory = useCallback((entry: LocalHistoryEntry) => {
    setLocalHistory((prev) => {
      const filtered = prev.filter((item) => item.releaseId !== entry.releaseId);
      const next = [entry, ...filtered].slice(0, 60);
      try {
        window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const removeLocalHistory = useCallback((releaseId: number) => {
    setLocalHistory((prev) => {
      const next = prev.filter((item) => item.releaseId !== releaseId);
      try {
        window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const getResumeTime = useCallback(
    (releaseId: number, sourceId: number, position: number): number => {
      const map = readJson<Record<string, number>>(RESUME_KEY, {});
      const key = `${releaseId}:${sourceId}:${position}`;
      return typeof map[key] === "number" ? map[key] : 0;
    },
    []
  );

  const saveResumeTime = useCallback(
    (releaseId: number, sourceId: number, position: number, seconds: number) => {
      if (typeof window === "undefined") return;
      try {
        const map = readJson<Record<string, number>>(RESUME_KEY, {});
        const key = `${releaseId}:${sourceId}:${position}`;
        if (seconds < 5) {
          delete map[key];
        } else {
          map[key] = Math.floor(seconds);
        }
        const entries = Object.entries(map);
        const trimmed =
          entries.length > 200
            ? Object.fromEntries(entries.slice(entries.length - 200))
            : map;
        window.localStorage.setItem(RESUME_KEY, JSON.stringify(trimmed));
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      toggleTheme,
      setTheme,
      locale,
      setLocale,
      viewMode,
      setViewMode,
      toggleViewMode,
      bookmarkSorts,
      setBookmarkSort,
      resetBookmarkSorts,
      contextualSearch,
      setContextualSearch,
      bookmarkTabLabel,
      setBookmarkTabLabel,
      profile,
      authenticated: Boolean(profile),
      authLoading,
      refreshMe,
      setAuthState,
      logout,
      prefs,
      updatePrefs,
      contentFilters,
      updateContentFilters,
      resetContentFilters,
      localHistory,
      saveLocalHistory,
      removeLocalHistory,
      getResumeTime,
      saveResumeTime,
    }),
    [
      theme,
      toggleTheme,
      setTheme,
      locale,
      setLocale,
      viewMode,
      setViewMode,
      toggleViewMode,
      bookmarkSorts,
      setBookmarkSort,
      resetBookmarkSorts,
      contextualSearch,
      bookmarkTabLabel,
      profile,
      authLoading,
      refreshMe,
      setAuthState,
      logout,
      prefs,
      updatePrefs,
      contentFilters,
      updateContentFilters,
      resetContentFilters,
      localHistory,
      saveLocalHistory,
      removeLocalHistory,
      getResumeTime,
      saveResumeTime,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
