"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "./AppContext";
import { t, type TranslationKey } from "@/lib/i18n";

interface NavItem {
  href: string;
  labelKey: TranslationKey;
  match: (pathname: string) => boolean;
  icon: (active: boolean) => React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    labelKey: "nav.home",
    match: (p) => p === "/" || p.startsWith("/release/"),
    icon: (active) => (
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="square"
        strokeLinejoin="miter"
        aria-hidden="true"
      >
        <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z" />
      </svg>
    ),
  },
  {
    href: "/search",
    labelKey: "nav.explore",
    match: (p) => p.startsWith("/search"),
    icon: (active) => (
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="square"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <polygon
          points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2"
          fill={active ? "var(--surface)" : "none"}
          stroke={active ? "var(--surface)" : "currentColor"}
          strokeWidth="1.5"
        />
      </svg>
    ),
  },
  {
    href: "/bookmarks",
    labelKey: "nav.bookmarks",
    match: (p) => p.startsWith("/bookmarks"),
    icon: (active) => (
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="square"
        aria-hidden="true"
      >
        <path d="M6 3h12v18l-6-4-6 4V3z" />
      </svg>
    ),
  },
  {
    href: "/options",
    labelKey: "nav.options",
    match: (p) => p.startsWith("/options"),
    icon: () => (
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="square"
        aria-hidden="true"
      >
        <line x1="4" y1="6" x2="20" y2="6" />
        <circle cx="9" cy="6" r="2" fill="var(--surface)" />
        <line x1="4" y1="12" x2="20" y2="12" />
        <circle cx="15" cy="12" r="2" fill="var(--surface)" />
        <line x1="4" y1="18" x2="20" y2="18" />
        <circle cx="10" cy="18" r="2" fill="var(--surface)" />
      </svg>
    ),
  },
];

function BrandMark() {
  return (
    <span
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold tracking-tight"
      style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
      aria-hidden="true"
    >
      A
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const {
    locale,
    authenticated,
    profile,
    contextualSearch,
    setContextualSearch,
    bookmarkTabLabel,
  } = useApp();

  const onBookmarks = pathname.startsWith("/bookmarks");
  const onProfile = pathname.startsWith("/profile");

  const searchPlaceholder =
    onBookmarks && bookmarkTabLabel
      ? `${t(locale, "bookmarks.search_in")} «${bookmarkTabLabel}»`
      : t(locale, "nav.search_placeholder");

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (onBookmarks) return;
    const trimmed = contextualSearch.trim();
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/search");
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <a href="#main-content" className="skip-link">
        {t(locale, "nav.skip")}
      </a>

      <header
        className="nav-glass safe-top sticky top-0 z-40 border-b"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="mx-auto flex h-12 max-w-[1280px] items-center gap-2.5 px-3 md:h-14 md:gap-4 md:px-6">
          <Link
            href="/"
            aria-label="Anifari"
            className="flex min-h-[40px] shrink-0 items-center gap-2 rounded-md pr-1 text-base font-bold tracking-tight transition-opacity hover:opacity-90"
            style={{ color: "var(--text)" }}
          >
            <BrandMark />
            <span className="hidden sm:inline">Anifari</span>
          </Link>

          <nav
            aria-label={locale === "en" ? "Main navigation" : "Основная навигация"}
            className="hidden items-center gap-0.5 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className="inline-flex min-h-[38px] items-center rounded-md px-3 text-sm transition-colors"
                  style={{
                    color: active ? "var(--accent-text)" : "var(--text-muted)",
                    fontWeight: active ? 600 : 500,
                    backgroundColor: active ? "var(--surface-elevated)" : "transparent",
                  }}
                >
                  {t(locale, item.labelKey)}
                </Link>
              );
            })}
          </nav>

          <form
            onSubmit={handleSearchSubmit}
            className="relative flex min-w-0 flex-1 items-center md:ml-auto md:max-w-xs"
            role="search"
          >
            <label htmlFor="header-search-input" className="sr-only">
              {t(locale, "nav.search_label")}
            </label>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="square"
              aria-hidden="true"
              className="pointer-events-none absolute left-3 shrink-0"
              style={{ color: "var(--text-muted)" }}
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4.2-4.2" />
            </svg>
            <input
              id="header-search-input"
              type="search"
              value={contextualSearch}
              onChange={(e) => setContextualSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-9 w-full rounded-full border pr-9 pl-9 text-sm transition-colors"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--surface-elevated)",
                color: "var(--text)",
              }}
            />
            {contextualSearch ? (
              <button
                type="button"
                onClick={() => setContextualSearch("")}
                aria-label={t(locale, "nav.search_clear")}
                className="absolute right-1 inline-flex h-8 w-8 items-center justify-center rounded-full"
                style={{ color: "var(--text-muted)" }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            ) : null}
          </form>

          <Link
            href="/profile"
            aria-label={t(locale, "nav.profile")}
            aria-current={onProfile ? "page" : undefined}
            title={authenticated && profile ? profile.login : t(locale, "nav.profile")}
            className="pressable inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border hover:opacity-90"
            style={{
              borderColor: onProfile ? "var(--accent)" : "var(--border)",
              backgroundColor: onProfile ? "var(--surface-elevated)" : "var(--surface)",
              color: onProfile ? "var(--accent-text)" : "var(--text)",
            }}
          >
            {authenticated && profile?.avatar ? (
              <img
                src={profile.avatar}
                alt={profile.login}
                width={36}
                height={36}
                className="h-9 w-9 rounded-full object-cover"
              />
            ) : authenticated && profile ? (
              <span className="text-sm font-bold">
                {profile.login.slice(0, 1).toUpperCase()}
              </span>
            ) : (
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="square"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
              </svg>
            )}
          </Link>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="main-bottom-space mx-auto w-full max-w-[1280px] flex-1 px-3 pt-3 md:px-6 md:pt-5"
      >
        {children}
      </main>

      <nav
        aria-label={locale === "en" ? "Mobile navigation" : "Мобильная навигация"}
        className="safe-bottom fixed right-0 bottom-0 left-0 z-40 border-t md:hidden"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border)",
        }}
      >
        <div className="grid grid-cols-4 px-1 pt-1 pb-1">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="pressable flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-md px-1 py-1 text-[11px]"
                style={{
                  color: active ? "var(--accent-text)" : "var(--text-muted)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                <span className="relative flex items-center justify-center">
                  {active ? (
                    <span
                      className="absolute -top-2 h-0.5 w-6 rounded-full"
                      style={{ backgroundColor: "var(--accent)" }}
                      aria-hidden="true"
                    />
                  ) : null}
                  {item.icon(active)}
                </span>
                <span className="truncate">{t(locale, item.labelKey)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
