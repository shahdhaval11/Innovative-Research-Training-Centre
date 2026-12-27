"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ChevronRight, X } from "lucide-react";
import {
  formatFee,
  hasRichText,
  type InternshipPhase,
  type ManagedInternship,
} from "@/modules/admin/constData/internshipManage";

// A phase students can apply for: its duration (and so its fee) still exists.
export type BookablePhase = InternshipPhase & { durationLabel: string; durationAmount: number };

export function bookablePhases(internship: ManagedInternship): BookablePhase[] {
  return internship.phases.filter(
    (p): p is BookablePhase =>
      p.durationLabel !== null && p.durationAmount !== null && !Number.isNaN(p.durationAmount),
  );
}

export default function InternshipDetailModal({
  internship,
  onClose,
  onApply,
}: {
  internship: ManagedInternship;
  onClose: () => void;
  onApply: (phase: BookablePhase) => void;
}) {
  const phases = bookablePhases(internship);
  const [activeId, setActiveId] = useState(phases[0]?.durationId ?? null);
  const activeIndex = Math.max(
    0,
    phases.findIndex((p) => p.durationId === activeId),
  );
  const active = phases[activeIndex];

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  // Portal to <body> so no ancestor stacking context / transform can clip or overlap the modal.
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-secondary-900/50 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={internship.track}
        className="flex max-h-[92vh] max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-32 shrink-0 sm:h-44">
          <Image
            src={internship.image}
            alt={internship.internshipDomain}
            fill
            sizes="(min-width: 768px) 768px, 100vw"
            className="object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-3 right-3 rounded-full bg-white/95 p-2 text-secondary-600 hover:text-secondary-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <span className="eyebrow">
            {internship.internshipDomain} · {internship.mode}
          </span>
          <h2 className="mt-1.5 font-heading text-xl font-extrabold text-secondary-800">
            {internship.track}
          </h2>

          {phases.length > 0 && (
            <section className="mt-5">
              <h3 className="text-sm font-bold text-secondary-800">
                {phases.length > 1 ? "Choose your path" : "Programme"}
              </h3>
              {phases.length > 1 && (
                <p className="mt-0.5 text-xs text-secondary-500">
                  Each path builds on the one before it. Select a path to see its syllabus.
                </p>
              )}

              {phases.length > 1 && (
                <div
                  role="tablist"
                  aria-label="Internship paths"
                  className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:items-stretch sm:gap-1"
                >
                  {phases.map((phase, index) => {
                    const selected = index === activeIndex;
                    return (
                      <div key={phase.durationId} className="contents sm:flex sm:flex-1 sm:items-center sm:gap-1">
                        <button
                          type="button"
                          role="tab"
                          id={`phase-tab-${phase.durationId}`}
                          aria-selected={selected}
                          aria-controls="phase-panel"
                          onClick={() => setActiveId(phase.durationId)}
                          className={`flex min-h-16 w-full flex-col items-start justify-center rounded-lg border px-3 py-2 text-left transition-colors sm:flex-1 ${
                            selected
                              ? "border-secondary-800 bg-secondary-800 text-white"
                              : "border-secondary-100 bg-white text-secondary-800 hover:border-secondary-300"
                          }`}
                        >
                          <span
                            className={`text-[11px] font-semibold tracking-wide uppercase ${selected ? "text-secondary-100" : "text-secondary-500"}`}
                          >
                            Path {index + 1}
                          </span>
                          <span className="text-sm font-bold">{phase.durationLabel}</span>
                          <span
                            className={`text-xs ${selected ? "text-secondary-100" : "text-secondary-500"}`}
                          >
                            {formatFee(phase.durationAmount)}
                          </span>
                        </button>
                        {index < phases.length - 1 && (
                          <ChevronRight
                            aria-hidden="true"
                            className="hidden h-4 w-4 shrink-0 text-secondary-300 sm:block"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {active && (
                <div
                  id="phase-panel"
                  role={phases.length > 1 ? "tabpanel" : undefined}
                  aria-labelledby={phases.length > 1 ? `phase-tab-${active.durationId}` : undefined}
                  className="mt-3 rounded-xl border border-secondary-100 bg-secondary-50/60 p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-xs font-bold tracking-wide text-primary-700 uppercase">
                      {active.durationLabel}
                    </span>
                    {active.tagline && (
                      <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-800">
                        {active.tagline}
                      </span>
                    )}
                  </div>
                  <h4 className="mt-1.5 font-heading text-base font-bold text-secondary-800">
                    {active.title}
                  </h4>
                  {hasRichText(active.syllabus) && (
                    <div
                      className="syllabus-content mt-2 text-sm text-secondary-700"
                      dangerouslySetInnerHTML={{ __html: active.syllabus }}
                    />
                  )}
                </div>
              )}
            </section>
          )}

          {hasRichText(internship.description) && (
            <section className="mt-6">
              <h3 className="text-sm font-bold text-secondary-800">About this internship</h3>
              <div
                className="mt-2 text-sm leading-relaxed [overflow-wrap:anywhere] text-secondary-600 [&_*]:static! [&_*]:h-auto! [&_*]:max-w-full! [&_*]:leading-relaxed! [&_*]:float-none! [&_img]:h-auto [&_table]:block [&_table]:overflow-x-auto [&_h1]:mt-4 [&_h1]:font-heading [&_h1]:text-lg [&_h1]:font-bold [&_h2]:mt-4 [&_h2]:font-heading [&_h2]:text-base [&_h2]:font-bold [&_h3]:mt-3 [&_h3]:font-bold [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-5"
                dangerouslySetInnerHTML={{ __html: internship.description }}
              />
            </section>
          )}

          <p className="mt-4 text-xs text-secondary-400">
            Special student promotional fees. Applicable taxes, specialized consumables, external
            testing or project-specific expenses may be additional, wherever applicable.
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-3 border-t border-secondary-100 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
          {active ? (
            <div aria-live="polite">
              <p className="text-xs font-semibold tracking-wide text-secondary-400 uppercase">
                {phases.length > 1 ? `Path ${activeIndex + 1} · ` : ""}
                {active.durationLabel}
              </p>
              <p className="font-heading text-lg font-extrabold text-secondary-800">
                {formatFee(active.durationAmount)}
              </p>
            </div>
          ) : (
            <p className="text-sm text-secondary-500">Registration for this internship opens soon.</p>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-md border border-secondary-200 px-4 py-2.5 text-sm font-semibold text-secondary-600 hover:bg-secondary-100 sm:flex-none sm:border-0"
            >
              Close
            </button>
            {active && (
              <button
                type="button"
                onClick={() => onApply(active)}
                className="flex-1 rounded-md bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 sm:flex-none"
              >
                Apply Now
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
