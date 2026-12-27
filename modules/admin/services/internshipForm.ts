import { ObjectId } from "mongodb";
import {
  INTERNSHIP_DOMAINS,
  INTERNSHIP_MODES,
  PHASE_SYLLABUS_MAX,
  PHASE_TAGLINE_MAX,
  PHASE_TITLE_MAX,
  hasRichText,
  slugify,
  type InternshipPhaseInput,
} from "../constData/internshipManage";
import { MAX_IMAGE_BYTES, getImageExtension } from "./internshipService";

export type InternshipFormData = {
  internshipDomain: string;
  mode: string;
  track: string;
  slug: string;
  description: string;
  phases: InternshipPhaseInput[];
  image: File | null;
};

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function trimmed(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

// `phases` arrives as a JSON array in one form field (the form is multipart because of the image).
function parsePhases(raw: string): { phases: InternshipPhaseInput[] } | { error: string } {
  let value: unknown;
  try {
    value = JSON.parse(raw || "[]");
  } catch {
    return { error: "Invalid paths." };
  }
  if (!Array.isArray(value) || value.length === 0) {
    return { error: "Add at least one path." };
  }

  const phases: InternshipPhaseInput[] = [];
  const seen = new Set<string>();

  for (const [index, item] of value.entries()) {
    const entry = (item ?? {}) as Record<string, unknown>;
    const label = `Path ${index + 1}`;
    const durationId = trimmed(entry.durationId);
    const title = trimmed(entry.title);
    const tagline = trimmed(entry.tagline);
    const syllabus = trimmed(entry.syllabus);

    if (!ObjectId.isValid(durationId)) return { error: `${label}: select a duration.` };
    if (seen.has(durationId)) return { error: "Each duration can be used by only one path." };
    seen.add(durationId);

    if (!title) return { error: `${label}: enter a title.` };
    if (title.length > PHASE_TITLE_MAX) {
      return { error: `${label}: title must be ${PHASE_TITLE_MAX} characters or fewer.` };
    }
    if (tagline.length > PHASE_TAGLINE_MAX) {
      return { error: `${label}: tagline must be ${PHASE_TAGLINE_MAX} characters or fewer.` };
    }
    if (!hasRichText(syllabus)) return { error: `${label}: add the syllabus.` };
    if (syllabus.length > PHASE_SYLLABUS_MAX) {
      return { error: `${label}: the syllabus is too long.` };
    }

    phases.push({ durationId, title, tagline, syllabus });
  }

  return { phases };
}

// Shared by the create and update routes.
export function parseInternshipFormData(
  formData: FormData,
): { data: InternshipFormData } | { error: string } {
  const internshipDomain = readString(formData, "internshipDomain");
  const mode = readString(formData, "mode");
  const track = readString(formData, "track");
  const slug = slugify(readString(formData, "slug") || track);
  const description = readString(formData, "description");
  const image = formData.get("image");

  if (
    !INTERNSHIP_DOMAINS.includes(internshipDomain) ||
    !INTERNSHIP_MODES.includes(mode) ||
    !track ||
    !slug ||
    !hasRichText(description)
  ) {
    return { error: "Missing or invalid fields." };
  }

  const parsedPhases = parsePhases(readString(formData, "phases"));
  if ("error" in parsedPhases) return parsedPhases;

  const imageFile = image instanceof File && image.size > 0 ? image : null;
  if (imageFile && (!getImageExtension(imageFile) || imageFile.size > MAX_IMAGE_BYTES)) {
    return { error: "Image must be a JPG, PNG or WebP file up to 5 MB." };
  }

  return {
    data: {
      internshipDomain,
      mode,
      track,
      slug,
      description,
      phases: parsedPhases.phases,
      image: imageFile,
    },
  };
}
