"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Plus, TriangleAlert } from "lucide-react";
import type { Duration } from "@/lib/redux/slices/durationsSlice";
import {
  PHASE_SYLLABUS_MAX,
  PHASE_TAGLINE_MAX,
  PHASE_TITLE_MAX,
  formatFee,
  hasRichText,
  type InternshipPhaseInput,
} from "../constData/internshipManage";
import RichTextEditor from "./RichTextEditor";

export type PhaseDraft = InternshipPhaseInput;

export type PhaseIssues = { title?: string; syllabus?: string };

export function getPhaseIssues(phase: PhaseDraft): PhaseIssues {
  const issues: PhaseIssues = {};
  if (!phase.title.trim()) issues.title = "Enter a path title.";
  if (!hasRichText(phase.syllabus)) issues.syllabus = "Add the syllabus for this path.";
  else if (phase.syllabus.length > PHASE_SYLLABUS_MAX)
    issues.syllabus = "The syllabus is too long. Shorten it before saving.";
  return issues;
}

function issueSummary(phase: PhaseDraft, issues: PhaseIssues): string {
  const noSyllabus = !hasRichText(phase.syllabus);
  if (issues.title && noSyllabus) return "Title & syllabus missing";
  if (issues.title) return "Title missing";
  if (noSyllabus) return "Syllabus missing";
  return "Check syllabus";
}

// "15 Hours" sorts by its number; labels without one (date ranges) go last.
function hoursOf(label: string): number {
  const n = parseFloat(label);
  return Number.isNaN(n) ? Number.POSITIVE_INFINITY : n;
}

export function sortDurations(durations: Duration[]): Duration[] {
  return [...durations].sort(
    (a, b) => hoursOf(a.duration) - hoursOf(b.duration) || a.duration.localeCompare(b.duration),
  );
}

// Phases in the same order as the duration chips (fewest hours first).
export function orderPhases(phases: PhaseDraft[], durations: Duration[]): PhaseDraft[] {
  const rank = (id: string) => {
    const index = durations.findIndex((d) => d.id === id);
    return index === -1 ? Number.POSITIVE_INFINITY : index;
  };
  return [...phases].sort((a, b) => rank(a.durationId) - rank(b.durationId));
}

const FIELD =
  "w-full rounded-md border border-secondary-200 px-3 py-2 text-sm text-secondary-800 outline-none focus:border-primary-600";

