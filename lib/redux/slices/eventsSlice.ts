import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { DEFAULT_PAGE_LIMIT, type PaginationMeta } from "@/lib/pagination";

export type EventType = "Event" | "Workshop";
export type EventStatus = "active" | "inactive";

export type ManagedEvent = {
  id: string;
  type: EventType;
  title: string;
  description: string;
  startAt: string; // ISO
  endAt: string; // ISO
  fees: number;
  banner: string;
  brochure: string;
  brochureName: string;
  status: EventStatus;
};

// Minimal event shape for dropdowns (see GET /api/admin/events/options).
export type EventOption = Pick<ManagedEvent, "id" | "type" | "title" | "startAt" | "endAt" | "status">;

type EventsState = {
  items: ManagedEvent[];
  pagination: PaginationMeta;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  // Id of the latest fetch, so a slower response for an older page can't overwrite a newer one.
  currentRequestId: string | null;
};

const initialState: EventsState = {
  items: [],
  pagination: { page: 1, limit: DEFAULT_PAGE_LIMIT, total: 0, totalPages: 1 },
  status: "idle",
  error: null,
  currentRequestId: null,
};

export const fetchEvents = createAsyncThunk(
  "events/fetch",
  async ({ page = 1, limit = DEFAULT_PAGE_LIMIT }: { page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const res = await fetch(`/api/admin/events?${params}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to load events.");
    }

    return data as { events: ManagedEvent[]; pagination: PaginationMeta };
  },
);

export const createEvent = createAsyncThunk("events/create", async (formData: FormData) => {
  const res = await fetch("/api/admin/events", { method: "POST", body: formData });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message ?? "Failed to add event.");
  }

  return data.event as ManagedEvent;
});

export const updateEvent = createAsyncThunk(
  "events/update",
  async ({ id, formData }: { id: string; formData: FormData }) => {
    const res = await fetch(`/api/admin/events/${id}`, { method: "PUT", body: formData });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to update event.");
    }

    return data.event as ManagedEvent;
  },
);

export const setEventStatus = createAsyncThunk(
  "events/setStatus",
  async ({ id, status }: { id: string; status: EventStatus }) => {
    const res = await fetch(`/api/admin/events/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to update event status.");
    }

    return data.event as ManagedEvent;
  },
);

export const deleteEvent = createAsyncThunk("events/delete", async (id: string) => {
  const res = await fetch(`/api/admin/events/${id}`, { method: "DELETE" });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message ?? "Failed to delete event.");
  }

  return id;
});

function replaceItem(state: EventsState, event: ManagedEvent) {
  const index = state.items.findIndex((item) => item.id === event.id);
  if (index !== -1) {
    state.items[index] = event;
  }
}

const eventsSlice = createSlice({
  name: "events",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchEvents.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchEvents.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.items = action.payload.events;
        state.pagination = action.payload.pagination;
        state.currentRequestId = null;
      })
      .addCase(fetchEvents.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load events.";
        state.currentRequestId = null;
      })
      // After a create the page refetches page 1, so nothing to merge here.
      .addCase(updateEvent.fulfilled, (state, action) => replaceItem(state, action.payload))
      .addCase(setEventStatus.fulfilled, (state, action) => replaceItem(state, action.payload))
      .addCase(deleteEvent.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
      });
  },
});

export default eventsSlice.reducer;
