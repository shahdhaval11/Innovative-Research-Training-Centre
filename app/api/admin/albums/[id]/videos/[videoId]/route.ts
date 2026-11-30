import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { deleteAlbumVideo } from "@/modules/admin/services/albumMediaService";

// Deletes a video, or cancels an upload that is still in progress.
export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/admin/albums/[id]/videos/[videoId]">,
) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { id, videoId } = await ctx.params;

  try {
    const deleted = await deleteAlbumVideo(id, videoId);

    if (!deleted) {
      return NextResponse.json({ message: "Video not found." }, { status: 404 });
    }

    return NextResponse.json({ id: videoId });
  } catch (error) {
    console.error("Failed to delete album video:", error);
    return NextResponse.json({ message: "Failed to delete video." }, { status: 500 });
  }
}
