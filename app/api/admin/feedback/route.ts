import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { parsePaginationParams } from "@/lib/pagination";
import { getFeedbacksPage } from "@/modules/admin/services/feedbackService";

// GET /api/admin/feedback?page=1&limit=10
export async function GET(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const result = await getFeedbacksPage(parsePaginationParams(request.nextUrl.searchParams));
  return NextResponse.json(result);
}
