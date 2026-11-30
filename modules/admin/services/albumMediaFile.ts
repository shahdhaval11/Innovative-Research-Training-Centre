import path from "path";
import { ALBUM_IMAGE_MAX_BYTES, ALBUM_VIDEO_MAX_BYTES } from "../constData/album";

// The only file types accepted for album thumbnails and album images.
const IMAGE_CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

export function getAlbumImageContentType(file: File): string | null {
  return IMAGE_CONTENT_TYPES[path.extname(file.name || "").toLowerCase()] ?? null;
}

export function isAllowedAlbumImage(file: File): boolean {
  return getAlbumImageContentType(file) !== null && file.size <= ALBUM_IMAGE_MAX_BYTES;
}

export const ALBUM_VIDEO_CONTENT_TYPE = "video/mp4";

// Checked when a video upload starts; the bytes themselves are checked by isMp4Header.
export function isAllowedAlbumVideo(fileName: string, size: number): boolean {
  return (
    path.extname(fileName).toLowerCase() === ".mp4" &&
    Number.isInteger(size) &&
    size > 0 &&
    size <= ALBUM_VIDEO_MAX_BYTES
  );
}

// Every MP4 file starts with an "ftyp" box: 4 size bytes, then the ASCII text "ftyp".
export function isMp4Header(bytes: Uint8Array): boolean {
  return bytes.length >= 8 && Buffer.from(bytes.subarray(4, 8)).toString("ascii") === "ftyp";
}
