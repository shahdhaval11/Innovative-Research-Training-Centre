import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Album } from "./albumsSlice";

export type AlbumMedia = {
  id: string;
  type: "image" | "video";
  url: string;
  createdAt: string;
};

// The images and videos of the album open on the Manage Album page.
type AlbumMediaState = {
  albumId: string | null;
  album: Album | null;
  items: AlbumMedia[];
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
};

const initialState: AlbumMediaState = {
  albumId: null,
  album: null,
  items: [],
  status: "idle",
  error: null,
};

async function request<T>(url: string, init: RequestInit, fallback: string): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ?? fallback);
  return data as T;
}

export const fetchAlbumMedia = createAsyncThunk("albumMedia/fetch", async (albumId: string) =>
  request<{ album: Album; media: AlbumMedia[] }>(
    `/api/admin/albums/${albumId}/media`,
    {},
    "Failed to load album.",
  ),
);

export const uploadAlbumImages = createAsyncThunk(
  "albumMedia/uploadImages",
  async ({ albumId, formData }: { albumId: string; formData: FormData }) => {
    const data = await request<{ media: AlbumMedia[] }>(
      `/api/admin/albums/${albumId}/images`,
      { method: "POST", body: formData },
      "Failed to upload images.",
    );
    return data.media;
  },
);

export const deleteAlbumMedia = createAsyncThunk(
  "albumMedia/delete",
  async ({ albumId, item }: { albumId: string; item: AlbumMedia }) => {
    const path = item.type === "image" ? "images" : "videos";
    await request(
      `/api/admin/albums/${albumId}/${path}/${item.id}`,
      { method: "DELETE" },
      `Failed to delete ${item.type}.`,
    );
    return item.id;
  },
);

// Uploads a video in pieces (start → each piece → complete), reporting progress from 0 to 1.
// Not a thunk because the progress callback isn't serializable; dispatch albumMediaAdded after.
export async function uploadAlbumVideoFile(
  albumId: string,
  file: File,
  onProgress: (fraction: number) => void,
): Promise<AlbumMedia> {
  const base = `/api/admin/albums/${albumId}/videos`;
  const { videoId, chunkSize, chunkCount } = await request<{
    videoId: string;
    chunkSize: number;
    chunkCount: number;
  }>(
    base,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileName: file.name, size: file.size }),
    },
    "Failed to upload video.",
  );

  try {
    for (let n = 0; n < chunkCount; n++) {
      await request(
        `${base}/${videoId}/chunks/${n}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/octet-stream" },
          body: file.slice(n * chunkSize, (n + 1) * chunkSize),
        },
        "Failed to upload video.",
      );
      onProgress((n + 1) / chunkCount);
    }
    const { media } = await request<{ media: AlbumMedia }>(
      `${base}/${videoId}/complete`,
      { method: "POST" },
      "Failed to upload video.",
    );
    return media;
  } catch (error) {
    // Free the slot the unfinished upload was holding.
    await fetch(`${base}/${videoId}`, { method: "DELETE" }).catch(() => undefined);
    throw error;
  }
}

const albumMediaSlice = createSlice({
  name: "albumMedia",
  initialState,
  reducers: {
    albumMediaAdded(state, action: PayloadAction<{ albumId: string; items: AlbumMedia[] }>) {
      if (state.albumId !== action.payload.albumId) return;
      state.items.push(...action.payload.items);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAlbumMedia.pending, (state, action) => {
        // Don't show the previous album's items while another one loads.
        if (state.albumId !== action.meta.arg) {
          state.album = null;
          state.items = [];
        }
        state.albumId = action.meta.arg;
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchAlbumMedia.fulfilled, (state, action) => {
        if (state.albumId !== action.meta.arg) return;
        state.status = "succeeded";
        state.album = action.payload.album;
        state.items = action.payload.media;
      })
      .addCase(fetchAlbumMedia.rejected, (state, action) => {
        if (state.albumId !== action.meta.arg) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load album.";
      })
      .addCase(uploadAlbumImages.fulfilled, (state, action) => {
        if (state.albumId !== action.meta.arg.albumId) return;
        state.items.push(...action.payload);
      })
      .addCase(deleteAlbumMedia.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
      });
  },
});

export const { albumMediaAdded } = albumMediaSlice.actions;
export default albumMediaSlice.reducer;
