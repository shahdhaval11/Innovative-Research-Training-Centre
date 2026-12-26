import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { DEFAULT_PAGE_LIMIT, type PaginationMeta } from "@/lib/pagination";

export type AdvisoryMember = {
  id: string;
  name: string;
  designation: string;
  affiliation: string;
  email: string;
  phone: string;
  photo: string;
  order: number | null;
};

type AdvisoryMembersState = {
  items: AdvisoryMember[];
  // Suggested `order` for a new member, computed by the server across all members.
  nextOrder: number;
  pagination: PaginationMeta;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  // Id of the latest fetch, so a slower response for an older page can't overwrite a newer one.
  currentRequestId: string | null;
};

const initialState: AdvisoryMembersState = {
  items: [],
  nextOrder: 0,
  pagination: { page: 1, limit: DEFAULT_PAGE_LIMIT, total: 0, totalPages: 1 },
  status: "idle",
  error: null,
  currentRequestId: null,
};

export const fetchAdvisoryMembers = createAsyncThunk(
  "advisoryMembers/fetch",
  async ({ page = 1, limit = DEFAULT_PAGE_LIMIT }: { page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const res = await fetch(`/api/admin/advisory-members?${params}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to load advisory members.");
    }

    return data as { members: AdvisoryMember[]; pagination: PaginationMeta; nextOrder: number };
  },
);

export const createAdvisoryMember = createAsyncThunk(
  "advisoryMembers/create",
  async (formData: FormData) => {
    const res = await fetch("/api/admin/advisory-members", { method: "POST", body: formData });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to add advisory member.");
    }

    return data.member as AdvisoryMember;
  },
);

export const updateAdvisoryMember = createAsyncThunk(
  "advisoryMembers/update",
  async ({ id, formData }: { id: string; formData: FormData }) => {
    const res = await fetch(`/api/admin/advisory-members/${id}`, {
      method: "PUT",
      body: formData,
    });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to update advisory member.");
    }

    return data.member as AdvisoryMember;
  },
);

export const deleteAdvisoryMember = createAsyncThunk(
  "advisoryMembers/delete",
  async (id: string) => {
    const res = await fetch(`/api/admin/advisory-members/${id}`, { method: "DELETE" });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to delete advisory member.");
    }

    return id;
  },
);

const advisoryMembersSlice = createSlice({
  name: "advisoryMembers",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdvisoryMembers.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchAdvisoryMembers.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.items = action.payload.members;
        state.pagination = action.payload.pagination;
        state.nextOrder = action.payload.nextOrder;
        state.currentRequestId = null;
      })
      .addCase(fetchAdvisoryMembers.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load advisory members.";
        state.currentRequestId = null;
      })
      // Create, edit and delete all refetch the current page (the list is sorted by `order`).
      .addCase(updateAdvisoryMember.fulfilled, (state, action) => {
        const index = state.items.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(deleteAdvisoryMember.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
      });
  },
});

export default advisoryMembersSlice.reducer;
