"use client";

import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";
import { useApp } from "./AppContext";

interface PosterLightboxProps {
  images: string[];
  alt: string;
  initialIndex?: number;
  onClose: () => void;
}

export function PosterLightbox({
  images,
  alt,
  initialIndex = 0,
  onClose,
}: PosterLightboxProps) {
  const { locale } = useApp();
  const [index, setIndex] = useState(
    Math.max(0, Math.min(initialIndex, Math.max(0, images.length - 1)))
  );

  const hasMultiple = images.length > 1;

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      } else if (hasMultiple && e.key === "ArrowRight") {
        setIndex((i) => (i + 1) % images.length);
      } else if (hasMultiple && e.key === "ArrowLeft") {
        setIndex((i) => (i - 1 + images.length) % images.length);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [hasMultiple, images.length, onClose]);

  if (images.length === 0) return null;
  const current = images[index] || images[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${t(locale, "release.lightbox_title")}: ${alt}`}
      className="anim-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="absolute top-3 right-3 left-3 z-10 flex items-center justify-between gap-2 safe-top"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tabular-nums rounded-full bg-black/70 px-3 py-1.5 text-xs font-semibold text-white">
          {hasMultiple ? `${index + 1} / ${images.length}` : alt}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t(locale, "release.lightbox_close")}
          autoFocus
          className="pressable inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/70 text-white hover:bg-black"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M18 6L6 18" />
            <path d="M6 6l12 12" />
          </svg>
        </button>
      </div>

      {hasMultiple ? (
        <button
          type="button"
          aria-label={t(locale, "release.lightbox_prev")}
          onClick={(e) => {
            e.stopPropagation();
            setIndex((i) => (i - 1 + images.length) % images.length);
          }}
          className="pressable absolute top-1/2 left-3 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/70 text-white hover:bg-black"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
      ) : null}

      <img
        key={current}
        src={current}
        alt={hasMultiple ? `${alt} (${index + 1})` : alt}
        onClick={(e) => e.stopPropagation()}
        className="anim-pop-in max-h-[84dvh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
      />

      {hasMultiple ? (
        <button
          type="button"
          aria-label={t(locale, "release.lightbox_next")}
          onClick={(e) => {
            e.stopPropagation();
            setIndex((i) => (i + 1) % images.length);
          }}
          className="pressable absolute top-1/2 right-3 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/70 text-white hover:bg-black"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
