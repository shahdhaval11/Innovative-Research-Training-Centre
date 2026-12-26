import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { parsePaginationParams } from "@/lib/pagination";
import { getEventRegistrationsPage } from "@/modules/admin/services/eventRegistrationService";

// GET /api/admin/event-registrations?page=1&limit=10
export async function GET(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const result = await getEventRegistrationsPage(
    parsePaginationParams(request.nextUrl.searchParams),
  );
  return NextResponse.json(result);
}
