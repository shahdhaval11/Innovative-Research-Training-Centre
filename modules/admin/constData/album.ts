// Shared by the album modals (client) and the album API validation (server).
export const ALBUM_TITLE_MAX_LENGTH = 150;
export const ALBUM_DESCRIPTION_MAX_LENGTH = 300;

// Applies to album thumbnails and to the images inside an album.
export const ALBUM_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const ALBUM_IMAGE_MIME_TYPES = ["image/jpeg", "image/png"];
export const ALBUM_IMAGE_RULE = "JPG or PNG, up to 2 MB.";

export const ALBUM_VIDEO_MAX_BYTES = 20 * 1024 * 1024;
export const ALBUM_VIDEO_MIME_TYPES = ["video/mp4"];
export const ALBUM_VIDEO_RULE = "MP4 only, up to 20 MB.";
// Videos are uploaded and stored in pieces of this size: each request stays small
// whatever the host's body limit, and each piece is far below MongoDB's 16 MB document limit.
export const ALBUM_VIDEO_CHUNK_BYTES = 2 * 1024 * 1024;

// Images and videos together.
export const ALBUM_MAX_ITEMS = 10;
