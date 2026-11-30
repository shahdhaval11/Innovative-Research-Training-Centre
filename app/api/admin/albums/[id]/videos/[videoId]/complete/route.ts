import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import {
  completeAlbumVideoUpload,
  getUploadingVideo,
} from "@/modules/admin/services/albumMediaService";

// Finishes a video upload once every piece has been stored.
export async function POST(
  _request: Request,
  ctx: RouteContext<"/api/admin/albums/[id]/videos/[videoId]/complete">,
) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { id, videoId } = await ctx.params;
  const video = await getUploadingVideo(id, videoId);

  if (!video) {
    return NextResponse.json({ message: "Upload not found." }, { status: 404 });
  }

  try {
    const result = await completeAlbumVideoUpload(video);

    if ("error" in result) {
      return NextResponse.json({ message: result.error }, { status: 400 });
    }

    return NextResponse.json({ media: result.video });
  } catch (error) {
    console.error("Failed to finish video upload:", error);
    return NextResponse.json({ message: "Failed to upload video." }, { status: 500 });
  }
}
