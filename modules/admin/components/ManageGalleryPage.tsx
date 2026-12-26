"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Images, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { useAppDispatch, useAppSelector } from "@/lib/redux/hooks";
import {
  createAlbum,
  deleteAlbum,
  fetchAlbums,
  updateAlbum,
  type Album,
} from "@/lib/redux/slices/albumsSlice";
import { DEFAULT_PAGE_LIMIT } from "@/lib/pagination";
import AdminPagination from "./AdminPagination";
import AlbumFormModal, { type AlbumFormState } from "./AlbumFormModal";
import ConfirmDeleteModal from "./ConfirmDeleteModal";

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ManageGalleryPage() {
  const dispatch = useAppDispatch();
  const { items, pagination, status, error } = useAppSelector((state) => state.albums);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Album | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Album | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  useEffect(() => {
    dispatch(fetchAlbums({ page: 1, limit: DEFAULT_PAGE_LIMIT }));
  }, [dispatch]);

  function loadPage(page: number) {
    dispatch(fetchAlbums({ page, limit: pagination.limit }));
  }

  // First load (nothing to show yet) vs. changing pages (keep the current rows visible).
  const isInitialLoading = status === "loading" && items.length === 0;
  const isPageLoading = status === "loading" && items.length > 0;

  function openForm(album: Album | null) {
    setEditing(album);
    setFormOpen(true);
  }

  async function handleSave(data: AlbumFormState, thumbnailFile: File | null) {
    const formData = new FormData();
    formData.set("title", data.title.trim());
    formData.set("description", data.description.trim());
    if (thumbnailFile) formData.set("thumbnail", thumbnailFile);

    setSaving(true);
    try {
      if (editing) {
        await dispatch(updateAlbum({ id: editing.id, formData })).unwrap();
        toast.success("Album updated.");
      } else {
        await dispatch(createAlbum(formData)).unwrap();
        toast.success("Album created.");
        // Newest first, so the new album is at the top of page 1.
        loadPage(1);
      }
      setFormOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save album.");
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;

    setDeletingBusy(true);
    try {
      await dispatch(deleteAlbum(deleting.id)).unwrap();
      toast.success("Album deleted.");
      setDeleting(null);
      // Refill this page from the server; it steps back a page if this one is now empty.
      loadPage(pagination.page);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete album.");
    } finally {
      setDeletingBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-secondary-800">
            Manage Gallery
          </h1>
          <p className="mt-1 text-sm text-secondary-500">
            Create, edit and remove the albums shown in the gallery.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openForm(null)}
          className="inline-flex shrink-0 items-center gap-2 rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Create Album
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-secondary-100 bg-white shadow-sm">
        {isInitialLoading && <p className="p-6 text-sm text-secondary-500">Loading albums…</p>}

        {status === "failed" && (
          <p className="p-6 text-sm text-red-600">{error ?? "Failed to load albums."}</p>
        )}

        {status === "succeeded" && items.length === 0 && (
          <div className="flex flex-col items-center gap-2 p-12 text-center text-secondary-400">
            <Images className="h-8 w-8" />
            <p className="text-sm">No album found.</p>
          </div>
        )}

        {status !== "failed" && items.length > 0 && (
          <>
            <div
              className={`overflow-x-auto transition-opacity ${isPageLoading ? "pointer-events-none opacity-50" : ""}`}
              aria-busy={isPageLoading}
            >
              <table className="w-full text-left text-sm">
                <thead className="border-b border-secondary-100 bg-secondary-50 text-xs tracking-wide text-secondary-500 uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Thumbnail</th>
                    <th className="px-5 py-3 font-semibold">Name</th>
                    <th className="px-5 py-3 font-semibold">Description</th>
                    <th className="px-5 py-3 font-semibold">Created Date</th>
                    <th className="px-5 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-secondary-100">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-secondary-50">
                      <td className="px-5 py-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.thumbnail}
                          alt=""
                          className="h-12 w-16 rounded-md bg-secondary-100 object-cover"
                        />
                      </td>
                      <td className="max-w-[14rem] px-5 py-3 font-medium text-secondary-800">
                        <p className="line-clamp-2 [overflow-wrap:anywhere]">{item.title}</p>
                      </td>
                      <td className="max-w-md px-5 py-3 text-secondary-600">
                        <p className="line-clamp-2 [overflow-wrap:anywhere]">{item.description}</p>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-secondary-600">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <Link
                          href={`/admin/gallery/${item.id}`}
                          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-secondary-600 hover:bg-secondary-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => openForm(item)}
                          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-secondary-600 hover:bg-secondary-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(item)}
                          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination
              pagination={pagination}
              onPageChange={loadPage}
              disabled={isPageLoading}
              itemLabel="albums"
            />
          </>
        )}
      </div>

      {formOpen && (
        <AlbumFormModal
          album={editing}
          onSave={handleSave}
          saving={saving}
          onClose={() => setFormOpen(false)}
        />
      )}

      {deleting && (
        <ConfirmDeleteModal
          title="Delete album?"
          message={`"${deleting.title}" and all of its images and videos will be permanently removed.`}
          busy={deletingBusy}
          onConfirm={handleConfirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
