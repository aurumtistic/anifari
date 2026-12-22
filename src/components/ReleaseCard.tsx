"use client";

import Link from "next/link";
import { useApp } from "./AppContext";
import {
  formatBroadcastDay,
  formatGrade,
  getRatingColor,
  getStatusMeta,
  t,
} from "@/lib/i18n";
import type { Release } from "@/lib/types";

interface ReleaseCardProps {
  release: Release;
  priority?: boolean;
  subtitle?: string;
}

function FavoriteIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      style={{ color: "var(--cat-fav)" }}
    >
      <path d="M6 3h12v18l-6-4-6 4V3z" />
    </svg>
  );
}

export function ReleaseCard({ release, priority = false, subtitle }: ReleaseCardProps) {
  const { locale } = useApp();
  const title = release.title_ru || release.title_original || `#${release.id}`;
  const released = release.episodes_released ?? 0;
  const total = release.episodes_total;
  const epText =
    released > 0 || total
      ? `${released > 0 ? released : 0}/${total && total > 0 ? total : "?"}`
      : null;
  const grade = formatGrade(release.grade, locale) || null;
  const gradeColor = getRatingColor(release.grade, true);
  const statusMeta = getStatusMeta(release.profile_list_status, locale);

  const isOngoing = release.status?.id === 2 || release.status_id === 2;
  const broadcastShort = isOngoing ? formatBroadcastDay(release.broadcast, locale, "short") : null;
  const statusPart = release.status?.name
    ? broadcastShort
      ? `${release.status.name} (${broadcastShort})`
      : release.status.name
    : broadcastShort;

  const metaLine =
    subtitle ||
    [release.year, statusPart].filter(Boolean).join(" · ") ||
    release.category?.name ||
    "";

  return (
    <Link
      href={`/release/${release.id}`}
      className="cv-auto pressable group flex min-w-0 flex-col gap-1.5 rounded-lg focus-visible:outline-2"
    >
      <div
        className="relative aspect-[2/3] w-full overflow-hidden rounded-lg border"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border)",
        }}
      >
        {release.image ? (
          <img
            src={release.image}
            alt={title}
            width={240}
            height={360}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center p-3 text-center text-xs font-medium"
            style={{ color: "var(--text-muted)" }}
          >
            {title}
          </div>
        )}

        {grade ? (
          <span
            className="tabular-nums absolute top-1.5 left-1.5 rounded px-1.5 py-0.5 text-[11px] font-bold"
            style={{ backgroundColor: "rgba(10, 11, 14, 0.88)", color: gradeColor }}
          >
            {grade}
          </span>
        ) : null}

        {release.is_favorite ? (
          <span
            className="absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded"
            style={{ backgroundColor: "rgba(13, 14, 17, 0.84)" }}
            title={t(locale, "status.favorites")}
          >
            <FavoriteIcon size={13} />
          </span>
        ) : null}

        {epText && !statusMeta ? (
          <span
            className="tabular-nums absolute right-1.5 bottom-1.5 rounded px-1.5 py-0.5 text-[11px] font-medium"
            style={{ backgroundColor: "rgba(13, 14, 17, 0.86)", color: "#F3F4F6" }}
          >
            {epText} {t(locale, "release.ep_short")}
          </span>
        ) : null}

        {statusMeta ? (
          <div
            className="absolute right-0 bottom-0 left-0 flex items-center justify-between gap-1 px-2 py-1 text-[11px] font-semibold"
            style={{
              backgroundColor: statusMeta.badgeBgVar,
              color: statusMeta.badgeFgVar,
            }}
          >
            <span className="truncate">{statusMeta.label}</span>
            {epText ? <span className="tabular-nums shrink-0 opacity-90">{epText}</span> : null}
          </div>
        ) : null}
      </div>

      <div className="min-w-0 px-0.5">
        <p
          className="line-clamp-2 text-sm leading-snug font-medium group-hover:underline"
          style={{ color: "var(--text)" }}
        >
          {title}
        </p>
        {metaLine ? (
          <p className="mt-0.5 truncate text-xs" style={{ color: "var(--text-muted)" }}>
            {metaLine}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

interface ReleaseListRowProps {
  release: Release;
  priority?: boolean;
  historyMeta?: {
    episodeText: string;
    timeText?: string;
  };
  onRemove?: () => void;
}

export function ReleaseListRow({
  release,
  priority = false,
  historyMeta,
  onRemove,
}: ReleaseListRowProps) {
  const { locale } = useApp();
  const title = release.title_ru || release.title_original || `#${release.id}`;
  const released = release.episodes_released ?? 0;
  const total = release.episodes_total;
  const epLabel =
    released > 0 || total
      ? total && released > 0 && released < total
        ? `${released} / ${total} ${t(locale, "release.ep_short")}`
        : `${total || released} ${t(locale, "release.ep_short")}`
      : null;
  const grade = formatGrade(release.grade, locale) || null;
  const gradeColor = getRatingColor(release.grade, false);
  const statusMeta = getStatusMeta(release.profile_list_status, locale);
  const isAnnounce = release.status_id === 3 || release.status?.id === 3;

  return (
    <div
      className="cv-auto group flex items-start gap-3 rounded-xl border p-2.5 transition-colors sm:gap-3.5 sm:p-3"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--border)",
      }}
    >
      <Link
        href={`/release/${release.id}`}
        className="relative aspect-[2/3] w-[88px] shrink-0 overflow-hidden rounded-lg border sm:w-[98px]"
        style={{
          backgroundColor: "var(--surface-elevated)",
          borderColor: "var(--border)",
        }}
      >
        {release.image ? (
          <img
            src={release.image}
            alt={title}
            width={98}
            height={147}
            loading={priority ? "eager" : "lazy"}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
        ) : null}
        {statusMeta ? (
          <span
            className="absolute right-0 bottom-0 left-0 truncate px-1.5 py-0.5 text-center text-[10px] font-semibold"
            style={{
              backgroundColor: statusMeta.badgeBgVar,
              color: statusMeta.badgeFgVar,
            }}
          >
            {statusMeta.label}
          </span>
        ) : null}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/release/${release.id}`}
            className="line-clamp-2 text-sm leading-snug font-semibold hover:underline sm:text-[15px]"
            style={{ color: "var(--text)" }}
          >
            {title}
          </Link>
          {onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`${t(locale, "bookmarks.remove")} ${title}`}
              className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-md border text-xs"
              style={{
                borderColor: "var(--border)",
                color: "var(--text-muted)",
              }}
            >
              ×
            </button>
          ) : null}
        </div>

        <div
          className="tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"
          style={{ color: "var(--text-muted)" }}
        >
          {isAnnounce ? (
            <span
              className="rounded px-1.5 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: "var(--surface-elevated)",
                color: "var(--text)",
              }}
            >
              {t(locale, "status.soon")}
            </span>
          ) : null}
          {epLabel ? <span>{epLabel}</span> : null}
          {epLabel && grade ? <span aria-hidden="true">·</span> : null}
          {grade ? (
            <span className="font-bold" style={{ color: gradeColor }}>
              {grade} ★
            </span>
          ) : null}
          {release.is_favorite ? (
            <span title={t(locale, "status.favorites")}>
              <FavoriteIcon size={13} />
            </span>
          ) : null}
        </div>

        {historyMeta ? (
          <div className="mt-0.5 flex flex-col gap-1 text-xs" style={{ color: "var(--text-muted)" }}>
            <span className="flex items-center gap-1.5" style={{ color: "var(--text)" }}>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
                style={{ color: "var(--accent-text)" }}
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M8.5 12.2l2.3 2.3 4.7-5" />
              </svg>
              <span className="truncate">{historyMeta.episodeText}</span>
            </span>
            {historyMeta.timeText ? (
              <span className="flex items-center gap-1.5">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                  style={{ color: "var(--cat-watching)" }}
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                <span>{historyMeta.timeText}</span>
              </span>
            ) : null}
          </div>
        ) : release.description ? (
          <p
            className="line-clamp-3 text-xs leading-relaxed sm:text-[13px]"
            style={{ color: "var(--text-muted)" }}
          >
            {release.description}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function ReleaseCardSkeleton() {
  return (
    <div className="anim-skeleton flex flex-col gap-2" aria-hidden="true">
      <div
        className="aspect-[2/3] w-full rounded-lg border"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border)",
        }}
      />
      <div
        className="h-4 w-4/5 rounded"
        style={{ backgroundColor: "var(--surface-elevated)" }}
      />
      <div
        className="h-3 w-1/2 rounded"
        style={{ backgroundColor: "var(--surface-elevated)" }}
      />
    </div>
  );
}

export function ReleaseListRowSkeleton() {
  return (
    <div
      className="anim-skeleton flex gap-3 rounded-xl border p-2.5 sm:p-3"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--border)",
      }}
      aria-hidden="true"
    >
      <div
        className="aspect-[2/3] w-[88px] shrink-0 rounded-lg sm:w-[98px]"
        style={{ backgroundColor: "var(--surface-elevated)" }}
      />
      <div className="flex flex-1 flex-col gap-2 py-1">
        <div
          className="h-4 w-3/4 rounded"
          style={{ backgroundColor: "var(--surface-elevated)" }}
        />
        <div
          className="h-3 w-1/3 rounded"
          style={{ backgroundColor: "var(--surface-elevated)" }}
        />
        <div
          className="h-3 w-full rounded"
          style={{ backgroundColor: "var(--surface-elevated)" }}
        />
        <div
          className="h-3 w-5/6 rounded"
          style={{ backgroundColor: "var(--surface-elevated)" }}
        />
      </div>
    </div>
  );
}
