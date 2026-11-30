import type { AlbumInput } from "./albumService";
import { isAllowedAlbumImage } from "./albumMediaFile";
import { ALBUM_DESCRIPTION_MAX_LENGTH, ALBUM_TITLE_MAX_LENGTH } from "../constData/album";

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

// Shared by the create and update routes. A thumbnail is only required on create.
export function parseAlbumFormData(
  formData: FormData,
  { requireThumbnail }: { requireThumbnail: boolean },
): { data: AlbumInput } | { error: string } {
  const title = readString(formData, "title");
  const description = readString(formData, "description");
  const thumbnail = formData.get("thumbnail");

  if (
    !title ||
    !description ||
    title.length > ALBUM_TITLE_MAX_LENGTH ||
    description.length > ALBUM_DESCRIPTION_MAX_LENGTH
  ) {
    return { error: "Missing or invalid fields." };
  }

  const thumbnailFile = thumbnail instanceof File && thumbnail.size > 0 ? thumbnail : null;
  if (!thumbnailFile && requireThumbnail) {
    return { error: "Thumbnail image is required." };
  }
  if (thumbnailFile && !isAllowedAlbumImage(thumbnailFile)) {
    return { error: "Thumbnail must be a JPG or PNG file up to 2 MB." };
  }

  return { data: { title, description, thumbnail: thumbnailFile } };
}
