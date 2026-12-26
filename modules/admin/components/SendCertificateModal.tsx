"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, Send, X } from "lucide-react";
import { toast } from "react-toastify";
import {
  CERTIFICATE_HEIGHT,
  CERTIFICATE_WIDTH,
  buildCertificateHtml,
} from "@/modules/admin/services/certificateTemplate";
import type { EventRegistration } from "@/lib/redux/slices/eventRegistrationsSlice";
import { useEventOptions } from "./useEventOptions";

const FIELD =
  "w-full rounded-md border border-secondary-200 px-3 py-2 text-sm text-secondary-800 outline-none focus:border-primary-600";

type LoadState = "idle" | "loading" | "succeeded" | "failed";

export default function SendCertificateModal({ onClose }: { onClose: () => void }) {
  const { events, loading: eventsLoading, error: eventsError } = useEventOptions("completed");
  const [eventId, setEventId] = useState("");
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [state, setState] = useState<LoadState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  // Site origin for the preview iframe's asset URLs; null = closed.
  const [previewOrigin, setPreviewOrigin] = useState<string | null>(null);
  const latestId = useRef("");
  const selectAllRef = useRef<HTMLInputElement>(null);

  const allSelected = registrations.length > 0 && selected.size === registrations.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = selected.size > 0 && !allSelected;
    }
  }, [selected, allSelected]);

  const selectedEvent = events.find((event) => event.id === eventId);
  // Temporary design preview: first ticked student, else the first registered one.
  const previewName =
    registrations.find((r) => selected.has(r.id))?.fullName ??
    registrations[0]?.fullName ??
    "Participant Name";

  async function handleSend() {
    setSending(true);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/send-certificates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationIds: [...selected] }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message ?? "Failed to send certificates.");

      // PDFs are generated and emailed in the background, so there is nothing to wait for.
      toast.success("Certificates submitted. Participants will receive them by email shortly.");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send certificates.");
      setSending(false);
    }
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(registrations.map((r) => r.id)));
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  async function handleSelect(id: string) {
    setEventId(id);
    latestId.current = id;
    setRegistrations([]);
    setSelected(new Set());
    setError(null);
    if (!id) {
      setState("idle");
      return;
    }

    setState("loading");
    try {
      const res = await fetch(`/api/admin/events/${id}/registrations`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message ?? "Failed to load registered users.");

      // Ignore a stale response if another event was picked meanwhile.
      if (latestId.current !== id) return;
      setRegistrations(data.registrations as EventRegistration[]);
      setState("succeeded");
    } catch (err) {
      if (latestId.current !== id) return;
      setError(err instanceof Error ? err.message : "Failed to load registered users.");
      setState("failed");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-secondary-900/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-lg bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-secondary-100 px-6 py-4">
          <h2 className="font-heading text-lg font-bold text-secondary-800">Send Certificate</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-secondary-400 hover:text-secondary-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-secondary-600">
              Completed Event / Workshop
            </label>
            <select
              value={eventId}
              onChange={(e) => handleSelect(e.target.value)}
              disabled={eventsLoading}
              className={FIELD}
            >
              <option value="">{eventsLoading ? "Loading…" : "Select event / workshop"}</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title} ({event.type})
                </option>
              ))}
            </select>
            {eventsError && <p className="mt-1 text-xs text-red-600">{eventsError}</p>}
            {!eventsLoading && !eventsError && events.length === 0 && (
              <p className="mt-1 text-xs text-secondary-400">
                No completed event or workshop found.
              </p>
            )}
          </div>

          {state === "loading" && (
            <p className="text-sm text-secondary-500">Loading registered users…</p>
          )}
          {state === "failed" && <p className="text-sm text-red-600">{error}</p>}
          {state === "succeeded" && registrations.length === 0 && (
            <p className="text-sm text-secondary-400">
              No one registered for this event / workshop.
            </p>
          )}

          {state === "succeeded" && registrations.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-secondary-600">
                  Registered users ({registrations.length}) · {selected.size} selected
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewOrigin(window.location.origin)}
                    className="inline-flex items-center gap-2 rounded-md border border-primary-600 px-4 py-1.5 text-sm font-semibold text-primary-700 hover:bg-primary-50"
                  >
                    <Eye className="h-4 w-4" />
                    View
                  </button>
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={selected.size === 0 || sending}
                    className="inline-flex items-center gap-2 rounded-md bg-primary-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    {sending ? "Sending…" : "Send"}
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto rounded-md border border-secondary-100">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-secondary-100 bg-secondary-50 text-xs tracking-wide text-secondary-500 uppercase">
                    <tr>
                      <th className="px-4 py-2">
                        <input
                          ref={selectAllRef}
                          type="checkbox"
                          checked={allSelected}
                          onChange={toggleAll}
                          aria-label="Select all"
                          className="h-4 w-4 accent-primary-600"
                        />
                      </th>
                      <th className="px-4 py-2 font-semibold">#</th>
                      <th className="px-4 py-2 font-semibold">Name</th>
                      <th className="px-4 py-2 font-semibold">Email</th>
                      <th className="px-4 py-2 font-semibold">Mobile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-secondary-100">
                    {registrations.map((r, i) => (
                      <tr key={r.id}>
                        <td className="px-4 py-2">
                          <input
                            type="checkbox"
                            checked={selected.has(r.id)}
                            onChange={() => toggleOne(r.id)}
                            aria-label={`Select ${r.fullName}`}
                            className="h-4 w-4 accent-primary-600"
                          />
                        </td>
                        <td className="px-4 py-2 text-secondary-400">{i + 1}</td>
                        <td className="px-4 py-2 font-medium text-secondary-800">{r.fullName}</td>
                        <td className="px-4 py-2 text-secondary-600">{r.email}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-secondary-600">
                          {r.mobile}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {previewOrigin !== null && selectedEvent && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-secondary-900/60 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewOrigin(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="max-h-[95vh] w-fit max-w-full overflow-auto rounded-lg bg-white p-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-secondary-800">Certificate preview</h3>
              <button
                type="button"
                onClick={() => setPreviewOrigin(null)}
                aria-label="Close preview"
                className="text-secondary-400 hover:text-secondary-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div
              style={{
                width: CERTIFICATE_WIDTH * 0.7,
                height: CERTIFICATE_HEIGHT * 0.7,
              }}
            >
              <iframe
                title="Certificate preview"
                sandbox=""
                srcDoc={buildCertificateHtml({
                  type: selectedEvent.type,
                  eventTitle: selectedEvent.title,
                  eventDate: selectedEvent.startAt,
                  participantName: previewName,
                  assetBaseUrl: `${previewOrigin}/certificate`,
                })}
                style={{
                  width: CERTIFICATE_WIDTH,
                  height: CERTIFICATE_HEIGHT,
                  border: 0,
                  transform: "scale(0.7)",
                  transformOrigin: "top left",
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
