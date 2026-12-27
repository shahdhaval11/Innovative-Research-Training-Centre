import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { DEFAULT_PAGE_LIMIT, type PaginationMeta } from "@/lib/pagination";

export type InternshipRegistration = {
  id: string;
  type: string;
  internshipId: number | string;
  internshipName: string;
  programMode: string | null;
  // Not set on registrations made before internships had phases.
  phaseLabel?: string | null;
  phaseTitle?: string | null;
  phaseAmount?: number | null;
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
  paymentScreenshotPath: string;
  createdAt: string;
  status: string;
};

type InternshipRegistrationsState = {
  items: InternshipRegistration[];
  pagination: PaginationMeta;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  // Id of the latest fetch, so a slower response for an older page can't overwrite a newer one.
  currentRequestId: string | null;
};

const initialState: InternshipRegistrationsState = {
  items: [],
  pagination: { page: 1, limit: DEFAULT_PAGE_LIMIT, total: 0, totalPages: 1 },
  status: "idle",
  error: null,
  currentRequestId: null,
};

export const fetchInternshipRegistrations = createAsyncThunk(
  "internshipRegistrations/fetch",
  async ({ page = 1, limit = DEFAULT_PAGE_LIMIT }: { page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const res = await fetch(`/api/admin/internship-registrations?${params}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to load internship registrations.");
    }

    return data as { registrations: InternshipRegistration[]; pagination: PaginationMeta };
  },
);

export const deleteInternshipRegistration = createAsyncThunk(
  "internshipRegistrations/delete",
  async (id: string) => {
    const res = await fetch(`/api/admin/internship-registrations/${id}`, {
      method: "DELETE",
    });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message ?? "Failed to delete registration.");
    }

    return id;
  },
);

const internshipRegistrationsSlice = createSlice({
  name: "internshipRegistrations",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchInternshipRegistrations.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchInternshipRegistrations.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "succeeded";
        state.items = action.payload.registrations;
        state.pagination = action.payload.pagination;
        state.currentRequestId = null;
      })
      .addCase(fetchInternshipRegistrations.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load internship registrations.";
        state.currentRequestId = null;
      })
      .addCase(deleteInternshipRegistration.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
      });
  },
});

export default internshipRegistrationsSlice.reducer;
