import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { getAlbum } from "@/modules/admin/services/albumService";
import { getAlbumMedia } from "@/modules/admin/services/albumMediaService";

// The album with its images and videos, for the Manage Album page.
export async function GET(_request: Request, ctx: RouteContext<"/api/admin/albums/[id]/media">) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { id } = await ctx.params;
  const album = await getAlbum(id);

  if (!album) {
    return NextResponse.json({ message: "Album not found." }, { status: 404 });
  }

  const media = await getAlbumMedia(id);
  return NextResponse.json({ album, media });
}