export default function InternshipPhasesEditor({
  durations,
  durationsStatus,
  phases,
  onChange,
  openId,
  onOpenChange,
  submitted,
}: {
  durations: Duration[]; // sorted with sortDurations
  durationsStatus: "idle" | "loading" | "succeeded" | "failed";
  phases: PhaseDraft[]; // ordered with orderPhases
  // Takes an updater, so an editor holding an old callback never writes over newer edits.
  onChange: (update: (phases: PhaseDraft[]) => PhaseDraft[]) => void;
  openId: string | null;
  onOpenChange: (id: string | null) => void;
  submitted: boolean;
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const durationOf = (id: string) => durations.find((d) => d.id === id);
  const selected = new Set(phases.map((p) => p.durationId));
  const completeCount = phases.filter((p) => Object.keys(getPhaseIssues(p)).length === 0).length;
  const confirming = confirmId ? durationOf(confirmId) : undefined;

  function removePhase(id: string) {
    onChange((current) => current.filter((p) => p.durationId !== id));
    if (openId === id) onOpenChange(null);
    setConfirmId(null);
  }

  function togglePhase(id: string) {
    const existing = phases.find((p) => p.durationId === id);
    if (!existing) {
      onChange((current) => [...current, { durationId: id, title: "", tagline: "", syllabus: "" }]);
      onOpenChange(id);
      setConfirmId(null);
      return;
    }
    const hasContent = Boolean(
      existing.title.trim() || existing.tagline.trim() || hasRichText(existing.syllabus),
    );
    if (hasContent) setConfirmId(id);
    else removePhase(id);
  }

  function updatePhase(id: string, patch: Partial<PhaseDraft>) {
    onChange((current) => current.map((p) => (p.durationId === id ? { ...p, ...patch } : p)));
  }

  return (
    <div className="space-y-5">
      <section>
        <h3 className="text-sm font-bold text-secondary-800">Durations offered</h3>
        <p className="mt-0.5 text-xs text-secondary-500">
          Select one or more. Each becomes a path. Fees come from Manage Duration.
        </p>

        {durationsStatus === "loading" && durations.length === 0 && (
          <p className="mt-3 text-sm text-secondary-500">Loading durations…</p>
        )}
        {durationsStatus === "failed" && (
          <p className="mt-3 text-sm text-red-600">Could not load durations. Reopen the form to retry.</p>
        )}
        {durationsStatus === "succeeded" && durations.length === 0 && (
          <p className="mt-3 text-sm text-secondary-500">
            No durations yet.{" "}
            <Link href="/admin/internships/durations" className="font-semibold text-primary-700 hover:underline">
              Add them in Manage Duration
            </Link>
            .
          </p>
        )}

        {durations.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {durations.map((d) => {
              const on = selected.has(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => togglePhase(d.id)}
                  className={`flex min-h-14 items-center gap-2.5 rounded-lg border-[1.5px] px-3 py-2.5 text-left transition-colors ${
                    on
                      ? "border-primary-600 bg-primary-50"
                      : "border-secondary-200 bg-white hover:border-secondary-300"
                  }`}
                >
                  {on ? (
                    <span className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full bg-primary-700 text-white">
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                  ) : (
                    <span className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-secondary-300 text-secondary-400">
                      <Plus className="h-3 w-3" strokeWidth={3} />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block text-sm font-bold break-words text-secondary-800">
                      {d.duration}
                    </span>
                    <span className="block text-xs text-secondary-500">
                      {formatFee(Number(d.amount))}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {confirmId && (
        <div
          role="alertdialog"
          aria-label="Remove path"
          className="flex flex-col gap-3 rounded-lg border border-orange-300 bg-orange-50 px-4 py-3 sm:flex-row sm:items-center"
        >
          <p className="flex-1 text-sm text-orange-900">
            Remove the <strong>{confirming?.duration ?? "selected"}</strong> path? Its title,
            tagline and syllabus will be cleared.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmId(null)}
              className="rounded-md border border-secondary-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-secondary-700 hover:bg-secondary-50"
            >
              Keep
            </button>
            <button
              type="button"
              onClick={() => removePhase(confirmId)}
              className="rounded-md bg-red-700 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-red-800"
            >
              Remove
            </button>
          </div>
        </div>
      )}

      {phases.length === 0 ? (
        <div
          className={`rounded-lg border-[1.5px] border-dashed p-7 text-center text-sm ${
            submitted ? "border-red-400 text-red-700" : "border-secondary-200 text-secondary-500"
          }`}
        >
          Select at least one duration above to add a path.
        </div>
      ) : (
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-bold text-secondary-800">Path details</h3>
            <span className="text-xs text-secondary-500">
              {completeCount} of {phases.length} complete
            </span>
          </div>

          {phases.map((phase, index) => {
            const duration = durationOf(phase.durationId);
            const issues = getPhaseIssues(phase);
            const complete = Object.keys(issues).length === 0;
            const showErrors = submitted && !complete;
            const isOpen = openId === phase.durationId;
            const idBase = `phase-${phase.durationId}`;

            return (
              <div
                key={phase.durationId}
                className={`rounded-lg border bg-white ${
                  showErrors
                    ? "border-red-400"
                    : isOpen
                      ? "border-primary-300"
                      : "border-secondary-100"
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`${idBase}-body`}
                  onClick={() => onOpenChange(isOpen ? null : phase.durationId)}
                  className="flex min-h-15 w-full items-center gap-3 px-3.5 py-2.5 text-left"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary-50 text-xs font-bold text-secondary-700">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-secondary-800">
                      {duration?.duration ?? "Unknown duration"}
                      {duration && (
                        <span className="font-medium text-secondary-500">
                          {" "}
                          · {formatFee(Number(duration.amount))}
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-secondary-500">
                      {phase.title.trim() || "No title yet"}
                    </span>
                  </span>
                  {complete ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-800">
                      <Check className="h-3 w-3" strokeWidth={3} />
                      Complete
                    </span>
                  ) : (
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        showErrors ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      <TriangleAlert className="h-3 w-3" />
                      {issueSummary(phase, issues)}
                    </span>
                  )}
                  <ChevronDown
                    className={`h-4.5 w-4.5 shrink-0 text-secondary-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {isOpen && (
                  <div
                    id={`${idBase}-body`}
                    className="space-y-3.5 border-t border-secondary-100 px-3.5 pt-3.5 pb-4"
                  >
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`${idBase}-title`}
                          className="mb-1 block text-xs font-semibold text-secondary-600"
                        >
                          Path title
                        </label>
                        <input
                          id={`${idBase}-title`}
                          type="text"
                          value={phase.title}
                          maxLength={PHASE_TITLE_MAX}
                          placeholder="e.g. Foundation in Bioinformatics"
                          onChange={(e) => updatePhase(phase.durationId, { title: e.target.value })}
                          className={FIELD}
                        />
                        {submitted && issues.title && (
                          <p className="mt-1 text-xs text-red-600">{issues.title}</p>
                        )}
                      </div>
                      <div>
                        <label
                          htmlFor={`${idBase}-tagline`}
                          className="mb-1 block text-xs font-semibold text-secondary-600"
                        >
                          Tagline (optional)
                        </label>
                        <input
                          id={`${idBase}-tagline`}
                          type="text"
                          value={phase.tagline}
                          maxLength={PHASE_TAGLINE_MAX}
                          placeholder="e.g. Build the Basics"
                          onChange={(e) =>
                            updatePhase(phase.durationId, { tagline: e.target.value })
                          }
                          className={FIELD}
                        />
                      </div>
                    </div>

                    <div>
                      <p className="mb-1 text-xs font-semibold text-secondary-600">Syllabus</p>
                      <RichTextEditor
                        value={phase.syllabus}
                        onChange={(html) => updatePhase(phase.durationId, { syllabus: html })}
                        placeholder="Topics covered in this path, e.g. a bulleted list"
                        minHeight="10rem"
                      />
                      {submitted && issues.syllabus && (
                        <p className="mt-1 text-xs text-red-600">{issues.syllabus}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
