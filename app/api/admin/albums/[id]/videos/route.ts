import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { getAlbum } from "@/modules/admin/services/albumService";
import { isAllowedAlbumVideo } from "@/modules/admin/services/albumMediaFile";
import { startAlbumVideoUpload } from "@/modules/admin/services/albumMediaService";

// Starts a video upload: body is JSON { fileName, size }. The client then sends the
// pieces to ./[videoId]/chunks/[index] and finishes with ./[videoId]/complete.
export async function POST(request: Request, ctx: RouteContext<"/api/admin/albums/[id]/videos">) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const fileName = typeof body?.fileName === "string" ? body.fileName : "";
  const size = typeof body?.size === "number" ? body.size : NaN;

  if (!isAllowedAlbumVideo(fileName, size)) {
    return NextResponse.json(
      { message: "Videos must be MP4 files up to 20 MB." },
      { status: 400 },
    );
  }

  const { id } = await ctx.params;
  const album = await getAlbum(id);

  if (!album) {
    return NextResponse.json({ message: "Album not found." }, { status: 404 });
  }

  try {
    const result = await startAlbumVideoUpload(album.id, size);

    if ("error" in result) {
      return NextResponse.json({ message: result.error }, { status: 400 });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Failed to start video upload:", error);
    return NextResponse.json({ message: "Failed to upload video." }, { status: 500 });
  }
}
