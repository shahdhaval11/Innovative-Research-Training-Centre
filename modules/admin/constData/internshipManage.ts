// Hard-coded until the internship API exists.
export const INTERNSHIP_DOMAINS = [
  "Bioinformatics",
  "Biotechnology",
  "Clinical Microbiology",
  "Drug Discovery",
  "Environmental Science",
  "Food Microbiology",
  "Microbiology",
  "Molecular Biology",
  "Pharmaceutical Microbiology",
  "Research Methodology",
  "Molecular Sciences",
  "Computational Biology",
];

// Used when no image is uploaded.
export const DEFAULT_INTERNSHIP_IMAGE = "/internship/microbiology.svg";

export const INTERNSHIP_MODES = ["Online", "Offline"];

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatFee(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

// Limits on one phase, shared by the form and the API.
export const PHASE_TITLE_MAX = 150;
export const PHASE_TAGLINE_MAX = 100;
export const PHASE_SYLLABUS_MAX = 20000; // characters of HTML

// True when rich-text HTML has visible text (an emptied editor still leaves tags behind).
export function hasRichText(html: string): boolean {
  return html.replace(/<[^>]*>/g, "").replace(/&nbsp;|\u00a0/g, " ").trim().length > 0;
}

// One phase as the form sends it and the database stores it.
export type InternshipPhaseInput = {
  durationId: string; // _id of the linked document in the `duration` collection
  title: string;
  tagline: string; // optional; "" when not set
  syllabus: string; // rich-text HTML from the editor
};

export type InternshipPhase = InternshipPhaseInput & {
  durationLabel: string | null; // resolved from the linked duration; null if unlinked
  durationAmount: number | null;
};

export type ManagedInternship = {
  id: string;
  internshipDomain: string;
  mode: string;
  track: string;
  slug: string;
  description: string;
  image: string; // object URL for now
  phases: InternshipPhase[]; // in the order the admin saved them
  startingFee: number | null; // lowest fee among the linked phases; null if none is linked
};
