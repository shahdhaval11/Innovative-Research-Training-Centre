import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { DEFAULT_PAGE_LIMIT, type PaginationMeta } from "@/lib/pagination";

export type Album = {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  createdAt: string;
  updatedAt: string;
};

type AlbumsState = {
  items: Album[];
  pagination: PaginationMeta;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  // Id of the latest fetch, so a slower response for an older page can't overwrite a newer one.
  currentRequestId: string | null;
};

const initialState: AlbumsState = {
  items: [],
  pagination: { page: 1, limit: DEFAULT_PAGE_LIMIT, total: 0, totalPages: 1 },
  status: "idle",
  error: null,
  currentRequestId: null,
};

export const fetchAlbums = createAsyncThunk(
  "albums/fetch",
  async ({ page = 1, limit = DEFAULT_PAGE_LIMIT }: { page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const res = await fetch(`/api/admin/albums?${params}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to load albums.");
    }

    return data as { albums: Album[]; pagination: PaginationMeta };
  },
);

export const createAlbum = createAsyncThunk("albums/create", async (formData: FormData) => {
  const res = await fetch("/api/admin/albums", { method: "POST", body: formData });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message ?? "Failed to create album.");
  }

  return data.album as Album;
});

export const updateAlbum = createAsyncThunk(
  "albums/update",
  async ({ id, formData }: { id: string; formData: FormData }) => {
    const res = await fetch(`/api/admin/albums/${id}`, { method: "PUT", body: formData });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to update album.");
    }

    return data.album as Album;
  },
);

export const deleteAlbum = createAsyncThunk("albums/delete", async (id: string) => {
  const res = await fetch(`/api/admin/albums/${id}`, { method: "DELETE" });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message ?? "Failed to delete album.");
  }

  return id;
});

const albumsSlice = createSlice({
  name: "albums",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAlbums.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchAlbums.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.items = action.payload.albums;
        state.pagination = action.payload.pagination;
        state.currentRequestId = null;
      })
      .addCase(fetchAlbums.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load albums.";
        state.currentRequestId = null;
      })
      // After a create the page refetches page 1 (newest first), so nothing to merge here.
      .addCase(updateAlbum.fulfilled, (state, action) => {
        const index = state.items.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(deleteAlbum.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
      });
  },
});

export default albumsSlice.reducer;
