import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { getEventOptions, isEventOptionFilter } from "@/modules/admin/services/eventService";

// GET /api/admin/events/options?filter=active|completed
// Every matching event (id, title, type, dates, status) for the admin dropdowns.
export async function GET(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const filter = request.nextUrl.searchParams.get("filter");
  if (filter !== null && !isEventOptionFilter(filter)) {
    return NextResponse.json({ message: "Invalid filter." }, { status: 400 });
  }

  const events = await getEventOptions(filter ?? undefined);
  return NextResponse.json({ events });
}
