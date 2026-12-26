import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { DEFAULT_PAGE_LIMIT, type PaginationMeta } from "@/lib/pagination";

export type DurationType = "internship" | "course";

export type Duration = {
  id: string;
  duration: string;
  amount: string;
  type: DurationType;
  createdAt: string;
  // Internships using this duration (sent with the Manage Duration table rows).
  internshipCount?: number;
};

type DurationsState = {
  // One page of the Manage Duration table.
  items: Duration[];
  pagination: PaginationMeta;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  // Id of the latest fetch, so a slower response for an older page can't overwrite a newer one.
  currentRequestId: string | null;
  // Every duration, for the internship form's dropdown (not paginated).
  options: Duration[];
  optionsStatus: "idle" | "loading" | "succeeded" | "failed";
};

const initialState: DurationsState = {
  items: [],
  pagination: { page: 1, limit: DEFAULT_PAGE_LIMIT, total: 0, totalPages: 1 },
  status: "idle",
  error: null,
  currentRequestId: null,
  options: [],
  optionsStatus: "idle",
};

export const fetchDurations = createAsyncThunk(
  "durations/fetch",
  async ({
    type,
    page = 1,
    limit = DEFAULT_PAGE_LIMIT,
  }: {
    type: DurationType;
    page?: number;
    limit?: number;
  }) => {
    const params = new URLSearchParams({ type, page: String(page), limit: String(limit) });
    const res = await fetch(`/api/admin/durations?${params}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to load durations.");
    }

    return data as { durations: Duration[]; pagination: PaginationMeta };
  },
);

export const fetchDurationOptions = createAsyncThunk(
  "durations/fetchOptions",
  async (type: DurationType) => {
    const res = await fetch(`/api/admin/durations/options?type=${type}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to load durations.");
    }

    return data.durations as Duration[];
  },
);

export const createDuration = createAsyncThunk(
  "durations/create",
  async (payload: { duration: string; amount: string; type: DurationType }) => {
    const res = await fetch("/api/admin/durations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to add duration.");
    }

    return data.duration as Duration;
  },
);

export const updateDuration = createAsyncThunk(
  "durations/update",
  async ({ id, duration, amount }: { id: string; duration: string; amount: string }) => {
    const res = await fetch(`/api/admin/durations/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ duration, amount }),
    });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to update duration.");
    }

    return data.duration as Duration;
  },
);

export const deleteDuration = createAsyncThunk("durations/delete", async (id: string) => {
  const res = await fetch(`/api/admin/durations/${id}`, { method: "DELETE" });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message ?? "Failed to delete duration.");
  }

  return id;
});

const durationsSlice = createSlice({
  name: "durations",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDurations.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchDurations.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.items = action.payload.durations;
        state.pagination = action.payload.pagination;
        state.currentRequestId = null;
      })
      .addCase(fetchDurations.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load durations.";
        state.currentRequestId = null;
      })
      .addCase(fetchDurationOptions.pending, (state) => {
        state.optionsStatus = "loading";
      })
      .addCase(fetchDurationOptions.fulfilled, (state, action) => {
        state.optionsStatus = "succeeded";
        state.options = action.payload;
      })
      .addCase(fetchDurationOptions.rejected, (state) => {
        state.optionsStatus = "failed";
      })
      // The table refetches page 1 after a create; keep the dropdown list in step.
      .addCase(createDuration.fulfilled, (state, action) => {
        state.options.unshift(action.payload);
      })
      // Edits update the table row and the dropdown list in place.
      .addCase(updateDuration.fulfilled, (state, action) => {
        for (const list of [state.items, state.options]) {
          const index = list.findIndex((item) => item.id === action.payload.id);
          if (index !== -1) list[index] = action.payload;
        }
      })
      // The table refetches after a delete; drop it from both lists right away.
      .addCase(deleteDuration.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
        state.options = state.options.filter((item) => item.id !== action.payload);
      });
  },
});

export default durationsSlice.reducer;
