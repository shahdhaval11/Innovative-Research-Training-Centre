import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { parsePaginationParams } from "@/lib/pagination";
import { parseAlbumFormData } from "@/modules/admin/services/albumForm";
import { createAlbum, getAlbumsPage } from "@/modules/admin/services/albumService";

// GET /api/admin/albums?page=1&limit=10
export async function GET(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  // Same query as the public gallery (newest first, page clamped into range).
  const { page, limit } = parsePaginationParams(request.nextUrl.searchParams);
  const result = await getAlbumsPage({ page, pageSize: limit });
  return NextResponse.json({
    albums: result.albums,
    pagination: { page: result.page, limit, total: result.total, totalPages: result.totalPages },
  });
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

  const parsed = parseAlbumFormData(formData, { requireThumbnail: true });
  if ("error" in parsed) {
    return NextResponse.json({ message: parsed.error }, { status: 400 });
  }

  try {
    const album = await createAlbum(parsed.data);
    return NextResponse.json({ album }, { status: 201 });
  } catch (error) {
    console.error("Failed to create album:", error);
    return NextResponse.json({ message: "Failed to create album." }, { status: 500 });
  }
}
