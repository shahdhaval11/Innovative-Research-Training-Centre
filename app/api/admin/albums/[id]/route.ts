import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { parseAlbumFormData } from "@/modules/admin/services/albumForm";
import { deleteAlbum, updateAlbum } from "@/modules/admin/services/albumService";

export async function PUT(request: Request, ctx: RouteContext<"/api/admin/albums/[id]">) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ message: "Invalid form data." }, { status: 400 });
  }

  const parsed = parseAlbumFormData(formData, { requireThumbnail: false });
  if ("error" in parsed) {
    return NextResponse.json({ message: parsed.error }, { status: 400 });
  }

  const { id } = await ctx.params;

  try {
    const album = await updateAlbum(id, parsed.data);

    if (!album) {
      return NextResponse.json({ message: "Album not found." }, { status: 404 });
    }

    return NextResponse.json({ album });
  } catch (error) {
    console.error("Failed to update album:", error);
    return NextResponse.json({ message: "Failed to update album." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/admin/albums/[id]">) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { id } = await ctx.params;

  try {
    const deleted = await deleteAlbum(id);

    if (!deleted) {
      return NextResponse.json({ message: "Album not found." }, { status: 404 });
    }

    return NextResponse.json({ id });
  } catch (error) {
    console.error("Failed to delete album:", error);
    return NextResponse.json({ message: "Failed to delete album." }, { status: 500 });
  }
}
