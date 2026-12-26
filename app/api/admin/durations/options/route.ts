import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { getDurations, isDurationType } from "@/modules/admin/services/durationService";

// GET /api/admin/durations/options?type=internship
// Every duration of a type, for the duration dropdown in the internship form.
export async function GET(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const type = request.nextUrl.searchParams.get("type");
  if (type !== null && !isDurationType(type)) {
    return NextResponse.json({ message: "Invalid type." }, { status: 400 });
  }

  const durations = await getDurations(type ?? undefined);
  return NextResponse.json({ durations });
}
