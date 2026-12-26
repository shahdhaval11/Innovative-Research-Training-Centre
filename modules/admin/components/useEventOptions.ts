"use client";

import { useEffect, useState } from "react";
import type { EventOption } from "@/lib/redux/slices/eventsSlice";

// Loads every active / completed event for a dropdown, independent of the paginated table.
export function useEventOptions(filter: "active" | "completed") {
  const [events, setEvents] = useState<EventOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/admin/events/options?filter=${filter}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message ?? "Failed to load events.");
        if (!cancelled) setEvents(data.events as EventOption[]);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load events.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filter]);

  return { events, loading, error };
}
