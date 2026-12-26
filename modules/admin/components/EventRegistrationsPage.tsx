"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, Eye, Image as ImageIcon, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { useAppDispatch, useAppSelector } from "@/lib/redux/hooks";
import {
  fetchEventRegistrations,
  deleteEventRegistration,
  type EventRegistration,
} from "@/lib/redux/slices/eventRegistrationsSlice";
import { DEFAULT_PAGE_LIMIT } from "@/lib/pagination";
import AdminPagination from "./AdminPagination";
import EventRegistrationViewModal from "./EventRegistrationViewModal";
import PaymentScreenshotModal from "./PaymentScreenshotModal";
import { formatEventFees } from "./eventFormat";

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function EventRegistrationsPage() {
  const dispatch = useAppDispatch();
  const { items, pagination, status, error } = useAppSelector(
    (state) => state.eventRegistrations,
  );
  const [selected, setSelected] = useState<EventRegistration | null>(null);
  const [screenshotOf, setScreenshotOf] = useState<EventRegistration | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchEventRegistrations({ page: 1, limit: DEFAULT_PAGE_LIMIT }));
  }, [dispatch]);

  function loadPage(page: number) {
    dispatch(fetchEventRegistrations({ page, limit: pagination.limit }));
  }

  // First load (nothing to show yet) vs. changing pages (keep the current rows visible).
  const isInitialLoading = status === "loading" && items.length === 0;
  const isPageLoading = status === "loading" && items.length > 0;

  async function handleDelete(registration: EventRegistration) {
    if (!window.confirm(`Delete the registration from "${registration.fullName}"?`)) return;

    setDeletingId(registration.id);
    try {
      await dispatch(deleteEventRegistration(registration.id)).unwrap();
      toast.success("Registration deleted.");
      // Refill this page from the server; it steps back a page if this one is now empty.
      loadPage(pagination.page);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete registration.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-extrabold text-secondary-800">
          Event Registrations
        </h1>
        <p className="mt-1 text-sm text-secondary-500">
          People who have registered for events and workshops on the website.
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-secondary-100 bg-white shadow-sm">
        {isInitialLoading && (
          <p className="p-6 text-sm text-secondary-500">Loading registrations…</p>
        )}

        {status === "failed" && (
          <p className="p-6 text-sm text-red-600">{error ?? "Failed to load registrations."}</p>
        )}

        {status === "succeeded" && items.length === 0 && (
          <div className="flex flex-col items-center gap-2 p-12 text-center text-secondary-400">
            <CalendarCheck className="h-8 w-8" />
            <p className="text-sm">No event registrations yet.</p>
          </div>
        )}

        {status !== "failed" && items.length > 0 && (
          <>
            <div
              className={`overflow-x-auto transition-opacity ${isPageLoading ? "pointer-events-none opacity-50" : ""}`}
              aria-busy={isPageLoading}
            >
              <table className="w-full text-left text-sm">
                <thead className="border-b border-secondary-100 bg-secondary-50 text-xs tracking-wide text-secondary-500 uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Name</th>
                    <th className="px-5 py-3 font-semibold">Mobile</th>
                    <th className="px-5 py-3 font-semibold">Email</th>
                    <th className="px-5 py-3 font-semibold">Event / Workshop</th>
                    <th className="px-5 py-3 font-semibold">Type</th>
                    <th className="px-5 py-3 font-semibold">Fees</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-secondary-100">
                  {items.map((registration) => (
                    <tr key={registration.id} className="hover:bg-secondary-50">
                      <td className="px-5 py-3 font-medium text-secondary-800">
                        {registration.fullName}
                      </td>
                      <td className="px-5 py-3 text-secondary-600">{registration.mobile}</td>
                      <td className="px-5 py-3 text-secondary-600">{registration.email}</td>
                      <td className="px-5 py-3 text-secondary-600">{registration.eventName}</td>
                      <td className="px-5 py-3 text-secondary-600">{registration.type}</td>
                      <td className="px-5 py-3 whitespace-nowrap text-secondary-600">
                        {formatEventFees(registration.fees)}
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                          {registration.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-secondary-500">
                        {formatDate(registration.createdAt)}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setSelected(registration)}
                            aria-label="View details"
                            title="View details"
                            className="inline-flex items-center rounded-md p-1.5 text-primary-700 hover:bg-primary-50"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setScreenshotOf(registration)}
                            disabled={!registration.paymentScreenshotPath}
                            aria-label="View payment screenshot"
                            title={
                              registration.paymentScreenshotPath
                                ? "View payment screenshot"
                                : "No payment (free event)"
                            }
                            className="inline-flex items-center rounded-md p-1.5 text-secondary-600 hover:bg-secondary-100 disabled:opacity-30 disabled:hover:bg-transparent"
                          >
                            <ImageIcon className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(registration)}
                            disabled={deletingId === registration.id}
                            aria-label="Delete registration"
                            title="Delete registration"
                            className="inline-flex items-center rounded-md p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination
              pagination={pagination}
              onPageChange={loadPage}
              disabled={isPageLoading}
              itemLabel="registrations"
            />
          </>
        )}
      </div>

      {selected && (
        <EventRegistrationViewModal registration={selected} onClose={() => setSelected(null)} />
      )}

      {screenshotOf?.paymentScreenshotPath && (
        <PaymentScreenshotModal
          registration={{
            fullName: screenshotOf.fullName,
            paymentScreenshotPath: screenshotOf.paymentScreenshotPath,
          }}
          onClose={() => setScreenshotOf(null)}
        />
      )}
    </div>
  );
}
