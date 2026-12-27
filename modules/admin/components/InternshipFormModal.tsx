"use client";

import { useMemo, useState } from "react";
import { Info, Upload, X } from "lucide-react";
import { useAppSelector } from "@/lib/redux/hooks";
import {
  INTERNSHIP_DOMAINS,
  DEFAULT_INTERNSHIP_IMAGE,
  INTERNSHIP_MODES,
  hasRichText,
  slugify,
  type InternshipPhaseInput,
  type ManagedInternship,
} from "../constData/internshipManage";
import InternshipPhasesEditor, {
  getPhaseIssues,
  orderPhases,
  sortDurations,
  type PhaseDraft,
} from "./InternshipPhasesEditor";
import RichTextEditor from "./RichTextEditor";

// What the form hands to the page to send to the API.
export type InternshipSaveData = {
  internshipDomain: string;
  mode: string;
  track: string;
  slug: string;
  description: string;
  phases: InternshipPhaseInput[];
};

type Details = {
  internshipDomain: string;
  mode: string;
  track: string;
  description: string;
  image: string;
};

type Tab = "details" | "phases";

const EMPTY_DETAILS: Details = {
  internshipDomain: "",
  mode: "",
  track: "",
  description: "",
  image: "",
};

const FIELD =
  "w-full rounded-md border border-secondary-200 px-3 py-2 text-sm text-secondary-800 outline-none focus:border-primary-600";

function Label({ htmlFor, children }: { htmlFor?: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-xs font-semibold text-secondary-600">
      {children}
    </label>
  );
}

function getDetailErrors(details: Details, slug: string): Partial<Record<keyof Details, string>> {
  const errors: Partial<Record<keyof Details, string>> = {};
  if (!details.internshipDomain) errors.internshipDomain = "Select a domain.";
  if (!details.mode) errors.mode = "Select a mode.";
  if (!slug) errors.track = "Enter a track title.";
  if (!hasRichText(details.description))
    errors.description = "Enter a description.";
  return errors;
}

