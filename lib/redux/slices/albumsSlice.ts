import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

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
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
};

const initialState: AlbumsState = {
  items: [],
  status: "idle",
  error: null,
};

export const fetchAlbums = createAsyncThunk("albums/fetch", async () => {
  const res = await fetch("/api/admin/albums");
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message ?? "Failed to load albums.");
  }

  return data.albums as Album[];
});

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
      .addCase(fetchAlbums.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchAlbums.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchAlbums.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load albums.";
      })
      .addCase(createAlbum.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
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
