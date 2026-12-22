"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppContext";
import { ReleaseListRow } from "@/components/ReleaseCard";
import {
  formatRelativeTime,
  formatWatchDuration,
  t,
} from "@/lib/i18n";
import type { Profile, Release } from "@/lib/types";

interface QrState {
  key: string;
  secret: string;
  pin: string;
  qrDataUrl: string;
  expiresIn: number;
  pollInterval: number;
}

function StatsDonut({
  segments,
}: {
  segments: Array<{ key: string; label: string; value: number; color: string }>;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;

  if (total === 0) {
    return (
      <svg width="108" height="108" viewBox="0 0 108 108" aria-hidden="true" className="shrink-0">
        <circle
          cx="54"
          cy="54"
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth="18"
        />
      </svg>
    );
  }

  let offset = 0;
  return (
    <svg
      width="108"
      height="108"
      viewBox="0 0 108 108"
      role="img"
      aria-label="List distribution chart"
      className="shrink-0 -rotate-90"
    >
      {segments
        .filter((s) => s.value > 0)
        .map((s) => {
          const length = (s.value / total) * circumference;
          const dashOffset = -offset;
          offset += length;
          return (
            <circle
              key={s.key}
              cx="54"
              cy="54"
              r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth="18"
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={dashOffset}
            />
          );
        })}
    </svg>
  );
}

export default function ProfilePage() {
  const {
    locale,
    profile,
    authenticated,
    authLoading,
    setAuthState,
    logout,
    localHistory,
    removeLocalHistory,
  } = useApp();

  const [authTab, setAuthTab] = useState<"password" | "qr">("password");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [submitLoading, setSubmitLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [qr, setQr] = useState<QrState | null>(null);
  const [qrStatusText, setQrStatusText] = useState<string>("");
  const [qrLoading, setQrLoading] = useState(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [cloudHistory, setCloudHistory] = useState<Release[]>([]);

  function stopPolling() {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }

  useEffect(() => {
    return () => stopPolling();
  }, []);

  useEffect(() => {
    if (!authenticated) {
      setCloudHistory([]);
      return;
    }
    if (profile?.history && profile.history.length > 0) {
      setCloudHistory(profile.history.slice(0, 6));
      return;
    }
    let cancelled = false;
    async function loadHistory() {
      try {
        const res = await fetch("/api/bookmarks?tab=history&page=0", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { items?: Release[] };
        if (!cancelled) setCloudHistory((data.items || []).slice(0, 6));
      } catch {
        // Ignore transient errors
      }
    }
    void loadHistory();
    return () => {
      cancelled = true;
    };
  }, [authenticated, profile]);

  async function handlePasswordSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!login.trim() || !password) {
      setAuthError(locale === "en" ? "Enter login and password." : "Введите логин (или email) и пароль.");
      return;
    }
    setSubmitLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login: login.trim(), password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        profile?: Profile;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.profile) {
        setAuthError(data.error || "Sign in failed.");
        return;
      }
      setAuthState(data.profile);
      setPassword("");
    } catch {
      setAuthError(locale === "en" ? "Network error." : "Ошибка сети при входе.");
    } finally {
      setSubmitLoading(false);
    }
  }

  async function createQrSession() {
    stopPolling();
    setQrLoading(true);
    setAuthError(null);
    setQrStatusText("");
    try {
      const res = await fetch("/api/auth/qr/create", { method: "POST" });
      const data = (await res.json()) as QrState & { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setAuthError(data.error || "QR error");
        return;
      }
      setQr(data);
      setQrStatusText(
        locale === "en"
          ? "Scan the code in the Anixart app and confirm sign in."
          : "Отсканируйте код в приложении Anixart и подтвердите вход."
      );

      pollTimerRef.current = setInterval(async () => {
        try {
          const check = await fetch("/api/auth/qr/status", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ key: data.key, secret: data.secret }),
          });
          const statusData = (await check.json()) as {
            ok?: boolean;
            confirmed?: boolean;
            expired?: boolean;
            declined?: boolean;
            status?: number;
            profile?: Profile;
            error?: string;
          };
          if (!check.ok) {
            stopPolling();
            setAuthError(statusData.error || "QR error");
            return;
          }
          if (statusData.expired) {
            stopPolling();
            setQrStatusText(
              locale === "en"
                ? "QR code expired. Refresh it."
                : "Срок действия QR-кода истёк. Создайте новый."
            );
            return;
          }
          if (statusData.declined) {
            stopPolling();
            setQrStatusText(
              locale === "en" ? "Declined in app." : "Вход отклонён в приложении."
            );
            return;
          }
          if (statusData.status === 1) {
            setQrStatusText(
              locale === "en"
                ? "Scanned. Confirm in the app."
                : "Код отсканирован. Подтвердите вход в приложении."
            );
          }
          if (statusData.confirmed && statusData.profile) {
            stopPolling();
            setQr(null);
            setAuthState(statusData.profile);
          }
        } catch {
          // Keep polling
        }
      }, Math.max(2500, (data.pollInterval || 3) * 1000));
    } catch {
      setAuthError(locale === "en" ? "Network error." : "Ошибка сети при создании QR-кода.");
    } finally {
      setQrLoading(false);
    }
  }

  const statsSegments = profile
    ? [
        { key: "watching", label: t(locale, "status.1"), value: profile.watching_count ?? 0, color: "var(--cat-watching)" },
        { key: "plan", label: t(locale, "status.2"), value: profile.plan_count ?? 0, color: "var(--cat-plan)" },
        { key: "completed", label: t(locale, "status.3"), value: profile.completed_count ?? 0, color: "var(--cat-completed)" },
        { key: "hold_on", label: t(locale, "status.4"), value: profile.hold_on_count ?? 0, color: "var(--cat-hold)" },
        { key: "dropped", label: t(locale, "status.5"), value: profile.dropped_count ?? 0, color: "var(--cat-dropped)" },
      ]
    : [];

  const dynamics = (profile?.watch_dynamics || []).slice(-10);
  const maxDynamics = Math.max(1, ...dynamics.map((d) => d.count));

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
          {t(locale, "profile.title")}
        </h1>
        <Link
          href="/options"
          className="inline-flex min-h-[42px] items-center rounded-lg border px-3.5 text-sm font-medium"
          style={{
            borderColor: "var(--border-control)",
            backgroundColor: "var(--surface)",
            color: "var(--text)",
          }}
        >
          {t(locale, "profile.open_options")}
        </Link>
      </div>

      {authLoading ? (
        <div
          className="h-36 w-full rounded-xl border"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
        />
      ) : authenticated && profile ? (
        <>
          <section
            aria-label={t(locale, "profile.title")}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 sm:p-5"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
          >
            <div className="flex items-center gap-3.5">
              {profile.avatar ? (
                <img
                  src={profile.avatar}
                  alt={profile.login}
                  width={64}
                  height={64}
                  className="h-16 w-16 rounded-full border object-cover"
                  style={{ borderColor: "var(--border)" }}
                />
              ) : (
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-full text-2xl font-bold"
                  style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                >
                  {profile.login.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <h2 className="text-lg font-bold">{profile.login}</h2>
                {profile.status ? (
                  <p className="mt-0.5 text-sm" style={{ color: "var(--text-muted)" }}>
                    {profile.status}
                  </p>
                ) : null}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              className="min-h-[42px] rounded-lg border px-4 text-sm font-medium"
              style={{ borderColor: "var(--border-control)", color: "var(--text)" }}
            >
              {t(locale, "profile.logout")}
            </button>
          </section>

          {/* Statistics Donut + Legend + Preferred Genres */}
          <section
            aria-labelledby="stats-heading"
            className="flex flex-col gap-5 rounded-xl border p-4 sm:p-5"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
          >
            <h2 id="stats-heading" className="text-base font-bold">
              {t(locale, "profile.stats")}
            </h2>

            <div className="flex items-center justify-between gap-4">
              <ul className="flex flex-1 flex-col gap-2 text-sm">
                {statsSegments.map((seg) => (
                  <li key={seg.key} className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: seg.color }}
                      aria-hidden="true"
                    />
                    <span style={{ color: "var(--text-muted)" }}>{seg.label}</span>
                    <span className="tabular-nums font-bold" style={{ color: "var(--text)" }}>
                      {seg.value}
                    </span>
                  </li>
                ))}
              </ul>
              <StatsDonut segments={statsSegments} />
            </div>

            {(profile.preferred_genres?.length ||
              profile.preferred_audiences?.length ||
              profile.preferred_themes?.length) ? (
              <div className="flex flex-col gap-1.5 border-t pt-3.5 text-sm" style={{ borderColor: "var(--border)" }}>
                {profile.preferred_genres && profile.preferred_genres.length > 0 ? (
                  <p>
                    <span className="font-semibold">{t(locale, "profile.genres")}: </span>
                    <span style={{ color: "var(--text-muted)" }}>
                      {profile.preferred_genres
                        .slice(0, 4)
                        .map((g) => `${g.name} ${g.percentage}%`)
                        .join(", ")}
                    </span>
                  </p>
                ) : null}
                {profile.preferred_audiences && profile.preferred_audiences.length > 0 ? (
                  <p>
                    <span className="font-semibold">{t(locale, "profile.audience")}: </span>
                    <span style={{ color: "var(--text-muted)" }}>
                      {profile.preferred_audiences
                        .slice(0, 3)
                        .map((g) => `${g.name} ${g.percentage}%`)
                        .join(", ")}
                    </span>
                  </p>
                ) : null}
                {profile.preferred_themes && profile.preferred_themes.length > 0 ? (
                  <p>
                    <span className="font-semibold">{t(locale, "profile.themes")}: </span>
                    <span style={{ color: "var(--text-muted)" }}>
                      {profile.preferred_themes
                        .slice(0, 3)
                        .map((g) => `${g.name} ${g.percentage}%`)
                        .join(", ")}
                    </span>
                  </p>
                ) : null}
              </div>
            ) : null}

            {(typeof profile.watched_episode_count === "number" ||
              typeof profile.watched_time === "number") ? (
              <div
                className="flex flex-wrap gap-x-6 gap-y-2 border-t pt-3.5 text-sm"
                style={{ borderColor: "var(--border)" }}
              >
                {typeof profile.watched_episode_count === "number" ? (
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>
                      {t(locale, "profile.watched_episodes")}:{" "}
                    </span>
                    <span className="tabular-nums font-bold">
                      {profile.watched_episode_count.toLocaleString(
                        locale === "ru" ? "ru-RU" : "en-US"
                      )}
                    </span>
                  </div>
                ) : null}
                {typeof profile.watched_time === "number" && profile.watched_time > 0 ? (
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>
                      {t(locale, "profile.watched_time")}:{" "}
                    </span>
                    <span className="tabular-nums font-bold">
                      {formatWatchDuration(profile.watched_time, locale)}
                    </span>
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>

          {/* Watch Dynamics Bar Chart */}
          {dynamics.length > 0 ? (
            <section
              aria-labelledby="dynamics-heading"
              className="flex flex-col gap-4 rounded-xl border p-4 sm:p-5"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
            >
              <h2 id="dynamics-heading" className="text-base font-bold">
                {t(locale, "profile.dynamics")}
              </h2>
              <div className="flex h-36 items-end justify-between gap-1.5 pt-4 sm:gap-2">
                {dynamics.map((item) => {
                  const pct = Math.max(8, Math.round((item.count / maxDynamics) * 100));
                  const dateObj = item.timestamp
                    ? new Date(
                        item.timestamp > 10_000_000_000
                          ? item.timestamp
                          : item.timestamp * 1000
                      )
                    : null;
                  const label = dateObj
                    ? `${String(dateObj.getDate()).padStart(2, "0")}.${String(
                        dateObj.getMonth() + 1
                      ).padStart(2, "0")}`
                    : String(item.day);
                  return (
                    <div
                      key={item.id || label}
                      className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                    >
                      <span
                        className="tabular-nums text-[11px] font-medium"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {item.count}
                      </span>
                      <div
                        className="w-full max-w-[26px] rounded-t-md"
                        style={{
                          height: `${item.count === 0 ? 6 : pct}%`,
                          backgroundColor:
                            item.count > 0 ? "var(--text)" : "var(--surface-elevated)",
                        }}
                      />
                      <span
                        className="tabular-nums mt-1 text-[10px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}
        </>
      ) : (
        <section
          aria-label={t(locale, "profile.login_title")}
          className="flex flex-col gap-4 rounded-xl border p-5"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
        >
          <div>
            <h2 className="text-lg font-bold">{t(locale, "profile.login_title")}</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
              {t(locale, "profile.login_note")}
            </p>
          </div>

          <div role="tablist" aria-label={t(locale, "profile.login_title")} className="flex gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={authTab === "password"}
              onClick={() => {
                stopPolling();
                setAuthTab("password");
                setAuthError(null);
              }}
              className="min-h-[42px] rounded-lg border px-4 text-sm font-medium"
              style={{
                borderColor:
                  authTab === "password" ? "var(--accent)" : "var(--border-control)",
                backgroundColor:
                  authTab === "password" ? "var(--accent)" : "transparent",
                color: authTab === "password" ? "var(--accent-fg)" : "var(--text)",
              }}
            >
              {t(locale, "profile.tab_password")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authTab === "qr"}
              onClick={() => {
                setAuthTab("qr");
                setAuthError(null);
                if (!qr) void createQrSession();
              }}
              className="min-h-[42px] rounded-lg border px-4 text-sm font-medium"
              style={{
                borderColor:
                  authTab === "qr" ? "var(--accent)" : "var(--border-control)",
                backgroundColor: authTab === "qr" ? "var(--accent)" : "transparent",
                color: authTab === "qr" ? "var(--accent-fg)" : "var(--text)",
              }}
            >
              {t(locale, "profile.tab_qr")}
            </button>
          </div>

          {authError ? (
            <div
              role="alert"
              className="rounded-lg border px-3.5 py-2.5 text-sm font-medium"
              style={{
                borderColor: "var(--accent)",
                backgroundColor: "var(--surface-elevated)",
                color: "var(--accent-text)",
              }}
            >
              {authError}
            </div>
          ) : null}

          {authTab === "password" ? (
            <form onSubmit={handlePasswordSignIn} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="login-field" className="text-sm font-medium">
                  {t(locale, "profile.login_field")}
                </label>
                <input
                  id="login-field"
                  type="text"
                  autoComplete="username"
                  required
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  className="min-h-[44px] rounded-lg border px-3.5 text-base"
                  style={{
                    borderColor: "var(--border-control)",
                    backgroundColor: "var(--surface-elevated)",
                    color: "var(--text)",
                  }}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="password-field" className="text-sm font-medium">
                  {t(locale, "profile.password_field")}
                </label>
                <input
                  id="password-field"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[44px] rounded-lg border px-3.5 text-base"
                  style={{
                    borderColor: "var(--border-control)",
                    backgroundColor: "var(--surface-elevated)",
                    color: "var(--text)",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={submitLoading}
                className="min-h-[44px] rounded-lg px-5 text-sm font-semibold disabled:opacity-50"
                style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
              >
                {submitLoading ? t(locale, "profile.signing_in") : t(locale, "profile.sign_in")}
              </button>
            </form>
          ) : (
            <div className="flex flex-col items-center gap-4 py-2 text-center">
              {qrLoading ? (
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                  {t(locale, "home.loading")}
                </p>
              ) : qr?.qrDataUrl ? (
                <>
                  <img
                    src={qr.qrDataUrl}
                    alt="QR"
                    width={220}
                    height={220}
                    className="h-[220px] w-[220px] rounded-xl border bg-white p-2"
                    style={{ borderColor: "var(--border)" }}
                  />
                  {qr.pin ? (
                    <p className="tabular-nums text-base font-bold">
                      PIN: {qr.pin}
                    </p>
                  ) : null}
                  {qrStatusText ? (
                    <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                      {qrStatusText}
                    </p>
                  ) : null}
                </>
              ) : null}

              <button
                type="button"
                onClick={() => void createQrSession()}
                className="min-h-[42px] rounded-lg border px-4 text-sm font-medium"
                style={{ borderColor: "var(--border-control)", color: "var(--text)" }}
              >
                {t(locale, "profile.refresh_qr")}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Watch History directly inside Profile */}
      <section aria-labelledby="profile-history-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="profile-history-heading" className="text-lg font-bold">
            {t(locale, "profile.history")}
          </h2>
          <Link
            href="/bookmarks?tab=history"
            className="text-sm font-medium"
            style={{ color: "var(--accent-text)" }}
          >
            {t(locale, "profile.show_all_history")}
          </Link>
        </div>

        {authenticated && cloudHistory.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {cloudHistory.map((item) => (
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
        ) : localHistory.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {localHistory.slice(0, 6).map((entry) => (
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
        ) : (
          <div
            className="rounded-xl border p-5 text-center text-sm"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border)",
              color: "var(--text-muted)",
            }}
          >
            {t(locale, "bookmarks.empty_history")}
          </div>
        )}
      </section>
    </div>
  );
}
