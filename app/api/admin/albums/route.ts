import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { parseAlbumFormData } from "@/modules/admin/services/albumForm";
import { createAlbum, getAlbums } from "@/modules/admin/services/albumService";

export async function GET() {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const albums = await getAlbums();
  return NextResponse.json({ albums });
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
