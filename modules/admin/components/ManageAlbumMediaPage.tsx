"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Film, Images, Play, Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { useAppDispatch, useAppSelector } from "@/lib/redux/hooks";
import {
  albumMediaAdded,
  deleteAlbumMedia,
  fetchAlbumMedia,
  uploadAlbumImages,
  uploadAlbumVideoFile,
  type AlbumMedia,
} from "@/lib/redux/slices/albumMediaSlice";
import { ALBUM_MAX_ITEMS } from "@/modules/admin/constData/album";
import AlbumMediaUploadModal, { type MediaKind, type UploadProgress } from "./AlbumMediaUploadModal";
import ConfirmDeleteModal from "./ConfirmDeleteModal";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function ManageAlbumMediaPage({ albumId }: { albumId: string }) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.albumMedia);
  // Ignore state left over from a different album until this one loads.
  const current = state.albumId === albumId;
  const album = current ? state.album : null;
  const items = current ? state.items : [];
  const status = current ? state.status : "loading";

  const [uploadKind, setUploadKind] = useState<MediaKind | null>(null);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [deleting, setDeleting] = useState<AlbumMedia | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  useEffect(() => {
    dispatch(fetchAlbumMedia(albumId));
  }, [dispatch, albumId]);

  const remaining = ALBUM_MAX_ITEMS - items.length;
  const full = remaining <= 0;
  const imageCount = items.filter((item) => item.type === "image").length;
  const videoCount = items.length - imageCount;

  // Files go up one at a time (videos in pieces), so every request stays small
  // whatever the host's body limit.
  async function uploadOne(kind: MediaKind, file: File, onFraction: (f: number) => void) {
    if (kind === "image") {
      const formData = new FormData();
      formData.append("images", file);
      await dispatch(uploadAlbumImages({ albumId, formData })).unwrap();
    } else {
      const video = await uploadAlbumVideoFile(albumId, file, onFraction);
      dispatch(albumMediaAdded({ albumId, items: [video] }));
    }
  }

  async function handleUpload(kind: MediaKind, files: File[]) {
    const total = files.length;
    let done = 0;
    setProgress({ done, total });
    try {
      for (const file of files) {
        await uploadOne(kind, file, (fraction) => setProgress({ done, total, fraction }));
        done++;
        setProgress({ done, total });
      }
      toast.success(`${plural(done, kind)} uploaded.`);
      setUploadKind(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : `Failed to upload ${kind}s.`;
      toast.error(done > 0 ? `Uploaded ${done} of ${total}. ${message}` : message);
      if (done > 0) setUploadKind(null);
    } finally {
      setProgress(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;

    setDeletingBusy(true);
    try {
      await dispatch(deleteAlbumMedia({ albumId, item: deleting })).unwrap();
      toast.success(deleting.type === "image" ? "Image deleted." : "Video deleted.");
      setDeleting(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to delete ${deleting.type}.`);
    } finally {
      setDeletingBusy(false);
    }
  }

  const addButton =
    "inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50";
  const fullTitle = full ? `An album can hold at most ${ALBUM_MAX_ITEMS} images and videos.` : undefined;

  return (
    <div>
      <Link
        href="/admin/gallery"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-secondary-500 hover:text-primary-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Gallery
      </Link>

      {status === "loading" && <p className="text-sm text-secondary-500">Loading album…</p>}

      {status === "failed" && (
        <p className="rounded-lg border border-secondary-100 bg-white p-6 text-sm text-red-600 shadow-sm">
          {state.error ?? "Failed to load album."}
        </p>
      )}

      {status === "succeeded" && album && (
        <>
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-secondary-400 uppercase">
                Album
              </p>
              <h1 className="font-heading text-2xl font-extrabold text-secondary-800 [overflow-wrap:anywhere]">
                {album.title}
              </h1>
              <p className="mt-1 text-sm text-secondary-500 [overflow-wrap:anywhere]">
                {album.description}
              </p>
              <p className="mt-2 text-xs font-semibold text-secondary-600">
                {items.length} of {ALBUM_MAX_ITEMS} items · {plural(imageCount, "image")},{" "}
                {plural(videoCount, "video")}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => setUploadKind("image")}
                disabled={full}
                title={fullTitle}
                className={`${addButton} bg-primary-600 text-white hover:bg-primary-700`}
              >
                <Plus className="h-4 w-4" />
                Add Image
              </button>
              <button
                type="button"
                onClick={() => setUploadKind("video")}
                disabled={full}
                title={fullTitle}
                className={`${addButton} border border-primary-600 text-primary-700 hover:bg-primary-50`}
              >
                <Film className="h-4 w-4" />
                Add Video
              </button>
            </div>
          </div>

          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-secondary-100 bg-white p-12 text-center text-secondary-400 shadow-sm">
              <Images className="h-8 w-8" />
              <p className="text-sm">No images or videos in this album yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className="group relative aspect-square overflow-hidden rounded-lg border border-secondary-100 bg-secondary-100 shadow-sm"
                >
                  <a href={item.url} target="_blank" rel="noreferrer" className="block h-full">
                    {item.type === "image" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.url}
                        alt={`${album.title} image ${index + 1}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      />
                    ) : (
                      <>
                        {/* #t=0.1 makes browsers (incl. iOS Safari) show the first frame */}
                        <video
                          src={`${item.url}#t=0.1`}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <span className="rounded-full bg-secondary-900/60 p-3 text-white transition-transform group-hover:scale-110">
                            <Play className="h-6 w-6" />
                          </span>
                        </span>
                      </>
                    )}
                  </a>
                  <button
                    type="button"
                    onClick={() => setDeleting(item)}
                    aria-label={`Delete ${item.type} ${index + 1}`}
                    className="absolute top-2 right-2 rounded-full bg-white/90 p-1.5 text-red-600 shadow hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {uploadKind && (
            <AlbumMediaUploadModal
              key={uploadKind}
              kind={uploadKind}
              albumTitle={album.title}
              remaining={remaining}
              progress={progress}
              onUpload={(files) => handleUpload(uploadKind, files)}
              onClose={() => setUploadKind(null)}
            />
          )}
        </>
      )}

      {deleting && (
        <ConfirmDeleteModal
          title={deleting.type === "image" ? "Delete image?" : "Delete video?"}
          message={`This ${deleting.type} will be permanently removed from the album.`}
          busy={deletingBusy}
          onConfirm={handleConfirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
