import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { getAlbumImageContentType } from "./albumMediaFile";
import { deleteAllAlbumMedia } from "./albumMediaService";

export const ALBUM_COLLECTION_NAME = "album";

export const THUMBNAIL_COLLECTION_NAME = "album_thumbnails";
export const THUMBNAIL_URL_PREFIX = "/api/gallery/thumbnail";

type AlbumDocument = {
  _id: ObjectId;
  title: string;
  description: string;
  thumbnail: string; // THUMBNAIL_URL_PREFIX/<id>
  createdAt: Date;
  updatedAt: Date;
};

export type Album = {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  createdAt: string;
  updatedAt: string;
};

export type AlbumInput = {
  title: string;
  description: string;
  thumbnail: File | null; // required on create; on update, null keeps the current one
};

function toAlbum(doc: AlbumDocument): Album {
  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description,
    thumbnail: doc.thumbnail,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

// Thumbnails live in MongoDB rather than on disk, like internship images.
async function saveThumbnail(file: File): Promise<string> {
  const contentType = getAlbumImageContentType(file);
  if (!contentType) throw new Error("Unsupported image type.");

  const db = await getDb();
  const result = await db.collection(THUMBNAIL_COLLECTION_NAME).insertOne({
    data: Buffer.from(await file.arrayBuffer()),
    contentType,
    created_at: new Date(),
  });
  return `${THUMBNAIL_URL_PREFIX}/${result.insertedId.toString()}`;
}

async function removeThumbnail(thumbnailUrl: string): Promise<void> {
  if (!thumbnailUrl.startsWith(`${THUMBNAIL_URL_PREFIX}/`)) return;
  const id = thumbnailUrl.slice(THUMBNAIL_URL_PREFIX.length + 1);
  if (!ObjectId.isValid(id)) return;
  const db = await getDb();
  await db
    .collection(THUMBNAIL_COLLECTION_NAME)
    .deleteOne({ _id: new ObjectId(id) })
    .catch((error) => console.error(`Failed to delete album thumbnail ${id}:`, error));
}

export async function getAlbums(): Promise<Album[]> {
  const db = await getDb();
  const docs = await db
    .collection<AlbumDocument>(ALBUM_COLLECTION_NAME)
    .find({})
    .sort({ createdAt: -1, _id: -1 })
    .toArray();
  return docs.map(toAlbum);
}

export type AlbumPage = {
  albums: Album[];
  total: number; // albums matching the search, across all pages
  page: number; // 1-based, clamped to the pages that exist
  totalPages: number;
};

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// One page of albums, newest first. Every word of `query` must appear in the title
// or the description (case-insensitive).
export async function getAlbumsPage({
  page,
  pageSize,
  query = "",
}: {
  page: number;
  pageSize: number;
  query?: string;
}): Promise<AlbumPage> {
  const words = query.trim().split(/\s+/).filter(Boolean).slice(0, 10);
  const filter = words.length
    ? {
        $and: words.map((word) => {
          const pattern = new RegExp(escapeRegex(word), "i");
          return { $or: [{ title: pattern }, { description: pattern }] };
        }),
      }
    : {};

  const collection = (await getDb()).collection<AlbumDocument>(ALBUM_COLLECTION_NAME);
  const total = await collection.countDocuments(filter);
  const totalPages = Math.max(Math.ceil(total / pageSize), 1);
  const current = Math.min(Math.max(Math.floor(page) || 1, 1), totalPages);

  const docs = await collection
    .find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip((current - 1) * pageSize)
    .limit(pageSize)
    .toArray();

  return { albums: docs.map(toAlbum), total, page: current, totalPages };
}

export async function getAlbum(id: string): Promise<Album | null> {
  if (!ObjectId.isValid(id)) return null;
  const doc = await (await getDb())
    .collection<AlbumDocument>(ALBUM_COLLECTION_NAME)
    .findOne({ _id: new ObjectId(id) });
  return doc ? toAlbum(doc) : null;
}

export async function createAlbum(input: AlbumInput): Promise<Album> {
  if (!input.thumbnail) throw new Error("Thumbnail is required.");
  const thumbnail = await saveThumbnail(input.thumbnail);

  const now = new Date();
  const doc: AlbumDocument = {
    _id: new ObjectId(),
    title: input.title,
    description: input.description,
    thumbnail,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await (await getDb()).collection<AlbumDocument>(ALBUM_COLLECTION_NAME).insertOne(doc);
  } catch (error) {
    await removeThumbnail(thumbnail);
    throw error;
  }

  return toAlbum(doc);
}

export async function updateAlbum(id: string, input: AlbumInput): Promise<Album | null> {
  if (!ObjectId.isValid(id)) return null;

  const collection = (await getDb()).collection<AlbumDocument>(ALBUM_COLLECTION_NAME);
  const _id = new ObjectId(id);

  const current = await collection.findOne({ _id });
  if (!current) return null;

  const thumbnail = input.thumbnail ? await saveThumbnail(input.thumbnail) : current.thumbnail;

  let updated;
  try {
    updated = await collection.findOneAndUpdate(
      { _id },
      {
        $set: {
          title: input.title,
          description: input.description,
          thumbnail,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" },
    );
  } catch (error) {
    if (thumbnail !== current.thumbnail) await removeThumbnail(thumbnail);
    throw error;
  }

  if (!updated) {
    if (thumbnail !== current.thumbnail) await removeThumbnail(thumbnail);
    return null;
  }

  if (thumbnail !== current.thumbnail) await removeThumbnail(current.thumbnail);

  return toAlbum(updated);
}

export async function deleteAlbum(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  const collection = (await getDb()).collection<AlbumDocument>(ALBUM_COLLECTION_NAME);
  const _id = new ObjectId(id);

  if (!(await collection.findOne({ _id }, { projection: { _id: 1 } }))) return false;

  // Media first: if this fails the album is kept (the route answers 500), so deleting
  // the album again retries the cleanup instead of leaving files with no album.
  await deleteAllAlbumMedia(_id);

  const deleted = await collection.findOneAndDelete({ _id });
  if (!deleted) return false;

  // Sweep again for anything an upload saved while this delete was running.
  await deleteAllAlbumMedia(_id).catch((error) =>
    console.error(`Failed final media cleanup for album ${id}:`, error),
  );
  await removeThumbnail(deleted.thumbnail);
  return true;
}
