import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { parsePaginationParams } from "@/lib/pagination";
import { getInternshipRegistrationsPage } from "@/modules/admin/services/internshipRegistrationService";

// GET /api/admin/internship-registrations?page=1&limit=10
export async function GET(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const result = await getInternshipRegistrationsPage(
    parsePaginationParams(request.nextUrl.searchParams),
  );
  return NextResponse.json(result);
}
