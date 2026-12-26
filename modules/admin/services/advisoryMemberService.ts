import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { resolvePagination, type PaginationMeta, type PaginationParams } from "@/lib/pagination";
import { getImageExtension } from "./internshipService";

export const ADVISORY_TEAM_COLLECTION_NAME = "advisory_team";

export const PHOTO_COLLECTION_NAME = "advisory_team_photos";
export const PHOTO_URL_PREFIX = "/api/advisory-team/photo";
const PHOTO_CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

type AdvisoryMemberDocument = {
  _id: ObjectId;
  name: string;
  designation: string;
  affiliation: string;
  email: string;
  phone: string;
  photo: string; // PHOTO_URL_PREFIX/<id>, or "" when none was uploaded
  order?: number; // display position on the website; missing on members added before this field
  createdAt: Date;
  updatedAt: Date;
};

export type AdvisoryMember = {
  id: string;
  name: string;
  designation: string;
  affiliation: string;
  email: string;
  phone: string;
  photo: string;
  order: number | null;
};

export type AdvisoryMemberInput = {
  name: string;
  designation: string;
  affiliation: string;
  email: string;
  phone: string;
  order: number;
  photo: File | null;
};

function toAdvisoryMember(doc: AdvisoryMemberDocument): AdvisoryMember {
  return {
    id: doc._id.toString(),
    name: doc.name,
    designation: doc.designation,
    affiliation: doc.affiliation,
    email: doc.email ?? "",
    phone: doc.phone ?? "",
    photo: doc.photo,
    order: doc.order ?? null,
  };
}

// Photos live in MongoDB rather than on disk, like internship images.
async function savePhoto(file: File): Promise<string> {
  const ext = getImageExtension(file);
  if (!ext) throw new Error("Unsupported image type.");

  const db = await getDb();
  const result = await db.collection(PHOTO_COLLECTION_NAME).insertOne({
    data: Buffer.from(await file.arrayBuffer()),
    contentType: PHOTO_CONTENT_TYPES[ext] ?? "image/jpeg",
    created_at: new Date(),
  });
  return `${PHOTO_URL_PREFIX}/${result.insertedId.toString()}`;
}

async function removePhoto(photoUrl: string): Promise<void> {
  if (!photoUrl.startsWith(`${PHOTO_URL_PREFIX}/`)) return;
  const id = photoUrl.slice(PHOTO_URL_PREFIX.length + 1);
  if (!ObjectId.isValid(id)) return;
  const db = await getDb();
  await db
    .collection(PHOTO_COLLECTION_NAME)
    .deleteOne({ _id: new ObjectId(id) })
    .catch(() => undefined);
}

export async function getAdvisoryMembers(): Promise<AdvisoryMember[]> {
  const db = await getDb();
  const docs = await db
    .collection<AdvisoryMemberDocument>(ADVISORY_TEAM_COLLECTION_NAME)
    .find({})
    .sort({ createdAt: -1 })
    .toArray();

  // Ascending by `order`; members without one go last, newest first (the query order).
  // Array.prototype.sort is stable, so ties keep that order too.
  return docs
    .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || 0)
    .map(toAdvisoryMember);
}

// One page for the admin table, in the same order as getAdvisoryMembers(): ascending `order`,
// members without one last, newest first. Also returns the next free `order` across ALL members,
// which the Add form suggests (the current page alone can't tell).
export async function getAdvisoryMembersPage(params: PaginationParams): Promise<{
  members: AdvisoryMember[];
  pagination: PaginationMeta;
  nextOrder: number;
}> {
  const collection = (await getDb()).collection<AdvisoryMemberDocument>(
    ADVISORY_TEAM_COLLECTION_NAME,
  );
  const [total, highest] = await Promise.all([
    collection.countDocuments({}),
    collection
      .find({ order: { $exists: true } }, { projection: { order: 1 } })
      .sort({ order: -1 })
      .limit(1)
      .next(),
  ]);
  const { skip, ...pagination } = resolvePagination(total, params);

  const docs = await collection
    .aggregate<AdvisoryMemberDocument>([
      // Mongo sorts missing values first; this flag pushes members without an order to the end.
      { $addFields: { _noOrder: { $cond: [{ $isNumber: "$order" }, 0, 1] } } },
      { $sort: { _noOrder: 1, order: 1, createdAt: -1, _id: -1 } },
      { $skip: skip },
      { $limit: pagination.limit },
      { $project: { _noOrder: 0 } },
    ])
    .toArray();

  return {
    members: docs.map(toAdvisoryMember),
    pagination,
    nextOrder: typeof highest?.order === "number" ? highest.order + 1 : 0,
  };
}

export async function createAdvisoryMember(input: AdvisoryMemberInput): Promise<AdvisoryMember> {
  const photo = input.photo ? await savePhoto(input.photo) : "";

  const now = new Date();
  const doc: AdvisoryMemberDocument = {
    _id: new ObjectId(),
    name: input.name,
    designation: input.designation,
    affiliation: input.affiliation,
    email: input.email,
    phone: input.phone,
    photo,
    order: input.order,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await (await getDb())
      .collection<AdvisoryMemberDocument>(ADVISORY_TEAM_COLLECTION_NAME)
      .insertOne(doc);
  } catch (error) {
    await removePhoto(photo);
    throw error;
  }

  return toAdvisoryMember(doc);
}

export async function updateAdvisoryMember(
  id: string,
  input: AdvisoryMemberInput,
): Promise<AdvisoryMember | null> {
  if (!ObjectId.isValid(id)) return null;

  const collection = (await getDb()).collection<AdvisoryMemberDocument>(
    ADVISORY_TEAM_COLLECTION_NAME,
  );
  const _id = new ObjectId(id);

  const current = await collection.findOne({ _id });
  if (!current) return null;

  const photo = input.photo ? await savePhoto(input.photo) : current.photo;

  let updated;
  try {
    updated = await collection.findOneAndUpdate(
      { _id },
      {
        $set: {
          name: input.name,
          designation: input.designation,
          affiliation: input.affiliation,
          email: input.email,
          phone: input.phone,
          photo,
          order: input.order,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" },
    );
  } catch (error) {
    if (photo !== current.photo) await removePhoto(photo);
    throw error;
  }

  if (!updated) {
    if (photo !== current.photo) await removePhoto(photo);
    return null;
  }

  if (photo !== current.photo) await removePhoto(current.photo);

  return toAdvisoryMember(updated);
}

export async function deleteAdvisoryMember(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  const deleted = await (await getDb())
    .collection<AdvisoryMemberDocument>(ADVISORY_TEAM_COLLECTION_NAME)
    .findOneAndDelete({ _id: new ObjectId(id) });
  if (!deleted) return false;

  await removePhoto(deleted.photo);
  return true;
}
