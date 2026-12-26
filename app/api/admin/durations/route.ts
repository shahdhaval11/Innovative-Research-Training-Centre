import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { parsePaginationParams } from "@/lib/pagination";
import {
  createDuration,
  getDurationsPage,
  isDurationType,
  parseDurationInput,
} from "@/modules/admin/services/durationService";
import { countInternshipsByDuration } from "@/modules/admin/services/internshipService";

// GET /api/admin/durations?type=internship&page=1&limit=10
export async function GET(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const type = searchParams.get("type");
  if (type !== null && !isDurationType(type)) {
    return NextResponse.json({ message: "Invalid type." }, { status: 400 });
  }

  const result = await getDurationsPage(parsePaginationParams(searchParams), type ?? undefined);
  // How many internships use each row, so the table can show it and guard deletes.
  const counts = await countInternshipsByDuration(result.durations.map((d) => d.id));
  return NextResponse.json({
    ...result,
    durations: result.durations.map((d) => ({ ...d, internshipCount: counts.get(d.id) ?? 0 })),
  });
}

export async function POST(request: Request) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = parseDurationInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ message: parsed.error }, { status: 400 });
  }
  if (!isDurationType(body?.type)) {
    return NextResponse.json({ message: "Invalid type." }, { status: 400 });
  }

  try {
    const created = await createDuration({ ...parsed.data, type: body.type });
    return NextResponse.json({ duration: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to create duration:", error);
    return NextResponse.json({ message: "Failed to create duration." }, { status: 500 });
  }
}
