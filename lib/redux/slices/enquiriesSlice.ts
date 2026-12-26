import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { DEFAULT_PAGE_LIMIT, type PaginationMeta } from "@/lib/pagination";

export type EnquiryStatus = "unseen" | "seen";

export type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  service: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
};

type EnquiriesState = {
  items: Enquiry[];
  pagination: PaginationMeta;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  // Id of the latest fetch, so a slower response for an older page can't overwrite a newer one.
  currentRequestId: string | null;
};

const initialState: EnquiriesState = {
  items: [],
  pagination: { page: 1, limit: DEFAULT_PAGE_LIMIT, total: 0, totalPages: 1 },
  status: "idle",
  error: null,
  currentRequestId: null,
};

export const fetchEnquiries = createAsyncThunk(
  "enquiries/fetch",
  async ({ page = 1, limit = DEFAULT_PAGE_LIMIT }: { page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const res = await fetch(`/api/admin/enquiries?${params}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to load enquiries.");
    }

    return data as { enquiries: Enquiry[]; pagination: PaginationMeta };
  },
);

export const markEnquirySeen = createAsyncThunk("enquiries/markSeen", async (id: string) => {
  const res = await fetch(`/api/admin/enquiries/${id}`, { method: "PATCH" });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message ?? "Failed to update enquiry.");
  }

  return data.enquiry as Enquiry;
});

const enquiriesSlice = createSlice({
  name: "enquiries",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchEnquiries.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchEnquiries.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.items = action.payload.enquiries;
        state.pagination = action.payload.pagination;
        state.currentRequestId = null;
      })
      .addCase(fetchEnquiries.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load enquiries.";
        state.currentRequestId = null;
      })
      .addCase(markEnquirySeen.fulfilled, (state, action) => {
        const index = state.items.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      });
  },
});

export default enquiriesSlice.reducer;
