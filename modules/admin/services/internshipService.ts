import path from "path";
import { unlink } from "fs/promises";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { resolvePagination, type PaginationMeta, type PaginationParams } from "@/lib/pagination";
import { DURATION_COLLECTION_NAME } from "./durationService";
import {
  DEFAULT_INTERNSHIP_IMAGE,
  type InternshipPhaseInput,
  type ManagedInternship,
} from "../constData/internshipManage";

export const INTERNSHIP_COLLECTION_NAME = "internship";

export const IMAGE_COLLECTION_NAME = "internship_images";
export const IMAGE_URL_PREFIX = "/api/internship/image";
const LEGACY_IMAGE_PREFIX = "/images/internship/uploads";
const IMAGE_CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

type InternshipDocument = {
  _id: ObjectId;
  internshipDomain: string;
  mode: string;
  track: string;
  slug: string;
  description: string;
  image: string;
  phases: InternshipPhaseInput[];
  createdAt: Date;
  updatedAt: Date;
};

export type CreateInternshipInput = {
  internshipDomain: string;
  mode: string;
  track: string;
  slug: string;
  description: string;
  phases: InternshipPhaseInput[];
  image: File | null;
};

type LinkedDuration = { duration: string; amount: string };

// How many internships use each of the given duration ids (ids with none are left out).
// An internship counts once per duration, however many of its phases use it.
export async function countInternshipsByDuration(
  durationIds: string[],
): Promise<Map<string, number>> {
  if (durationIds.length === 0) return new Map();
  const rows = await (await getDb())
    .collection<InternshipDocument>(INTERNSHIP_COLLECTION_NAME)
    .aggregate<{ _id: string; count: number }>([
      { $match: { "phases.durationId": { $in: durationIds } } },
      { $project: { ids: { $setUnion: ["$phases.durationId", []] } } },
      { $unwind: "$ids" },
      { $match: { ids: { $in: durationIds } } },
      { $group: { _id: "$ids", count: { $sum: 1 } } },
    ])
    .toArray();
  return new Map(rows.map((row) => [row._id, row.count]));
}

// Looks up the linked `duration` documents for a batch of internships in one query.
async function loadDurations(docs: InternshipDocument[]): Promise<Map<string, LinkedDuration>> {
  const ids = [...new Set(docs.flatMap((d) => d.phases.map((p) => p.durationId)))]
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));
  if (ids.length === 0) return new Map();

  const rows = await (await getDb())
    .collection<{ _id: ObjectId } & LinkedDuration>(DURATION_COLLECTION_NAME)
    .find({ _id: { $in: ids } })
    .toArray();
  return new Map(rows.map((r) => [r._id.toString(), r]));
}

function toInternship(
  doc: InternshipDocument,
  durations: Map<string, LinkedDuration>,
): ManagedInternship {
  const phases = doc.phases.map((phase) => {
    const linked = durations.get(phase.durationId);
    return {
      durationId: phase.durationId,
      title: phase.title,
      tagline: phase.tagline,
      syllabus: phase.syllabus,
      durationLabel: linked?.duration ?? null,
      durationAmount: linked ? Number(linked.amount) : null,
    };
  });
  const fees = phases
    .map((p) => p.durationAmount)
    .filter((fee): fee is number => fee !== null && !Number.isNaN(fee));

  return {
    id: doc._id.toString(),
    internshipDomain: doc.internshipDomain,
    mode: doc.mode,
    track: doc.track,
    slug: doc.slug,
    description: doc.description,
    image: doc.image,
    phases,
    startingFee: fees.length > 0 ? Math.min(...fees) : null,
  };
}

export class DuplicateSlugError extends Error {}

export function getImageExtension(file: File): string | null {
  const ext = path.extname(file.name || "").toLowerCase();
  return ALLOWED_IMAGE_EXTENSIONS.includes(ext) ? ext : null;
}

// Images live in MongoDB rather than on disk: files added to public/ at runtime
// are not served by the production server, and the host filesystem may be ephemeral.
async function saveImage(file: File, ext: string): Promise<string> {
  const db = await getDb();
  const result = await db.collection(IMAGE_COLLECTION_NAME).insertOne({
    data: Buffer.from(await file.arrayBuffer()),
    contentType: IMAGE_CONTENT_TYPES[ext] ?? "image/jpeg",
    created_at: new Date(),
  });
  return `${IMAGE_URL_PREFIX}/${result.insertedId.toString()}`;
}

// Only remove images this module stored; never the shared default image.
async function removeUploadedImage(publicPath: string): Promise<void> {
  if (publicPath.startsWith(`${LEGACY_IMAGE_PREFIX}/`)) {
    // Older uploads were written to public/ on disk.
    const filePath = path.join(
      process.cwd(),
      "public",
      LEGACY_IMAGE_PREFIX,
      path.basename(publicPath),
    );
    await unlink(filePath).catch(() => undefined);
    return;
  }
  if (!publicPath.startsWith(`${IMAGE_URL_PREFIX}/`)) return;
  const id = publicPath.slice(IMAGE_URL_PREFIX.length + 1);
  if (!ObjectId.isValid(id)) return;
  const db = await getDb();
  await db
    .collection(IMAGE_COLLECTION_NAME)
    .deleteOne({ _id: new ObjectId(id) })
    .catch(() => undefined);
}

