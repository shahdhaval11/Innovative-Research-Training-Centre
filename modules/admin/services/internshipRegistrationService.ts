import path from "path";
import { unlink } from "fs/promises";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { resolvePagination, type PaginationMeta, type PaginationParams } from "@/lib/pagination";

export const INTERNSHIP_REGISTRATIONS_COLLECTION_NAME = "student_internship_registrations";
const COLLECTION_NAME = INTERNSHIP_REGISTRATIONS_COLLECTION_NAME;

type InternshipRegistrationDocument = {
  _id: ObjectId;
  type: string;
  internshipId: number | string;
  internshipName: string;
  programMode: string | null;
  // Not set on registrations made before internships had phases.
  phaseLabel?: string | null;
  phaseTitle?: string | null;
  phaseAmount?: number | null;
  fullName: string;
  dob: string | null;
  gender: string;
  mobile: string;
  email: string;
  city: string;
  state: string;
  currentStatus: string;
  currentStatusOther: string | null;
  highestQualification: string;
  highestQualificationOther: string | null;
  subject: string;
  yearOrPassout: string | null;
  college: string;
  affiliation: string | null;
  consent: boolean;
  paymentScreenshotPath: string;
  created_at: Date;
  status: string;
};

export type InternshipRegistration = {
  id: string;
  type: string;
  internshipId: number | string;
  internshipName: string;
  programMode: string | null;
  // Not set on registrations made before internships had phases.
  phaseLabel?: string | null;
  phaseTitle?: string | null;
  phaseAmount?: number | null;
  fullName: string;
  dob: string | null;
  gender: string;
  mobile: string;
  email: string;
  city: string;
  state: string;
  currentStatus: string;
  currentStatusOther: string | null;
  highestQualification: string;
  highestQualificationOther: string | null;
  subject: string;
  yearOrPassout: string | null;
  college: string;
  affiliation: string | null;
  consent: boolean;
  paymentScreenshotPath: string;
  createdAt: string;
  status: string;
};

function toRegistration(doc: InternshipRegistrationDocument): InternshipRegistration {
  return {
    id: doc._id.toString(),
    type: doc.type,
    internshipId: doc.internshipId,
    internshipName: doc.internshipName,
    programMode: doc.programMode,
    phaseLabel: doc.phaseLabel ?? null,
    phaseTitle: doc.phaseTitle ?? null,
    phaseAmount: doc.phaseAmount ?? null,
    fullName: doc.fullName,
    dob: doc.dob,
    gender: doc.gender,
    mobile: doc.mobile,
    email: doc.email,
    city: doc.city,
    state: doc.state,
    currentStatus: doc.currentStatus,
    currentStatusOther: doc.currentStatusOther,
    highestQualification: doc.highestQualification,
    highestQualificationOther: doc.highestQualificationOther,
    subject: doc.subject,
    yearOrPassout: doc.yearOrPassout,
    college: doc.college,
    affiliation: doc.affiliation,
    consent: doc.consent,
    paymentScreenshotPath: doc.paymentScreenshotPath,
    createdAt: new Date(doc.created_at).toISOString(),
    status: doc.status,
  };
}

// One page of internship registrations, newest first.
export async function getInternshipRegistrationsPage(
  params: PaginationParams,
): Promise<{ registrations: InternshipRegistration[]; pagination: PaginationMeta }> {
  const collection = (await getDb()).collection<InternshipRegistrationDocument>(COLLECTION_NAME);
  const total = await collection.countDocuments({});
  const { skip, ...pagination } = resolvePagination(total, params);

  const docs = await collection
    .find({})
    .sort({ created_at: -1, _id: -1 })
    .skip(skip)
    .limit(pagination.limit)
    .toArray();

  return { registrations: docs.map(toRegistration), pagination };
}

export async function deleteInternshipRegistration(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  const db = await getDb();
  const collection = db.collection<InternshipRegistrationDocument>(COLLECTION_NAME);
  const objectId = new ObjectId(id);

  const doc = await collection.findOne({ _id: objectId });
  if (!doc) return false;

  await collection.deleteOne({ _id: objectId });

  const storedId = doc.paymentScreenshotPath?.match(/^\/api\/internship\/screenshot\/([a-f0-9]{24})$/)?.[1];
  if (storedId) {
    await db
      .collection("internship_payment_screenshots")
      .deleteOne({ _id: new ObjectId(storedId) })
      .catch(() => {});
  } else if (doc.paymentScreenshotPath) {
    const filePath = path.join(process.cwd(), "public", doc.paymentScreenshotPath);
    await unlink(filePath).catch(() => {});
  }

  return true;
}
