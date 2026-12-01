import { notFound } from "next/navigation";
import type { Metadata } from "next";
import AlbumDetailPage from "@/modules/gallery/components/AlbumDetailPage";
import { getAlbum } from "@/modules/admin/services/albumService";
import { getAlbumMedia } from "@/modules/admin/services/albumMediaService";

// Albums are managed from the admin panel, so render on every request.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/gallery/[id]">): Promise<Metadata> {
  const { id } = await params;
  const album = await getAlbum(id);
  if (!album) return {};

  return {
    title: album.title,
    description: album.description.slice(0, 160),
  };
}

export default async function Page({ params }: PageProps<"/gallery/[id]">) {
  const { id } = await params;
  const album = await getAlbum(id);
  if (!album) notFound();

  const media = await getAlbumMedia(id);

  return (
    <AlbumDetailPage
      album={{
        id: album.id,
        title: album.title,
        description: album.description,
        thumbnail: album.thumbnail,
      }}
      media={media.map(({ id, type, url }) => ({ id, type, url }))}
    />
  );
}