export async function getInternships(
  mode?: string,
): Promise<ManagedInternship[]> {
  const db = await getDb();
  const docs = await db
    .collection<InternshipDocument>(INTERNSHIP_COLLECTION_NAME)
    .find(mode ? { mode } : {})
    .sort({ createdAt: -1 })
    .toArray();

  const durations = await loadDurations(docs);
  return docs.map((doc) => toInternship(doc, durations));
}

// The internship and one of its phases, with the fee from Manage Duration. Registration uses
// this, so the amount charged is the server's, never one sent by the browser.
// Null if either is missing or the phase's duration no longer exists.
export async function getInternshipPhase(
  internshipId: string,
  durationId: string,
): Promise<{
  internship: ManagedInternship;
  phase: ManagedInternship["phases"][number] & { durationLabel: string; durationAmount: number };
} | null> {
  if (!ObjectId.isValid(internshipId)) return null;
  const doc = await (await getDb())
    .collection<InternshipDocument>(INTERNSHIP_COLLECTION_NAME)
    .findOne({ _id: new ObjectId(internshipId) });
  if (!doc) return null;

  const internship = toInternship(doc, await loadDurations([doc]));
  const phase = internship.phases.find((p) => p.durationId === durationId);
  if (!phase || phase.durationLabel === null || phase.durationAmount === null) return null;
  if (Number.isNaN(phase.durationAmount)) return null;

  return {
    internship,
    phase: { ...phase, durationLabel: phase.durationLabel, durationAmount: phase.durationAmount },
  };
}

// One page of internships for the admin list, newest first.
export async function getInternshipsPage(
  params: PaginationParams,
): Promise<{ internships: ManagedInternship[]; pagination: PaginationMeta }> {
  const collection = (await getDb()).collection<InternshipDocument>(INTERNSHIP_COLLECTION_NAME);
  const total = await collection.countDocuments({});
  const { skip, ...pagination } = resolvePagination(total, params);

  const docs = await collection
    .find({})
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(pagination.limit)
    .toArray();

  const durations = await loadDurations(docs);
  return { internships: docs.map((doc) => toInternship(doc, durations)), pagination };
}

export async function createInternship(
  input: CreateInternshipInput,
): Promise<ManagedInternship> {
  // Check first so a rejected duplicate doesn't leave an orphaned upload behind.
  const existing = await (
    await getDb()
  )
    .collection(INTERNSHIP_COLLECTION_NAME)
    .findOne({ slug: input.slug }, { projection: { _id: 1 } });
  if (existing) throw new DuplicateSlugError();

  let image = DEFAULT_INTERNSHIP_IMAGE;
  if (input.image) {
    const ext = getImageExtension(input.image);
    if (!ext) throw new Error("Unsupported image type.");
    image = await saveImage(input.image, ext);
  }

  const now = new Date();
  const doc: Omit<InternshipDocument, "_id"> = {
    internshipDomain: input.internshipDomain,
    mode: input.mode,
    track: input.track,
    slug: input.slug,
    description: input.description,
    image,
    phases: input.phases,
    createdAt: now,
    updatedAt: now,
  };

  const db = await getDb();
  const collection = db.collection<Omit<InternshipDocument, "_id">>(
    INTERNSHIP_COLLECTION_NAME,
  );
  await collection.createIndex({ slug: 1 }, { unique: true, sparse: true });

  let result;
  try {
    result = await collection.insertOne(doc);
  } catch (error) {
    if ((error as { code?: number }).code === 11000)
      throw new DuplicateSlugError();
    throw error;
  }

  const created = { _id: result.insertedId, ...doc };
  return toInternship(created, await loadDurations([created]));
}

export async function updateInternship(
  id: string,
  input: CreateInternshipInput,
): Promise<ManagedInternship | null> {
  if (!ObjectId.isValid(id)) return null;

  const db = await getDb();
  const collection = db.collection<InternshipDocument>(
    INTERNSHIP_COLLECTION_NAME,
  );
  const _id = new ObjectId(id);

  const current = await collection.findOne({ _id });
  if (!current) return null;

  // Check first so a rejected duplicate doesn't leave an orphaned upload behind.
  const clash = await collection.findOne(
    { slug: input.slug, _id: { $ne: _id } },
    { projection: { _id: 1 } },
  );
  if (clash) throw new DuplicateSlugError();

  let image = current.image;
  if (input.image) {
    const ext = getImageExtension(input.image);
    if (!ext) throw new Error("Unsupported image type.");
    image = await saveImage(input.image, ext);
  }

  let updated;
  try {
    updated = await collection.findOneAndUpdate(
      { _id },
      {
        $set: {
          internshipDomain: input.internshipDomain,
          mode: input.mode,
          track: input.track,
          slug: input.slug,
          description: input.description,
          phases: input.phases,
          image,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" },
    );
  } catch (error) {
    if (image !== current.image) await removeUploadedImage(image);
    if ((error as { code?: number }).code === 11000)
      throw new DuplicateSlugError();
    throw error;
  }

  if (!updated) {
    if (image !== current.image) await removeUploadedImage(image);
    return null;
  }

  if (image !== current.image) await removeUploadedImage(current.image);

  return toInternship(updated, await loadDurations([updated]));
}

export async function deleteInternship(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  const db = await getDb();
  const deleted = await db
    .collection<InternshipDocument>(INTERNSHIP_COLLECTION_NAME)
    .findOneAndDelete({ _id: new ObjectId(id) });
  if (!deleted) return false;

  await removeUploadedImage(deleted.image);
  return true;
}
