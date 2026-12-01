"use client";

import { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { GalleryMedia } from "../types";

// Full-screen viewer for an album's images and videos. Arrow keys move, Escape closes.
export default function MediaLightbox({
  media,
  index,
  title,
  onIndexChange,
  onClose,
}: {
  media: GalleryMedia[];
  index: number;
  title: string;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const item = media[index];
  const many = media.length > 1;
  const prev = () => onIndexChange((index - 1 + media.length) % media.length);
  const next = () => onIndexChange((index + 1) % media.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (many && e.key === "ArrowLeft") onIndexChange((index - 1 + media.length) % media.length);
      else if (many && e.key === "ArrowRight") onIndexChange((index + 1) % media.length);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [index, many, media.length, onClose, onIndexChange]);

  // Stop the page behind from scrolling while the viewer is open.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const navButton =
    "absolute top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/25 sm:p-3";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title}: ${item.type} ${index + 1} of ${media.length}`}
      className="fixed inset-0 z-100 flex flex-col bg-secondary-900/95"
      onClick={onClose}
    >
      <div className="flex shrink-0 items-center justify-between px-4 py-3 text-white sm:px-6">
        <p className="text-sm font-medium text-secondary-200">
          {index + 1} / {media.length}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-full p-2 text-white hover:bg-white/10"
        >
          <X className="h-6 w-6" />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6 sm:px-20">
        {many && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
            aria-label="Previous"
            className={`${navButton} left-2 sm:left-6`}
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        {item.type === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={item.id}
            src={item.url}
            alt={`${title} ${index + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
          />
        ) : (
          <video
            key={item.id}
            src={item.url}
            controls
            autoPlay
            playsInline
            onClick={(e) => e.stopPropagation()}
            className="max-h-full max-w-full rounded-lg bg-black shadow-2xl"
          />
        )}

        {many && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            aria-label="Next"
            className={`${navButton} right-2 sm:right-6`}
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>
    </div>
  );
}