export default function InternshipFormModal({
  internship,
  onSave,
  saving = false,
  onClose,
}: {
  internship: ManagedInternship | null;
  onSave: (data: InternshipSaveData, imageFile: File | null) => void;
  saving?: boolean;
  onClose: () => void;
}) {
  const [details, setDetails] = useState<Details>(() =>
    internship
      ? {
          internshipDomain: internship.internshipDomain,
          mode: internship.mode,
          track: internship.track,
          description: internship.description,
          image: internship.image,
        }
      : EMPTY_DETAILS,
  );
  const [phases, setPhases] = useState<PhaseDraft[]>(
    () =>
      internship?.phases.map((p) => ({
        durationId: p.durationId,
        title: p.title,
        tagline: p.tagline,
        syllabus: p.syllabus,
      })) ?? [],
  );
  const [tab, setTab] = useState<Tab>("details");
  const [openId, setOpenId] = useState<string | null>(internship?.phases[0]?.durationId ?? null);
  const [submitted, setSubmitted] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);

  // Every internship duration (not the paginated Manage Duration table).
  const { options, optionsStatus } = useAppSelector((state) => state.durations);
  const durations = useMemo(() => sortDurations(options), [options]);
  const orderedPhases = orderPhases(phases, durations);

  const set = <K extends keyof Details>(key: K, value: Details[K]) =>
    setDetails((d) => ({ ...d, [key]: value }));

  const slug = slugify(details.track);
  const detailErrors = getDetailErrors(details, slug);
  const detailsInvalid = Object.keys(detailErrors).length > 0;
  const invalidPhases = orderedPhases.filter((p) => Object.keys(getPhaseIssues(p)).length > 0);
  const phasesInvalid = orderedPhases.length === 0 || invalidPhases.length > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);

    if (detailsInvalid) {
      setTab("details");
      return;
    }
    if (phasesInvalid) {
      setTab("phases");
      if (invalidPhases[0]) setOpenId(invalidPhases[0].durationId);
      return;
    }

    onSave(
      {
        internshipDomain: details.internshipDomain,
        mode: details.mode,
        track: details.track.trim(),
        slug,
        description: details.description,
        phases: orderedPhases.map((p) => ({
          durationId: p.durationId,
          title: p.title.trim(),
          tagline: p.tagline.trim(),
          syllabus: p.syllabus,
        })),
      },
      imageFile,
    );
  }

  const err = (key: keyof Details) =>
    submitted &&
    detailErrors[key] && <p className="mt-1 text-xs text-red-600">{detailErrors[key]}</p>;

  const phaseSummary = orderedPhases
    .map((p) => durations.find((d) => d.id === p.durationId)?.duration)
    .filter(Boolean)
    .join(", ");

  let footer = { text: "", tone: "text-secondary-500" };
  if (orderedPhases.length > 0) {
    footer.text = `${orderedPhases.length} ${orderedPhases.length === 1 ? "path" : "paths"}: ${phaseSummary}`;
  } else {
    footer.text = "No paths selected";
  }
  if (submitted && (detailsInvalid || phasesInvalid)) {
    footer = {
      text: detailsInvalid
        ? "Fill in the highlighted details before saving."
        : orderedPhases.length === 0
          ? "Add at least one path before saving."
          : "Fix the highlighted paths before saving.",
      tone: "text-red-600",
    };
  }

  const tabs: { id: Tab; label: string; count?: number; hasError: boolean }[] = [
    { id: "details", label: "Details", hasError: submitted && detailsInvalid },
    {
      id: "phases",
      label: "Paths",
      count: orderedPhases.length,
      hasError: submitted && phasesInvalid,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-secondary-900/50 p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="internship-form-title"
        className="flex h-[min(90vh,860px)] w-full max-w-3xl flex-col rounded-lg bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-secondary-100 px-6 py-4">
          <div className="min-w-0">
            <h2
              id="internship-form-title"
              className="font-heading text-lg font-bold text-secondary-800"
            >
              {internship ? "Edit Internship" : "Add Internship"}
            </h2>
            {(details.internshipDomain || details.mode) && (
              <p className="mt-0.5 truncate text-xs text-secondary-500">
                {[details.internshipDomain, details.mode].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-secondary-400 hover:text-secondary-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Internship form sections"
          className="flex shrink-0 gap-7 border-b border-secondary-100 px-6"
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`internship-tab-${t.id}`}
                aria-selected={active}
                aria-controls={`internship-panel-${t.id}`}
                onClick={() => setTab(t.id)}
                className={`-mb-px flex items-center gap-2 border-b-2 px-0.5 pt-3 pb-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? "border-primary-600 text-primary-800"
                    : "border-transparent text-secondary-500 hover:text-secondary-700"
                }`}
              >
                {t.label}
                {t.count !== undefined && (
                  <span className="inline-flex h-5.5 min-w-5.5 items-center justify-center rounded-full bg-primary-100 px-1.5 text-xs font-bold text-primary-800">
                    {t.count}
                  </span>
                )}
                {t.hasError && (
                  <span className="h-2 w-2 rounded-full bg-red-600">
                    <span className="sr-only">has errors</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {/* Both panels stay mounted so switching tabs keeps what was typed. */}
          <div
            role="tabpanel"
            id="internship-panel-details"
            aria-labelledby="internship-tab-details"
            hidden={tab !== "details"}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="internship-domain">Internship Domain</Label>
                <select
                  id="internship-domain"
                  value={details.internshipDomain}
                  onChange={(e) => set("internshipDomain", e.target.value)}
                  className={FIELD}
                >
                  <option value="">Select domain</option>
                  {INTERNSHIP_DOMAINS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
                {err("internshipDomain")}
              </div>

              <div>
                <Label htmlFor="internship-mode">Mode</Label>
                <select
                  id="internship-mode"
                  value={details.mode}
                  onChange={(e) => set("mode", e.target.value)}
                  className={FIELD}
                >
                  <option value="">Select mode</option>
                  {INTERNSHIP_MODES.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                {err("mode")}
              </div>
            </div>

            <div>
              <Label htmlFor="internship-track">Track (Title)</Label>
              <input
                id="internship-track"
                type="text"
                value={details.track}
                placeholder="e.g. Bioinformatics Training Pathway"
                onChange={(e) => set("track", e.target.value)}
                className={FIELD}
              />
              {slug && (
                <p className="mt-1 text-xs text-secondary-500">
                  Slug: <span className="font-mono">{slug}</span>
                </p>
              )}
              {err("track")}
            </div>

            <div>
              <Label>Overview</Label>
              <RichTextEditor
                value={details.description}
                onChange={(html) => set("description", html)}
                placeholder="What students will gain from this internship"
              />
              {err("description")}
            </div>

            <div>
              <Label>Image (optional)</Label>
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={details.image || DEFAULT_INTERNSHIP_IMAGE}
                  alt=""
                  className="h-16 w-24 rounded-md object-cover"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-secondary-300 px-4 py-2 text-sm font-medium text-secondary-600 hover:border-primary-600 hover:text-primary-700">
                  <Upload className="h-4 w-4" />
                  {details.image ? "Change image" : "Upload image"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setImageFile(file);
                        set("image", URL.createObjectURL(file));
                      }
                    }}
                  />
                </label>
              </div>
              {!details.image && (
                <p className="mt-1 text-xs text-secondary-500">
                  A default image is used if none is uploaded.
                </p>
              )}
            </div>

            <div className="flex items-start gap-2.5 rounded-lg bg-secondary-50 px-3.5 py-3 text-xs leading-relaxed text-secondary-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                Durations, fees and syllabus are set per path in the{" "}
                <button
                  type="button"
                  onClick={() => setTab("phases")}
                  className="font-semibold text-primary-700 hover:underline"
                >
                  Paths
                </button>{" "}
                tab.
              </p>
            </div>
          </div>

          <div
            role="tabpanel"
            id="internship-panel-phases"
            aria-labelledby="internship-tab-phases"
            hidden={tab !== "phases"}
          >
            <InternshipPhasesEditor
              durations={durations}
              durationsStatus={optionsStatus}
              phases={orderedPhases}
              onChange={setPhases}
              openId={openId}
              onOpenChange={setOpenId}
              submitted={submitted}
            />
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-3 border-t border-secondary-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className={`min-w-0 truncate text-xs font-medium ${footer.tone}`} aria-live="polite">
            {footer.text}
          </p>
          <div className="flex shrink-0 justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-4 py-2 text-sm font-semibold text-secondary-600 hover:bg-secondary-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
            >
              {saving ? "Saving…" : internship ? "Save Changes" : "Add Internship"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
