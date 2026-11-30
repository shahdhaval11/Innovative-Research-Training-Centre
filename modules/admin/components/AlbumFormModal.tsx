"use client";

import { useEffect, useState } from "react";
import { ImageIcon, Upload, X } from "lucide-react";
import type { Album } from "@/lib/redux/slices/albumsSlice";
import {
  ALBUM_DESCRIPTION_MAX_LENGTH,
  ALBUM_IMAGE_MAX_BYTES,
  ALBUM_IMAGE_MIME_TYPES,
  ALBUM_IMAGE_RULE,
  ALBUM_TITLE_MAX_LENGTH,
} from "@/modules/admin/constData/album";

export type AlbumFormState = Pick<Album, "title" | "description">;

const FIELD =
  "w-full rounded-md border border-secondary-200 px-3 py-2 text-sm text-secondary-800 outline-none focus:border-primary-600";

function Label({ children }: { children: React.ReactNode }) {
  return <label className="mb-1 block text-xs font-semibold text-secondary-600">{children}</label>;
}

// Shared by "Create Album" and "Edit Album": pass `album` to edit.
export default function AlbumFormModal({
  album,
  onSave,
  saving = false,
  onClose,
}: {
  album: Album | null;
  onSave: (data: AlbumFormState, thumbnailFile: File | null) => void;
  saving?: boolean;
  onClose: () => void;
}) {
  const [form, setForm] = useState<AlbumFormState>({
    title: album?.title ?? "",
    description: album?.description ?? "",
  });
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(album?.thumbnail ?? "");
  const [errors, setErrors] = useState<
    Partial<Record<keyof AlbumFormState | "thumbnail", string>>
  >({});

  // Release the object URL made for a newly picked file.
  useEffect(() => {
    if (!preview.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const set = <K extends keyof AlbumFormState>(key: K, value: AlbumFormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  function handleFile(file: File | undefined) {
    if (!file) return;
    if (!ALBUM_IMAGE_MIME_TYPES.includes(file.type)) {
      setErrors((e) => ({ ...e, thumbnail: "Only JPG and PNG images are allowed." }));
      return;
    }
    if (file.size > ALBUM_IMAGE_MAX_BYTES) {
      setErrors((e) => ({ ...e, thumbnail: "Image must be 2 MB or smaller." }));
      return;
    }
    setErrors((e) => ({ ...e, thumbnail: undefined }));
    setThumbnailFile(file);
    setPreview(URL.createObjectURL(file));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.title.trim()) next.title = "Enter the album title.";
    if (!form.description.trim()) next.description = "Enter a short description.";
    if (!album && !thumbnailFile) next.thumbnail = "Upload a thumbnail image.";
    setErrors(next);
    if (Object.keys(next).length === 0) onSave(form, thumbnailFile);
  }

  const err = (key: keyof typeof errors) =>
    errors[key] && <p className="mt-1 text-xs text-red-600">{errors[key]}</p>;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-secondary-900/50 p-4"
      onClick={saving ? undefined : onClose}
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-secondary-100 px-6 py-4">
          <h2 className="font-heading text-lg font-bold text-secondary-800">
            {album ? "Edit Album" : "Create Album"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-secondary-400 hover:text-secondary-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 space-y-4 overflow-y-auto px-6 py-5">
          <div>
            <Label>Title</Label>
            <input
              value={form.title}
              maxLength={ALBUM_TITLE_MAX_LENGTH}
              onChange={(e) => set("title", e.target.value)}
              className={FIELD}
            />
            {err("title")}
          </div>

          <div>
            <Label>Short Description</Label>
            <textarea
              rows={3}
              value={form.description}
              maxLength={ALBUM_DESCRIPTION_MAX_LENGTH}
              onChange={(e) => set("description", e.target.value)}
              className={`${FIELD} resize-none`}
            />
            <p className="mt-1 text-right text-xs text-secondary-400">
              {form.description.length}/{ALBUM_DESCRIPTION_MAX_LENGTH}
            </p>
            {err("description")}
          </div>

          <div>
            <Label>Thumbnail Image</Label>
            <div className="flex items-center gap-4">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="" className="h-20 w-28 rounded-md object-cover" />
              ) : (
                <span className="flex h-20 w-28 items-center justify-center rounded-md bg-secondary-100 text-secondary-400">
                  <ImageIcon className="h-8 w-8" />
                </span>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-secondary-300 px-4 py-2 text-sm font-medium text-secondary-600 hover:border-primary-600 hover:text-primary-700">
                <Upload className="h-4 w-4" />
                {preview ? "Change thumbnail" : "Upload thumbnail"}
                <input
                  type="file"
                  accept={ALBUM_IMAGE_MIME_TYPES.join(",")}
                  className="hidden"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <p className="mt-1 text-xs text-secondary-500">One image. {ALBUM_IMAGE_RULE}</p>
            {err("thumbnail")}
          </div>
        </div>

        <div className="flex shrink-0 justify-end gap-3 border-t border-secondary-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-md px-4 py-2 text-sm font-semibold text-secondary-600 hover:bg-secondary-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
          >
            {saving ? "Saving…" : album ? "Save Changes" : "Create Album"}
          </button>
        </div>
      </form>
    </div>
  );
}
