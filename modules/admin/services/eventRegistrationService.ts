import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { resolvePagination, type PaginationMeta, type PaginationParams } from "@/lib/pagination";
import { EVENT_REGISTRATION_COLLECTION_NAME } from "@/modules/events/services/eventRegistrationService";
import { SCREENSHOT_COLLECTION_NAME } from "@/modules/internship/services/internshipRegistrationService";

type EventRegistrationDocument = {
  _id: ObjectId;
  type: string; // "Event" | "Workshop"
  eventId: string;
  eventName: string;
  fees: number;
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
  paymentScreenshotPath: string | null; // null for free events
  created_at: Date;
  status: string;
};

export type EventRegistration = Omit<EventRegistrationDocument, "_id" | "created_at"> & {
  id: string;
  createdAt: string;
};

function toRegistration({ _id, created_at, ...rest }: EventRegistrationDocument): EventRegistration {
  return { ...rest, id: _id.toString(), createdAt: new Date(created_at).toISOString() };
}

// One page of event registrations, newest first.
export async function getEventRegistrationsPage(
  params: PaginationParams,
): Promise<{ registrations: EventRegistration[]; pagination: PaginationMeta }> {
  const collection = (await getDb()).collection<EventRegistrationDocument>(
    EVENT_REGISTRATION_COLLECTION_NAME,
  );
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

// Not paginated: the Send Certificate modal lists (and can select) every registrant of an event.

export async function getEventRegistrationsByEvent(eventId: string): Promise<EventRegistration[]> {
  const docs = await (await getDb())
    .collection<EventRegistrationDocument>(EVENT_REGISTRATION_COLLECTION_NAME)
    .find({ eventId })
    .sort({ fullName: 1 })
    .toArray();

  return docs.map(toRegistration);
}

export async function deleteEventRegistration(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  const db = await getDb();
  const deleted = await db
    .collection<EventRegistrationDocument>(EVENT_REGISTRATION_COLLECTION_NAME)
    .findOneAndDelete({ _id: new ObjectId(id) });
  if (!deleted) return false;

  const storedId = deleted.paymentScreenshotPath?.match(
    /^\/api\/internship\/screenshot\/([a-f0-9]{24})$/,
  )?.[1];
  if (storedId) {
    await db
      .collection(SCREENSHOT_COLLECTION_NAME)
      .deleteOne({ _id: new ObjectId(storedId) })
      .catch(() => {});
  }

  return true;
}
