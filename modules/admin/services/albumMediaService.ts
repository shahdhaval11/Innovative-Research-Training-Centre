import { ObjectId, type Binary } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { ALBUM_MAX_ITEMS, ALBUM_VIDEO_CHUNK_BYTES } from "../constData/album";
import { ALBUM_VIDEO_CONTENT_TYPE, getAlbumImageContentType } from "./albumMediaFile";

// Images: one document per image, holding its bytes. Listings leave out `data`.
export const ALBUM_IMAGE_COLLECTION_NAME = "album_images";
export const ALBUM_IMAGE_URL_PREFIX = "/api/gallery/image";

// Videos can be larger than MongoDB's 16 MB document limit, so each video is one
// metadata document plus its bytes split into ALBUM_VIDEO_CHUNK_BYTES pieces.
export const ALBUM_VIDEO_COLLECTION_NAME = "album_videos";
export const ALBUM_VIDEO_CHUNK_COLLECTION_NAME = "album_video_chunks";
export const ALBUM_VIDEO_URL_PREFIX = "/api/gallery/video";

// An upload that hasn't finished in this time is treated as abandoned.
const STALE_UPLOAD_MS = 60 * 60 * 1000;

type AlbumImageDocument = {
  _id: ObjectId;
  albumId: ObjectId;
  data: Buffer | Binary;
  contentType: string;
  createdAt: Date;
};

export type AlbumVideoDocument = {
  _id: ObjectId;
  albumId: ObjectId;
  contentType: string;
  size: number;
  chunkCount: number;
  status: "uploading" | "ready";
  createdAt: Date;
  updatedAt: Date;
};

export type AlbumVideoChunkDocument = {
  _id: ObjectId;
  videoId: ObjectId;
  n: number;
  data: Buffer | Binary;
};

export type AlbumMedia = {
  id: string;
  type: "image" | "video";
  url: string;
  createdAt: string;
};

function toImageMedia(doc: Pick<AlbumImageDocument, "_id" | "createdAt">): AlbumMedia {
  const id = doc._id.toString();
  return {
    id,
    type: "image",
    url: `${ALBUM_IMAGE_URL_PREFIX}/${id}`,
    createdAt: doc.createdAt.toISOString(),
  };
}

function toVideoMedia(doc: Pick<AlbumVideoDocument, "_id" | "createdAt">): AlbumMedia {
  const id = doc._id.toString();
  return {
    id,
    type: "video",
    url: `${ALBUM_VIDEO_URL_PREFIX}/${id}`,
    createdAt: doc.createdAt.toISOString(),
  };
}

async function images() {
  return (await getDb()).collection<AlbumImageDocument>(ALBUM_IMAGE_COLLECTION_NAME);
}

async function videos() {
  return (await getDb()).collection<AlbumVideoDocument>(ALBUM_VIDEO_COLLECTION_NAME);
}

let chunkIndexReady: Promise<string> | null = null;

export async function videoChunks() {
  const collection = (await getDb()).collection<AlbumVideoChunkDocument>(
    ALBUM_VIDEO_CHUNK_COLLECTION_NAME,
  );
  // Makes chunk lookups fast and stops a piece from being stored twice.
  chunkIndexReady ??= collection.createIndex({ videoId: 1, n: 1 }, { unique: true });
  await chunkIndexReady;
  return collection;
}

const staleBefore = () => new Date(Date.now() - STALE_UPLOAD_MS);

// Finished videos, plus uploads still in progress (they hold their slot until they finish).
const countedVideosFilter = (albumId: ObjectId) => ({
  albumId,
  $or: [{ status: "ready" as const }, { createdAt: { $gte: staleBefore() } }],
});

async function countAlbumMedia(albumId: ObjectId): Promise<number> {
  const [imageCount, videoCount] = await Promise.all([
    (await images()).countDocuments({ albumId }),
    (await videos()).countDocuments(countedVideosFilter(albumId)),
  ]);
  return imageCount + videoCount;
}

function limitError(remaining: number): string {
  return remaining <= 0
    ? `This album already has the maximum of ${ALBUM_MAX_ITEMS} images and videos.`
    : `This album has room for ${remaining} more item${remaining === 1 ? "" : "s"} (maximum ${ALBUM_MAX_ITEMS} images and videos).`;
}

async function deleteVideos(filter: { _id: ObjectId } | { albumId: ObjectId }): Promise<number> {
  const collection = await videos();
  const ids = (await collection.find(filter, { projection: { _id: 1 } }).toArray()).map(
    (doc) => doc._id,
  );
  if (ids.length === 0) return 0;
  await (await videoChunks()).deleteMany({ videoId: { $in: ids } });
  await collection.deleteMany({ _id: { $in: ids } });
  return ids.length;
}

async function removeStaleUploads(albumId: ObjectId): Promise<void> {
  const stale = await (await videos())
    .find(
      { albumId, status: "uploading", createdAt: { $lt: staleBefore() } },
      { projection: { _id: 1 } },
    )
    .toArray();
  for (const { _id } of stale) await deleteVideos({ _id });
}

// Images and finished videos, oldest first so items keep the order they were added in.
export async function getAlbumMedia(albumId: string): Promise<AlbumMedia[]> {
  if (!ObjectId.isValid(albumId)) return [];
  const _albumId = new ObjectId(albumId);

  const [imageDocs, videoDocs] = await Promise.all([
    (await images())
      .find({ albumId: _albumId }, { projection: { _id: 1, createdAt: 1 } })
      .toArray(),
    (await videos())
      .find({ albumId: _albumId, status: "ready" }, { projection: { _id: 1, createdAt: 1 } })
      .toArray(),
  ]);

  return [...imageDocs.map(toImageMedia), ...videoDocs.map(toVideoMedia)].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
}

