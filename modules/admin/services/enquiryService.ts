import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { resolvePagination, type PaginationMeta, type PaginationParams } from "@/lib/pagination";

export const ENQUIRIES_COLLECTION_NAME = "nano_enquiries";

export type EnquiryStatus = "unseen" | "seen";

type EnquiryDocument = {
  _id: ObjectId;
  name: string;
  email: string;
  phone: string;
  subject: string;
  service: string;
  message: string;
  status?: EnquiryStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  service: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
};

function toEnquiry(doc: EnquiryDocument): Enquiry {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    subject: doc.subject,
    service: doc.service,
    message: doc.message,
    status: doc.status ?? "unseen",
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

// One page of enquiries, newest first.
export async function getEnquiriesPage(
  params: PaginationParams,
): Promise<{ enquiries: Enquiry[]; pagination: PaginationMeta }> {
  const collection = (await getDb()).collection<EnquiryDocument>(ENQUIRIES_COLLECTION_NAME);
  const total = await collection.countDocuments({});
  const { skip, ...pagination } = resolvePagination(total, params);

  const docs = await collection
    .find({})
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(pagination.limit)
    .toArray();

  return { enquiries: docs.map(toEnquiry), pagination };
}

export async function getUnseenEnquiriesCount(): Promise<number> {
  const db = await getDb();
  return db.collection<EnquiryDocument>(ENQUIRIES_COLLECTION_NAME).countDocuments({
    status: { $ne: "seen" },
  });
}

export async function markEnquiryAsSeen(id: string): Promise<Enquiry | null> {
  if (!ObjectId.isValid(id)) return null;

  const db = await getDb();
  const collection = db.collection<EnquiryDocument>(ENQUIRIES_COLLECTION_NAME);
  const objectId = new ObjectId(id);

  const result = await collection.findOneAndUpdate(
    { _id: objectId },
    { $set: { status: "seen", updatedAt: new Date() } },
    { returnDocument: "after" },
  );

  return result ? toEnquiry(result) : null;
}
