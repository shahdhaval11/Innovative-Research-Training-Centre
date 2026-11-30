import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { isMp4Header } from "@/modules/admin/services/albumMediaFile";
import {
  expectedChunkBytes,
  getUploadingVideo,
  saveAlbumVideoChunk,
} from "@/modules/admin/services/albumMediaService";

// Stores one piece of a video upload. The body is the raw bytes of that piece.
export async function PUT(
  request: Request,
  ctx: RouteContext<"/api/admin/albums/[id]/videos/[videoId]/chunks/[index]">,
) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { id, videoId, index } = await ctx.params;
  const video = await getUploadingVideo(id, videoId);

  if (!video) {
    return NextResponse.json({ message: "Upload not found." }, { status: 404 });
  }

  const n = Number(index);
  if (!Number.isInteger(n) || n < 0 || n >= video.chunkCount) {
    return NextResponse.json({ message: "Invalid part number." }, { status: 400 });
  }

  const bytes = new Uint8Array(await request.arrayBuffer().catch(() => new ArrayBuffer(0)));
  if (bytes.length !== expectedChunkBytes(video, n)) {
    return NextResponse.json({ message: "Invalid part size." }, { status: 400 });
  }
  if (n === 0 && !isMp4Header(bytes)) {
    return NextResponse.json({ message: "The file is not a valid MP4 video." }, { status: 400 });
  }

  try {
    await saveAlbumVideoChunk(video, n, bytes);
    return NextResponse.json({ index: n });
  } catch (error) {
    console.error("Failed to store video part:", error);
    return NextResponse.json({ message: "Failed to upload video." }, { status: 500 });
  }
}
