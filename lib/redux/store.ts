import { configureStore } from "@reduxjs/toolkit";
import advisoryMembersReducer from "./slices/advisoryMembersSlice";
import albumsReducer from "./slices/albumsSlice";
import albumMediaReducer from "./slices/albumMediaSlice";
import dashboardReducer from "./slices/dashboardSlice";
import durationsReducer from "./slices/durationsSlice";
import enquiriesReducer from "./slices/enquiriesSlice";
import eventsReducer from "./slices/eventsSlice";
import eventRegistrationsReducer from "./slices/eventRegistrationsSlice";
import feedbackReducer from "./slices/feedbackSlice";
import internshipsReducer from "./slices/internshipsSlice";
import internshipRegistrationsReducer from "./slices/internshipRegistrationsSlice";

export const store = configureStore({
  reducer: {
    advisoryMembers: advisoryMembersReducer,
    albums: albumsReducer,
    albumMedia: albumMediaReducer,
    dashboard: dashboardReducer,
    durations: durationsReducer,
    enquiries: enquiriesReducer,
    eventRegistrations: eventRegistrationsReducer,
    events: eventsReducer,
    feedback: feedbackReducer,
    internships: internshipsReducer,
    internshipRegistrations: internshipRegistrationsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