// The caller checks that the album exists and that every file passes isAllowedAlbumImage.
export async function addAlbumImages(
  albumId: string,
  files: File[],
): Promise<{ images: AlbumMedia[] } | { error: string }> {
  const _albumId = new ObjectId(albumId);

  const remaining = ALBUM_MAX_ITEMS - (await countAlbumMedia(_albumId));
  if (files.length > remaining) return { error: limitError(remaining) };

  const now = new Date();
  const docs: AlbumImageDocument[] = await Promise.all(
    files.map(async (file) => ({
      _id: new ObjectId(),
      albumId: _albumId,
      data: Buffer.from(await file.arrayBuffer()),
      contentType: getAlbumImageContentType(file) ?? "image/jpeg",
      createdAt: now,
    })),
  );

  await (await images()).insertMany(docs);
  return { images: docs.map(toImageMedia) };
}

export async function deleteAlbumImage(albumId: string, imageId: string): Promise<boolean> {
  if (!ObjectId.isValid(albumId) || !ObjectId.isValid(imageId)) return false;
  const result = await (await images()).deleteOne({
    _id: new ObjectId(imageId),
    albumId: new ObjectId(albumId),
  });
  return result.deletedCount === 1;
}

// Step 1 of a video upload: reserve a slot and get the id the pieces are sent to.
// The caller checks that the album exists and that the file passes isAllowedAlbumVideo.
export async function startAlbumVideoUpload(
  albumId: string,
  size: number,
): Promise<{ videoId: string; chunkSize: number; chunkCount: number } | { error: string }> {
  const _albumId = new ObjectId(albumId);
  await removeStaleUploads(_albumId);

  const remaining = ALBUM_MAX_ITEMS - (await countAlbumMedia(_albumId));
  if (remaining <= 0) return { error: limitError(remaining) };

  const now = new Date();
  const doc: AlbumVideoDocument = {
    _id: new ObjectId(),
    albumId: _albumId,
    contentType: ALBUM_VIDEO_CONTENT_TYPE,
    size,
    chunkCount: Math.ceil(size / ALBUM_VIDEO_CHUNK_BYTES),
    status: "uploading",
    createdAt: now,
    updatedAt: now,
  };
  await (await videos()).insertOne(doc);

  return {
    videoId: doc._id.toString(),
    chunkSize: ALBUM_VIDEO_CHUNK_BYTES,
    chunkCount: doc.chunkCount,
  };
}

export async function getUploadingVideo(
  albumId: string,
  videoId: string,
): Promise<AlbumVideoDocument | null> {
  if (!ObjectId.isValid(albumId) || !ObjectId.isValid(videoId)) return null;
  return (await videos()).findOne({
    _id: new ObjectId(videoId),
    albumId: new ObjectId(albumId),
    status: "uploading",
  });
}

export function expectedChunkBytes(video: AlbumVideoDocument, n: number): number {
  return n === video.chunkCount - 1
    ? video.size - ALBUM_VIDEO_CHUNK_BYTES * (video.chunkCount - 1)
    : ALBUM_VIDEO_CHUNK_BYTES;
}

// Step 2: store one piece. Sending the same piece again replaces it, so retries are safe.
export async function saveAlbumVideoChunk(
  video: AlbumVideoDocument,
  n: number,
  data: Uint8Array,
): Promise<void> {
  await (await videoChunks()).updateOne(
    { videoId: video._id, n },
    { $set: { data: Buffer.from(data) }, $setOnInsert: { _id: new ObjectId() } },
    { upsert: true },
  );
}

// Step 3: once every piece is stored, the video shows up in the album.
export async function completeAlbumVideoUpload(
  video: AlbumVideoDocument,
): Promise<{ video: AlbumMedia } | { error: string }> {
  const stored = await (await videoChunks()).countDocuments({ videoId: video._id });
  if (stored !== video.chunkCount) {
    return { error: `Upload incomplete: ${stored} of ${video.chunkCount} parts received.` };
  }

  await (await videos()).updateOne(
    { _id: video._id },
    { $set: { status: "ready", updatedAt: new Date() } },
  );
  return { video: toVideoMedia(video) };
}

// Deletes a finished video, or cancels an upload in progress.
export async function deleteAlbumVideo(albumId: string, videoId: string): Promise<boolean> {
  if (!ObjectId.isValid(albumId) || !ObjectId.isValid(videoId)) return false;
  const video = await (await videos()).findOne({
    _id: new ObjectId(videoId),
    albumId: new ObjectId(albumId),
  });
  if (!video) return false;
  return (await deleteVideos({ _id: video._id })) === 1;
}

export async function getReadyVideo(videoId: string): Promise<AlbumVideoDocument | null> {
  if (!ObjectId.isValid(videoId)) return null;
  return (await videos()).findOne({ _id: new ObjectId(videoId), status: "ready" });
}

// Removes every image and video of an album, including the stored video pieces and
// unfinished uploads. Errors are thrown, not swallowed, so the caller can stop and retry.
export async function deleteAllAlbumMedia(albumId: ObjectId): Promise<void> {
  await (await images()).deleteMany({ albumId });
  await deleteVideos({ albumId });
}
