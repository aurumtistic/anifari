"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "./AppContext";
import { formatRelativeTime, t } from "@/lib/i18n";
import type { ReleaseComment } from "@/lib/types";

interface ReleaseCommentsProps {
  releaseId: number;
  initialCount?: number;
  forceLoad?: boolean;
}

function CommentItem({
  releaseId,
  comment,
  authenticated,
}: {
  releaseId: number;
  comment: ReleaseComment;
  authenticated: boolean;
}) {
  const { locale } = useApp();
  const [revealed, setRevealed] = useState(!comment.is_spoiler);
  const [vote, setVote] = useState<number>(comment.vote ?? 0);
  const [score, setScore] = useState<number>(comment.likes_count ?? comment.vote_count ?? 0);
  const [repliesOpen, setRepliesOpen] = useState(false);
  const [repliesLoading, setRepliesLoading] = useState(false);
  const [replies, setReplies] = useState<ReleaseComment[]>([]);

  const author = comment.profile?.login || "User";
  const timeText = formatRelativeTime(comment.timestamp, locale);

  async function handleVote(nextVote: 1 | 2) {
    if (!authenticated) return;
    const prevVote = vote;
    const prevScore = score;
    const target = vote === nextVote ? 0 : nextVote;
    setVote(target);
    const delta =
      (target === 2 ? 1 : target === 1 ? -1 : 0) -
      (prevVote === 2 ? 1 : prevVote === 1 ? -1 : 0);
    setScore(prevScore + delta);
    try {
      const res = await fetch(`/api/release/${releaseId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId: comment.id, vote: target }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setVote(prevVote);
      setScore(prevScore);
    }
  }

  async function toggleReplies() {
    if (repliesOpen) {
      setRepliesOpen(false);
      return;
    }
    setRepliesOpen(true);
    if (replies.length > 0) return;
    setRepliesLoading(true);
    try {
      const res = await fetch(
        `/api/release/${releaseId}/comments?commentId=${comment.id}&page=0`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as { items?: ReleaseComment[] };
        setReplies(data.items || []);
      }
    } finally {
      setRepliesLoading(false);
    }
  }

  return (
    <article className="flex gap-3 py-3">
      <div className="shrink-0">
        {comment.profile?.avatar ? (
          <img
            src={comment.profile.avatar}
            alt={author}
            width={36}
            height={36}
            loading="lazy"
            className="h-9 w-9 rounded-full border object-cover"
            style={{ borderColor: "var(--border)" }}
          />
        ) : (
          <div
            className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold"
            style={{
              backgroundColor: "var(--surface-elevated)",
              color: "var(--text)",
            }}
          >
            {author.slice(0, 1).toUpperCase()}
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          <span className="font-semibold" style={{ color: "var(--text)" }}>
            {author}
          </span>
          {timeText ? (
            <span style={{ color: "var(--text-muted)" }}>{timeText}</span>
          ) : null}
        </div>

        {comment.is_deleted ? (
          <p className="text-sm italic" style={{ color: "var(--text-muted)" }}>
            [deleted]
          </p>
        ) : !revealed ? (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="self-start rounded-lg border px-3 py-2 text-xs font-medium"
            style={{
              borderColor: "var(--border-control)",
              backgroundColor: "var(--surface-elevated)",
              color: "var(--cat-hold)",
            }}
          >
            {t(locale, "release.spoiler")}
          </button>
        ) : (
          <p
            className="whitespace-pre-line break-words text-sm leading-relaxed"
            style={{ color: "var(--text)" }}
          >
            {comment.message}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-0.5">
          {comment.reply_count && comment.reply_count > 0 && !comment.is_reply ? (
            <button
              type="button"
              onClick={() => void toggleReplies()}
              className="min-h-[34px] text-xs font-semibold"
              style={{ color: "var(--text)" }}
            >
              {repliesOpen
                ? t(locale, "release.hide_replies")
                : `${t(locale, "release.show_replies")} (${comment.reply_count}) ›`}
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!authenticated}
              onClick={() => void handleVote(1)}
              aria-label="Dislike"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border text-xs disabled:opacity-50"
              style={{
                borderColor: vote === 1 ? "var(--cat-dropped)" : "var(--border)",
                color: vote === 1 ? "var(--cat-dropped)" : "var(--text-muted)",
              }}
            >
              ↓
            </button>
            <span
              className="tabular-nums min-w-[24px] text-center text-xs font-semibold"
              style={{
                color:
                  score > 0
                    ? "var(--cat-watching)"
                    : score < 0
                      ? "var(--cat-dropped)"
                      : "var(--text-muted)",
              }}
            >
              {score}
            </span>
            <button
              type="button"
              disabled={!authenticated}
              onClick={() => void handleVote(2)}
              aria-label="Like"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border text-xs disabled:opacity-50"
              style={{
                borderColor: vote === 2 ? "var(--cat-watching)" : "var(--border)",
                color: vote === 2 ? "var(--cat-watching)" : "var(--text-muted)",
              }}
            >
              ↑
            </button>
          </div>
        </div>

        {repliesOpen ? (
          <div
            className="anim-slide-down mt-1 flex flex-col divide-y border-l-2 pl-3"
            style={{ borderColor: "var(--border)" }}
          >
            {repliesLoading ? (
              <p className="py-2 text-xs" style={{ color: "var(--text-muted)" }}>
                {t(locale, "home.loading")}
              </p>
            ) : (
              replies.map((rep) => (
                <CommentItem
                  key={rep.id}
                  releaseId={releaseId}
                  comment={rep}
                  authenticated={authenticated}
                />
              ))
            )}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function ReleaseComments({
  releaseId,
  initialCount,
  forceLoad = false,
}: ReleaseCommentsProps) {
  const { locale, authenticated } = useApp();
  const containerRef = useRef<HTMLElement | null>(null);
  const [activated, setActivated] = useState(forceLoad);
  const [sort, setSort] = useState<3 | 1>(3);
  const [items, setItems] = useState<ReleaseComment[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(initialCount ?? 0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (forceLoad) setActivated(true);
  }, [forceLoad]);

  // Lazy load via IntersectionObserver so initial release load stays fast
  useEffect(() => {
    if (activated || !containerRef.current) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setActivated(true);
          obs.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, [activated]);

  const fetchComments = useCallback(
    async (nextPage: number, nextSort: 3 | 1, append: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/release/${releaseId}/comments?page=${nextPage}&sort=${nextSort}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as {
          items?: ReleaseComment[];
          totalCount?: number;
          hasMore?: boolean;
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || "Failed to load comments");
        setItems((prev) =>
          append ? [...prev, ...(data.items || [])] : data.items || []
        );
        setPage(nextPage);
        setHasMore(Boolean(data.hasMore));
        if (typeof data.totalCount === "number") setTotalCount(data.totalCount);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading comments");
      } finally {
        setLoading(false);
      }
    },
    [releaseId]
  );

  useEffect(() => {
    if (activated) {
      void fetchComments(0, sort, false);
    }
  }, [activated, sort, fetchComments]);

  return (
    <section
      ref={containerRef}
      id="comments-section"
      aria-labelledby="comments-heading"
      className="flex flex-col gap-3 rounded-xl border p-4 sm:p-5"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--border)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="comments-heading" className="text-lg font-bold">
          {t(locale, "release.comments")}
          {totalCount > 0 ? (
            <span className="tabular-nums ml-2 text-sm font-normal" style={{ color: "var(--text-muted)" }}>
              {totalCount}
            </span>
          ) : null}
        </h2>

        {activated ? (
          <div className="flex gap-1.5" role="group" aria-label="Comments sort">
            {(
              [
                { id: 3, labelKey: "release.comments_popular" },
                { id: 1, labelKey: "release.comments_new" },
              ] as const
            ).map((opt) => {
              const active = sort === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSort(opt.id)}
                  className="min-h-[36px] rounded-lg border px-3 text-xs font-medium"
                  style={{
                    borderColor: active ? "var(--accent)" : "var(--border-control)",
                    backgroundColor: active ? "var(--accent)" : "transparent",
                    color: active ? "var(--accent-fg)" : "var(--text)",
                  }}
                >
                  {t(locale, opt.labelKey)}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {!activated ? (
        <button
          type="button"
          onClick={() => setActivated(true)}
          className="min-h-[44px] self-start rounded-lg border px-4 text-sm font-medium"
          style={{ borderColor: "var(--border-control)", color: "var(--text)" }}
        >
          {t(locale, "release.comments_load")}
        </button>
      ) : error ? (
        <div role="alert" className="flex flex-col items-start gap-2 text-sm">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchComments(0, sort, false)}
            className="min-h-[40px] rounded-lg px-4 text-xs font-semibold"
            style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
          >
            {t(locale, "home.retry")}
          </button>
        </div>
      ) : loading && items.length === 0 ? (
        <p className="py-3 text-sm" style={{ color: "var(--text-muted)" }}>
          {t(locale, "home.loading")}
        </p>
      ) : items.length === 0 ? (
        <p className="py-3 text-sm" style={{ color: "var(--text-muted)" }}>
          {t(locale, "release.comments_empty")}
        </p>
      ) : (
        <>
          <div className="anim-fade-in divide-y" style={{ borderColor: "var(--border)" }}>
            {items.map((comment) => (
              <CommentItem
                key={comment.id}
                releaseId={releaseId}
                comment={comment}
                authenticated={authenticated}
              />
            ))}
          </div>

          {hasMore ? (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => void fetchComments(page + 1, sort, true)}
                className="min-h-[42px] rounded-lg border px-5 text-sm font-medium disabled:opacity-50"
                style={{
                  borderColor: "var(--border-control)",
                  backgroundColor: "var(--surface-elevated)",
                  color: "var(--text)",
                }}
              >
                {loading ? t(locale, "home.loading") : t(locale, "home.load_more")}
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
