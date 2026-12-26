import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { DEFAULT_PAGE_LIMIT, type PaginationMeta } from "@/lib/pagination";

export type EventRegistration = {
  id: string;
  type: string; // "Event" | "Workshop"
  eventId: string;
  eventName: string;
  fees: number;
  fullName: string;
  dob: string | null;
  gender: string;
  mobile: string;
  email: string;
  city: string;
  state: string;
  currentStatus: string;
  currentStatusOther: string | null;
  highestQualification: string;
  highestQualificationOther: string | null;
  subject: string;
  yearOrPassout: string | null;
  college: string;
  affiliation: string | null;
  consent: boolean;
  paymentScreenshotPath: string | null;
  createdAt: string;
  status: string;
};

type EventRegistrationsState = {
  items: EventRegistration[];
  pagination: PaginationMeta;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  // Id of the latest fetch, so a slower response for an older page can't overwrite a newer one.
  currentRequestId: string | null;
};

const initialState: EventRegistrationsState = {
  items: [],
  pagination: { page: 1, limit: DEFAULT_PAGE_LIMIT, total: 0, totalPages: 1 },
  status: "idle",
  error: null,
  currentRequestId: null,
};

export const fetchEventRegistrations = createAsyncThunk(
  "eventRegistrations/fetch",
  async ({ page = 1, limit = DEFAULT_PAGE_LIMIT }: { page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const res = await fetch(`/api/admin/event-registrations?${params}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to load event registrations.");
    }

    return data as { registrations: EventRegistration[]; pagination: PaginationMeta };
  },
);

export const deleteEventRegistration = createAsyncThunk(
  "eventRegistrations/delete",
  async (id: string) => {
    const res = await fetch(`/api/admin/event-registrations/${id}`, { method: "DELETE" });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to delete registration.");
    }

    return id;
  },
);

const eventRegistrationsSlice = createSlice({
  name: "eventRegistrations",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchEventRegistrations.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchEventRegistrations.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.items = action.payload.registrations;
        state.pagination = action.payload.pagination;
        state.currentRequestId = null;
      })
      .addCase(fetchEventRegistrations.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load event registrations.";
        state.currentRequestId = null;
      })
      .addCase(deleteEventRegistration.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
      });
  },
});

export default eventRegistrationsSlice.reducer;
