import type { Metadata } from "next";
import GalleryPage from "@/modules/gallery/components/GalleryPage";
import { getAlbumsPage } from "@/modules/admin/services/albumService";
import { GALLERY_PAGE_SIZE, GALLERY_QUERY_MAX_LENGTH } from "@/modules/gallery/constData";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photos and videos from NanoNova's training programs, workshops and events.",
};

// Albums are managed from the admin panel, so render on every request.
export const dynamic = "force-dynamic";

const firstValue = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? "";

// URL: /gallery?page=2&q=workshop
export default async function Page({ searchParams }: PageProps<"/gallery">) {
  const params = await searchParams;
  const query = firstValue(params.q).trim().slice(0, GALLERY_QUERY_MAX_LENGTH);
  const page = Number(firstValue(params.page)) || 1;

  const result = await getAlbumsPage({ page, pageSize: GALLERY_PAGE_SIZE, query });

  return (
    <GalleryPage
      albums={result.albums.map(({ id, title, description, thumbnail }) => ({
        id,
        title,
        description,
        thumbnail,
      }))}
      query={query}
      page={result.page}
      totalPages={result.totalPages}
      total={result.total}
      pageSize={GALLERY_PAGE_SIZE}
    />
  );
}
