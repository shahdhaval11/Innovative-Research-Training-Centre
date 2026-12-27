import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { parsePaginationParams } from "@/lib/pagination";
import { parseInternshipFormData } from "@/modules/admin/services/internshipForm";
import { internshipDurationsExist } from "@/modules/admin/services/durationService";
import {
  DuplicateSlugError,
  createInternship,
  getInternshipsPage,
} from "@/modules/admin/services/internshipService";

// GET /api/admin/internships?page=1&limit=10
export async function GET(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const result = await getInternshipsPage(parsePaginationParams(request.nextUrl.searchParams));
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ message: "Invalid form data." }, { status: 400 });
  }

  const parsed = parseInternshipFormData(formData);
  if ("error" in parsed) {
    return NextResponse.json({ message: parsed.error }, { status: 400 });
  }

  if (!(await internshipDurationsExist(parsed.data.phases.map((p) => p.durationId)))) {
    return NextResponse.json(
      { message: "A selected duration no longer exists. Refresh and try again." },
      { status: 400 },
    );
  }

  try {
    const internship = await createInternship(parsed.data);
    return NextResponse.json({ internship }, { status: 201 });
  } catch (error) {
    if (error instanceof DuplicateSlugError) {
      return NextResponse.json(
        { message: "An internship with this title already exists." },
        { status: 409 },
      );
    }
    console.error("Failed to create internship:", error);
    return NextResponse.json({ message: "Failed to create internship." }, { status: 500 });
  }
}
