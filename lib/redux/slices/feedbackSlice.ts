import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { DEFAULT_PAGE_LIMIT, type PaginationMeta } from "@/lib/pagination";

export type FeedbackStatus = "new" | "approved" | "rejected";
export type ReviewStatus = "approved" | "rejected";

export type Feedback = {
  id: string;
  name: string;
  designation: string;
  email: string;
  message: string;
  rating: number;
  status: FeedbackStatus;
  createdAt: string;
  updatedAt: string;
};

type FeedbackState = {
  items: Feedback[];
  pagination: PaginationMeta;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  // Id of the latest fetch, so a slower response for an older page can't overwrite a newer one.
  currentRequestId: string | null;
};

const initialState: FeedbackState = {
  items: [],
  pagination: { page: 1, limit: DEFAULT_PAGE_LIMIT, total: 0, totalPages: 1 },
  status: "idle",
  error: null,
  currentRequestId: null,
};

export const fetchFeedbacks = createAsyncThunk(
  "feedback/fetch",
  async ({ page = 1, limit = DEFAULT_PAGE_LIMIT }: { page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const res = await fetch(`/api/admin/feedback?${params}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to load feedback.");
    }

    return data as { feedbacks: Feedback[]; pagination: PaginationMeta };
  },
);

export const setFeedbackStatus = createAsyncThunk(
  "feedback/setStatus",
  async ({ id, status }: { id: string; status: ReviewStatus }) => {
    const res = await fetch(`/api/admin/feedback/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to update feedback.");
    }

    return data.feedback as Feedback;
  },
);

export const deleteFeedback = createAsyncThunk("feedback/delete", async (id: string) => {
  const res = await fetch(`/api/admin/feedback/${id}`, { method: "DELETE" });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message ?? "Failed to delete feedback.");
  }

  return id;
});

const feedbackSlice = createSlice({
  name: "feedback",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchFeedbacks.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchFeedbacks.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.items = action.payload.feedbacks;
        state.pagination = action.payload.pagination;
        state.currentRequestId = null;
      })
      .addCase(fetchFeedbacks.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load feedback.";
        state.currentRequestId = null;
      })
      .addCase(setFeedbackStatus.fulfilled, (state, action) => {
        const index = state.items.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(deleteFeedback.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
      });
  },
});

export default feedbackSlice.reducer;
