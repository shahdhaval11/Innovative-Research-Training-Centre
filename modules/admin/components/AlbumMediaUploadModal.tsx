"use client";

import { useEffect, useRef, useState } from "react";
import { Film, ImagePlus, Play, X } from "lucide-react";
import {
  ALBUM_IMAGE_MAX_BYTES,
  ALBUM_IMAGE_MIME_TYPES,
  ALBUM_IMAGE_RULE,
  ALBUM_MAX_ITEMS,
  ALBUM_VIDEO_MAX_BYTES,
  ALBUM_VIDEO_MIME_TYPES,
  ALBUM_VIDEO_RULE,
} from "@/modules/admin/constData/album";

export type MediaKind = "image" | "video";

export type UploadProgress = {
  done: number; // files finished
  total: number;
  fraction?: number; // progress of the file being uploaded (videos), 0–1
};

const KINDS = {
  image: {
    title: "Add Images",
    noun: "image",
    mimeTypes: ALBUM_IMAGE_MIME_TYPES,
    maxBytes: ALBUM_IMAGE_MAX_BYTES,
    rule: ALBUM_IMAGE_RULE,
    invalid: "only JPG or PNG images up to 2 MB are allowed",
    Icon: ImagePlus,
  },
  video: {
    title: "Add Videos",
    noun: "video",
    mimeTypes: ALBUM_VIDEO_MIME_TYPES,
    maxBytes: ALBUM_VIDEO_MAX_BYTES,
    rule: ALBUM_VIDEO_RULE,
    invalid: "only MP4 videos up to 20 MB are allowed",
    Icon: Film,
  },
} as const;

type Selected = { file: File; url: string };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Shared by "Add Image" and "Add Video".
export default function AlbumMediaUploadModal({
  kind,
  albumTitle,
  remaining,
  progress,
  onUpload,
  onClose,
}: {
  kind: MediaKind;
  albumTitle: string;
  remaining: number; // how many more items (images + videos) the album can take
  progress: UploadProgress | null; // set while uploading
  onUpload: (files: File[]) => void;
  onClose: () => void;
}) {
  const config = KINDS[kind];
  const [selected, setSelected] = useState<Selected[]>([]);
  const [notice, setNotice] = useState("");
  const [dragging, setDragging] = useState(false);
  const uploading = progress !== null;

  // Preview URLs are made in event handlers; release whatever is left when the modal closes.
  const previewUrls = useRef(new Set<string>());
  useEffect(() => {
    const urls = previewUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const room = remaining - selected.length;
  const disabled = room <= 0 || uploading;

  function addFiles(list: FileList | null) {
    if (!list || uploading) return;

    const valid: File[] = [];
    let invalid = 0;
    for (const file of Array.from(list)) {
      if ((config.mimeTypes as readonly string[]).includes(file.type) && file.size <= config.maxBytes) {
        valid.push(file);
      } else {
        invalid++;
      }
    }

    const accepted = valid.slice(0, Math.max(room, 0));
    const messages: string[] = [];
    if (invalid > 0) messages.push(`${plural(invalid, "file")} skipped: ${config.invalid}.`);
    if (valid.length > accepted.length) {
      messages.push(
        `${plural(valid.length - accepted.length, config.noun)} skipped: an album can hold at most ${ALBUM_MAX_ITEMS} images and videos.`,
      );
    }
    setNotice(messages.join(" "));

    const added = accepted.map((file) => {
      const url = URL.createObjectURL(file);
      previewUrls.current.add(url);
      return { file, url };
    });
    setSelected((s) => [...s, ...added]);
  }

  function removeAt(index: number) {
    const { url } = selected[index];
    URL.revokeObjectURL(url);
    previewUrls.current.delete(url);
    setSelected((s) => s.filter((_, i) => i !== index));
    setNotice("");
  }

  let uploadLabel = "Upload";
  if (progress) {
    const current = Math.min(progress.done + 1, progress.total);
    const percent =
      progress.fraction !== undefined ? ` (${Math.round(progress.fraction * 100)}%)` : "";
    uploadLabel = `Uploading ${current} of ${progress.total}${percent}…`;
  } else if (selected.length > 0) {
    uploadLabel = `Upload ${plural(selected.length, config.noun)}`;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-secondary-900/50 p-4"
      onClick={uploading ? undefined : onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-lg bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-secondary-100 px-6 py-4">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-bold text-secondary-800">{config.title}</h2>
            <p className="truncate text-sm text-secondary-500">to {albumTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            aria-label="Close"
            className="text-secondary-400 hover:text-secondary-700 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 space-y-4 overflow-y-auto px-6 py-5">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            className={`flex flex-col items-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors ${
              disabled
                ? "cursor-not-allowed border-secondary-200 bg-secondary-50 text-secondary-400"
                : dragging
                  ? "cursor-pointer border-primary-600 bg-primary-50 text-primary-700"
                  : "cursor-pointer border-secondary-300 text-secondary-600 hover:border-primary-600 hover:text-primary-700"
            }`}
          >
            <config.Icon className="h-8 w-8" />
            <span className="text-sm font-semibold">
              {room <= 0 ? "Album limit reached" : `Click to select ${config.noun}s, or drop them here`}
            </span>
            <span className="text-xs text-secondary-500">
              {config.rule} The album has room for {plural(Math.max(room, 0), "more item")}.
            </span>
            <input
              type="file"
              multiple
              accept={config.mimeTypes.join(",")}
              disabled={disabled}
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>

          {notice && (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-700">{notice}</p>
          )}

          {selected.length > 0 && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {selected.map(({ file, url }, index) => (
                <div
                  key={url}
                  className="relative aspect-square overflow-hidden rounded-md bg-secondary-100"
                >
                  {kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt={file.name} className="h-full w-full object-cover" />
                  ) : (
                    <>
                      <video
                        src={url}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                      <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <span className="rounded-full bg-secondary-900/60 p-2 text-white">
                          <Play className="h-4 w-4" />
                        </span>
                      </span>
                      <span className="absolute inset-x-0 bottom-0 truncate bg-secondary-900/60 px-1.5 py-0.5 text-[10px] text-white">
                        {file.name}
                      </span>
                    </>
                  )}
                  {!uploading && (
                    <button
                      type="button"
                      onClick={() => removeAt(index)}
                      aria-label={`Remove ${file.name}`}
                      className="absolute top-1 right-1 rounded-full bg-white/90 p-1 text-secondary-600 shadow hover:text-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex shrink-0 justify-end gap-3 border-t border-secondary-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="rounded-md px-4 py-2 text-sm font-semibold text-secondary-600 hover:bg-secondary-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onUpload(selected.map((s) => s.file))}
            disabled={selected.length === 0 || uploading}
            className="rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
          >
            {uploadLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
