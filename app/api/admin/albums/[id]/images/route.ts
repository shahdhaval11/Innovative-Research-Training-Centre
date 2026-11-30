import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { getAlbum } from "@/modules/admin/services/albumService";
import { isAllowedAlbumImage } from "@/modules/admin/services/albumMediaFile";
import { addAlbumImages } from "@/modules/admin/services/albumMediaService";

// Accepts one or more files under the "images" field.
export async function POST(request: Request, ctx: RouteContext<"/api/admin/albums/[id]/images">) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ message: "Invalid form data." }, { status: 400 });
  }

  const files = formData
    .getAll("images")
    .filter((value): value is File => value instanceof File && value.size > 0);

  if (files.length === 0) {
    return NextResponse.json({ message: "Select at least one image." }, { status: 400 });
  }
  if (!files.every(isAllowedAlbumImage)) {
    return NextResponse.json(
      { message: "Images must be JPG or PNG files up to 2 MB each." },
      { status: 400 },
    );
  }

  const { id } = await ctx.params;
  const album = await getAlbum(id);

  if (!album) {
    return NextResponse.json({ message: "Album not found." }, { status: 404 });
  }

  try {
    const result = await addAlbumImages(album.id, files);

    if ("error" in result) {
      return NextResponse.json({ message: result.error }, { status: 400 });
    }

    return NextResponse.json({ media: result.images }, { status: 201 });
  } catch (error) {
    console.error("Failed to upload album images:", error);
    return NextResponse.json({ message: "Failed to upload images." }, { status: 500 });
  }
}
