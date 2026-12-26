import { ObjectId } from "mongodb";
import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { parsePaginationParams } from "@/lib/pagination";
import {
  MAX_BULK_DELETE,
  deleteEnquiries,
  getEnquiriesPage,
} from "@/modules/admin/services/enquiryService";

// GET /api/admin/enquiries?page=1&limit=10
export async function GET(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const result = await getEnquiriesPage(parsePaginationParams(request.nextUrl.searchParams));
  return NextResponse.json(result);
}

// DELETE /api/admin/enquiries  body: { ids: string[] }  (bulk delete)
export async function DELETE(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const ids: unknown = body?.ids;

  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ message: "Select at least one enquiry." }, { status: 400 });
  }
  if (ids.length > MAX_BULK_DELETE) {
    return NextResponse.json(
      { message: `You can delete at most ${MAX_BULK_DELETE} enquiries at once.` },
      { status: 400 },
    );
  }
  if (!ids.every((id): id is string => typeof id === "string" && ObjectId.isValid(id))) {
    return NextResponse.json({ message: "Invalid enquiry id." }, { status: 400 });
  }

  const deletedCount = await deleteEnquiries([...new Set(ids)]);
  return NextResponse.json({ deletedCount });
}
