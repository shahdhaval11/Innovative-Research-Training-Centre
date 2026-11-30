import type { Metadata } from "next";
import ManageGalleryPage from "@/modules/admin/components/ManageGalleryPage";

export const metadata: Metadata = {
  title: "Manage Gallery",
};

export default function Page() {
  return <ManageGalleryPage />;
}
