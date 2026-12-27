import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { resolvePagination, type PaginationMeta, type PaginationParams } from "@/lib/pagination";

export const DURATION_COLLECTION_NAME = "duration";

export const DURATION_TYPES = ["internship", "course"] as const;
export type DurationType = (typeof DURATION_TYPES)[number];

type DurationDocument = {
  _id: ObjectId;
  duration: string;
  amount: string;
  type: DurationType;
  createdAt: Date;
};

export type Duration = {
  id: string;
  duration: string;
  amount: string;
  type: DurationType;
  createdAt: string;
};

function toDuration(doc: DurationDocument): Duration {
  return {
    id: doc._id.toString(),
    duration: doc.duration,
    amount: doc.amount,
    type: doc.type,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

export function isDurationType(value: unknown): value is DurationType {
  return typeof value === "string" && (DURATION_TYPES as readonly string[]).includes(value);
}

export async function getDurations(type?: DurationType): Promise<Duration[]> {
  const db = await getDb();
  const docs = await db
    .collection<DurationDocument>(DURATION_COLLECTION_NAME)
    .find(type ? { type } : {})
    .sort({ createdAt: -1 })
    .toArray();

  return docs.map(toDuration);
}

// One page of durations for the Manage Duration table, newest first.
export async function getDurationsPage(
  params: PaginationParams,
  type?: DurationType,
): Promise<{ durations: Duration[]; pagination: PaginationMeta }> {
  const collection = (await getDb()).collection<DurationDocument>(DURATION_COLLECTION_NAME);
  const filter = type ? { type } : {};
  const total = await collection.countDocuments(filter);
  const { skip, ...pagination } = resolvePagination(total, params);

  const docs = await collection
    .find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(pagination.limit)
    .toArray();

  return { durations: docs.map(toDuration), pagination };
}

// Validates the { duration, amount } body shared by create and update.
export function parseDurationInput(
  body: unknown,
): { data: { duration: string; amount: string } } | { error: string } {
  const raw = (body ?? {}) as { duration?: unknown; amount?: unknown };
  const duration = typeof raw.duration === "string" ? raw.duration.trim() : "";
  const amount = typeof raw.amount === "string" ? raw.amount.trim() : "";

  if (!duration) return { error: "Duration is required." };
  if (!amount || Number.isNaN(Number(amount)) || Number(amount) < 0) {
    return { error: "A valid amount is required." };
  }
  return { data: { duration, amount } };
}

export async function updateDuration(
  id: string,
  data: { duration: string; amount: string },
): Promise<Duration | null> {
  if (!ObjectId.isValid(id)) return null;
  const updated = await (await getDb())
    .collection<DurationDocument>(DURATION_COLLECTION_NAME)
    .findOneAndUpdate({ _id: new ObjectId(id) }, { $set: data }, { returnDocument: "after" });
  return updated ? toDuration(updated) : null;
}

export async function deleteDuration(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const result = await (await getDb())
    .collection<DurationDocument>(DURATION_COLLECTION_NAME)
    .deleteOne({ _id: new ObjectId(id) });
  return result.deletedCount === 1;
}

export async function createDuration(data: {
  duration: string;
  amount: string;
  type: DurationType;
}): Promise<Duration> {
  const db = await getDb();
  const doc: DurationDocument = { _id: new ObjectId(), ...data, createdAt: new Date() };
  await db.collection<DurationDocument>(DURATION_COLLECTION_NAME).insertOne(doc);
  return toDuration(doc);
}

// True when every id is an existing internship duration (ids are expected to be distinct).
export async function internshipDurationsExist(ids: string[]): Promise<boolean> {
  if (ids.length === 0 || !ids.every((id) => ObjectId.isValid(id))) return false;
  const found = await (await getDb())
    .collection<DurationDocument>(DURATION_COLLECTION_NAME)
    .countDocuments({ _id: { $in: ids.map((id) => new ObjectId(id)) }, type: "internship" });
  return found === new Set(ids).size;
}
