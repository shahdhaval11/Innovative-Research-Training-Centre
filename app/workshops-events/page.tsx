import type { Metadata } from "next";
import WorkshopsEventsPage from "@/modules/events/components/WorkshopsEventsPage";
import { getUpcomingActiveEvents } from "@/modules/admin/services/eventService";

export const metadata: Metadata = {
  title: "Workshops & Events",
  description:
    "Upcoming hands-on workshops, seminars and events at NanoNova Research and Training Centre.",
};

// Events are managed from the admin panel, so render on every request.
export const dynamic = "force-dynamic";

export default async function Page() {
  const events = await getUpcomingActiveEvents();

  return (
    <WorkshopsEventsPage
      // Passed once so the server and the browser agree on which events are live.
      now={new Date().toISOString()}
      events={events.map(({ id, type, title, description, startAt, endAt, fees, banner }) => ({
        id,
        type,
        title,
        description,
        startAt,
        endAt,
        fees,
        banner,
      }))}
    />
  );
}
