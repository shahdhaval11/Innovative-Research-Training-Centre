import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { deleteAlbumImage } from "@/modules/admin/services/albumMediaService";

export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/admin/albums/[id]/images/[imageId]">,
) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { id, imageId } = await ctx.params;

  try {
    const deleted = await deleteAlbumImage(id, imageId);

    if (!deleted) {
      return NextResponse.json({ message: "Image not found." }, { status: 404 });
    }

    return NextResponse.json({ id: imageId });
  } catch (error) {
    console.error("Failed to delete album image:", error);
    return NextResponse.json({ message: "Failed to delete image." }, { status: 500 });
  }
}
