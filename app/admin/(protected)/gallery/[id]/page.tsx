import type { Metadata } from "next";
import ManageAlbumMediaPage from "@/modules/admin/components/ManageAlbumMediaPage";

export const metadata: Metadata = {
  title: "Manage Album",
};

export default async function Page({ params }: PageProps<"/admin/gallery/[id]">) {
  const { id } = await params;
  return <ManageAlbumMediaPage albumId={id} />;
}
