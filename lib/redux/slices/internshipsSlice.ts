import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { DEFAULT_PAGE_LIMIT, type PaginationMeta } from "@/lib/pagination";
import type { ManagedInternship } from "@/modules/admin/constData/internshipManage";

type InternshipsState = {
  items: ManagedInternship[];
  pagination: PaginationMeta;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  // Id of the latest fetch, so a slower response for an older page can't overwrite a newer one.
  currentRequestId: string | null;
};

const initialState: InternshipsState = {
  items: [],
  pagination: { page: 1, limit: DEFAULT_PAGE_LIMIT, total: 0, totalPages: 1 },
  status: "idle",
  error: null,
  currentRequestId: null,
};

export const fetchInternships = createAsyncThunk(
  "internships/fetch",
  async ({ page = 1, limit = DEFAULT_PAGE_LIMIT }: { page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const res = await fetch(`/api/admin/internships?${params}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to load internships.");
    }

    return data as { internships: ManagedInternship[]; pagination: PaginationMeta };
  },
);

export const createInternship = createAsyncThunk(
  "internships/create",
  async (formData: FormData) => {
    const res = await fetch("/api/admin/internships", { method: "POST", body: formData });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to add internship.");
    }

    return data.internship as ManagedInternship;
  },
);

export const updateInternship = createAsyncThunk(
  "internships/update",
  async ({ id, formData }: { id: string; formData: FormData }) => {
    const res = await fetch(`/api/admin/internships/${id}`, { method: "PUT", body: formData });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to update internship.");
    }

    return data.internship as ManagedInternship;
  },
);

export const deleteInternship = createAsyncThunk("internships/delete", async (id: string) => {
  const res = await fetch(`/api/admin/internships/${id}`, { method: "DELETE" });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message ?? "Failed to delete internship.");
  }

  return id;
});

const internshipsSlice = createSlice({
  name: "internships",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchInternships.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchInternships.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.items = action.payload.internships;
        state.pagination = action.payload.pagination;
        state.currentRequestId = null;
      })
      .addCase(fetchInternships.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load internships.";
        state.currentRequestId = null;
      })
      // After a create the page refetches page 1 (newest first), so nothing to merge here.
      .addCase(updateInternship.fulfilled, (state, action) => {
        const index = state.items.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(deleteInternship.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
      });
  },
});

export default internshipsSlice.reducer;
