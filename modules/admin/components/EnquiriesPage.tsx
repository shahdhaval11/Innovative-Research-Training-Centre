"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, Inbox, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { useAppDispatch, useAppSelector } from "@/lib/redux/hooks";
import {
  deleteEnquiries,
  deleteEnquiry,
  fetchEnquiries,
  markEnquirySeen,
  type Enquiry,
} from "@/lib/redux/slices/enquiriesSlice";
import { DEFAULT_PAGE_LIMIT } from "@/lib/pagination";
import AdminPagination from "./AdminPagination";
import ConfirmDeleteModal from "./ConfirmDeleteModal";
import EnquiryViewModal from "./EnquiryViewModal";

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// What the confirm dialog is about to delete: one row, or the ticked rows.
type PendingDelete = { kind: "single"; enquiry: Enquiry } | { kind: "bulk"; ids: string[] };

const CHECKBOX = "h-4 w-4 cursor-pointer rounded border-secondary-300 accent-primary-600";

export default function EnquiriesPage() {
  const dispatch = useAppDispatch();
  const { items, pagination, status, error } = useAppSelector((state) => state.enquiries);
  const [selected, setSelected] = useState<Enquiry | null>(null);
  // Ticked rows on the current page (cleared on page change).
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [deleting, setDeleting] = useState(false);
  const selectAllRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    dispatch(fetchEnquiries({ page: 1, limit: DEFAULT_PAGE_LIMIT }));
  }, [dispatch]);

  function loadPage(page: number) {
    setCheckedIds(new Set());
    dispatch(fetchEnquiries({ page, limit: pagination.limit }));
  }

  // First load (nothing to show yet) vs. changing pages (keep the current rows visible).
  const isInitialLoading = status === "loading" && items.length === 0;
  const isPageLoading = status === "loading" && items.length > 0;

  // Only count ticks for rows that are actually on screen.
  const checkedOnPage = items.filter((item) => checkedIds.has(item.id));
  const allChecked = items.length > 0 && checkedOnPage.length === items.length;
  const someChecked = checkedOnPage.length > 0 && !allChecked;

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = someChecked;
  }, [someChecked]);

  function toggleAll() {
    setCheckedIds(allChecked ? new Set() : new Set(items.map((item) => item.id)));
  }

  function toggleOne(id: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  function handleView(enquiry: Enquiry) {
    setSelected(enquiry);
    if (enquiry.status !== "seen") {
      dispatch(markEnquirySeen(enquiry.id));
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;

    setDeleting(true);
    try {
      if (pendingDelete.kind === "single") {
        await dispatch(deleteEnquiry(pendingDelete.enquiry.id)).unwrap();
        toast.success("Enquiry deleted.");
      } else {
        await dispatch(deleteEnquiries(pendingDelete.ids)).unwrap();
        const count = pendingDelete.ids.length;
        toast.success(`${count} ${count === 1 ? "enquiry" : "enquiries"} deleted.`);
      }
      setPendingDelete(null);
      // Refill this page from the server; it steps back a page if this one is now empty.
      loadPage(pagination.page);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete.");
    } finally {
      setDeleting(false);
    }
  }

  const deleteCount = pendingDelete?.kind === "bulk" ? pendingDelete.ids.length : 1;

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-extrabold text-secondary-800">Enquiries</h1>
        <p className="mt-1 text-sm text-secondary-500">
          Enquiries submitted by visitors through the website contact form.
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-secondary-100 bg-white shadow-sm">
        {isInitialLoading && (
          <p className="p-6 text-sm text-secondary-500">Loading enquiries…</p>
        )}

        {status === "failed" && (
          <p className="p-6 text-sm text-red-600">{error ?? "Failed to load enquiries."}</p>
        )}

        {status === "succeeded" && items.length === 0 && (
          <div className="flex flex-col items-center gap-2 p-12 text-center text-secondary-400">
            <Inbox className="h-8 w-8" />
            <p className="text-sm">No enquiries yet.</p>
          </div>
        )}

        {status !== "failed" && items.length > 0 && (
          <>
            {checkedOnPage.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-secondary-100 bg-primary-50/60 px-5 py-2.5">
                <p className="text-sm text-secondary-700">
                  <span className="font-semibold">{checkedOnPage.length}</span> selected
                  <button
                    type="button"
                    onClick={() => setCheckedIds(new Set())}
                    className="ml-3 text-xs font-semibold text-secondary-500 hover:text-secondary-800"
                  >
                    Clear
                  </button>
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setPendingDelete({ kind: "bulk", ids: checkedOnPage.map((item) => item.id) })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete selected
                </button>
              </div>
            )}

            <div
              className={`overflow-x-auto transition-opacity ${isPageLoading ? "pointer-events-none opacity-50" : ""}`}
              aria-busy={isPageLoading}
            >
              <table className="w-full text-left text-sm">
                <thead className="border-b border-secondary-100 bg-secondary-50 text-xs tracking-wide text-secondary-500 uppercase">
                  <tr>
                    <th className="w-10 py-3 pr-1 pl-5">
                      <input
                        ref={selectAllRef}
                        type="checkbox"
                        checked={allChecked}
                        onChange={toggleAll}
                        aria-label="Select all enquiries on this page"
                        className={CHECKBOX}
                      />
                    </th>
                    <th className="px-5 py-3 font-semibold">Name</th>
                    <th className="px-5 py-3 font-semibold">Email</th>
                    <th className="px-5 py-3 font-semibold">Phone</th>
                    <th className="px-5 py-3 font-semibold">Service</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-secondary-100">
                  {items.map((enquiry) => {
                    const unseen = enquiry.status !== "seen";
                    const checked = checkedIds.has(enquiry.id);
                    return (
                      <tr
                        key={enquiry.id}
                        className={
                          checked
                            ? "bg-primary-50"
                            : unseen
                              ? "bg-primary-50/40 hover:bg-primary-50"
                              : "hover:bg-secondary-50"
                        }
                      >
                        <td className="w-10 py-3 pr-1 pl-5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleOne(enquiry.id)}
                            aria-label={`Select enquiry from ${enquiry.name}`}
                            className={CHECKBOX}
                          />
                        </td>
                        <td className="px-5 py-3 font-medium text-secondary-800">
                          <span className="inline-flex items-center gap-2">
                            {unseen && (
                              <span
                                className="h-2 w-2 shrink-0 rounded-full bg-primary-600"
                                aria-label="Unseen"
                              />
                            )}
                            {enquiry.name}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-secondary-600">{enquiry.email}</td>
                        <td className="px-5 py-3 text-secondary-600">{enquiry.phone}</td>
                        <td className="px-5 py-3 text-secondary-600">{enquiry.service}</td>
                        <td className="px-5 py-3 text-secondary-500">
                          {formatDate(enquiry.createdAt)}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleView(enquiry)}
                            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-primary-700 hover:bg-primary-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete({ kind: "single", enquiry })}
                            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <AdminPagination
              pagination={pagination}
              onPageChange={loadPage}
              disabled={isPageLoading}
              itemLabel="enquiries"
            />
          </>
        )}
      </div>

      {selected && <EnquiryViewModal enquiry={selected} onClose={() => setSelected(null)} />}

      {pendingDelete && (
        <ConfirmDeleteModal
          title={deleteCount === 1 ? "Delete enquiry?" : `Delete ${deleteCount} enquiries?`}
          message={
            pendingDelete.kind === "single"
              ? `The enquiry from "${pendingDelete.enquiry.name}" will be permanently removed.`
              : `The ${deleteCount === 1 ? "selected enquiry" : `${deleteCount} selected enquiries`} will be permanently removed. This cannot be undone.`
          }
          busy={deleting}
          onConfirm={handleConfirmDelete}
          onClose={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
