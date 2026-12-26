"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { useAppDispatch, useAppSelector } from "@/lib/redux/hooks";
import {
  createDuration,
  deleteDuration,
  fetchDurations,
  updateDuration,
  type Duration,
} from "@/lib/redux/slices/durationsSlice";
import { formatFee } from "../constData/internshipManage";
import { DEFAULT_PAGE_LIMIT } from "@/lib/pagination";
import AdminPagination from "./AdminPagination";
import ConfirmDeleteModal from "./ConfirmDeleteModal";
import DurationFormModal from "./DurationFormModal";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function ManageDurationsPage() {
  const dispatch = useAppDispatch();
  const { items, pagination, status, error } = useAppSelector((state) => state.durations);
  const [formOpen, setFormOpen] = useState(false);
  // The duration being edited; null while adding a new one.
  const [editing, setEditing] = useState<Duration | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Duration | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  useEffect(() => {
    dispatch(fetchDurations({ type: "internship", page: 1, limit: DEFAULT_PAGE_LIMIT }));
  }, [dispatch]);

  function loadPage(page: number) {
    dispatch(fetchDurations({ type: "internship", page, limit: pagination.limit }));
  }

  // First load (nothing to show yet) vs. changing pages (keep the current rows visible).
  const isInitialLoading = status === "loading" && items.length === 0;
  const isPageLoading = status === "loading" && items.length > 0;

  function openForm(duration: Duration | null) {
    setEditing(duration);
    setFormOpen(true);
  }

  async function handleSave(data: { duration: string; amount: string }) {
    setSaving(true);
    try {
      if (editing) {
        await dispatch(updateDuration({ id: editing.id, ...data })).unwrap();
        toast.success("Duration updated.");
        setFormOpen(false);
      } else {
        await dispatch(createDuration({ ...data, type: "internship" })).unwrap();
        toast.success("Duration added.");
        setFormOpen(false);
        // Newest first, so the new duration is at the top of page 1.
        loadPage(1);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save duration.");
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;

    setDeletingBusy(true);
    try {
      await dispatch(deleteDuration(deleting.id)).unwrap();
      toast.success("Duration deleted.");
      setDeleting(null);
      // Refill this page from the server; it steps back a page if this one is now empty.
      loadPage(pagination.page);
    } catch (err) {
      // e.g. an internship started using it since the page loaded (server answers 409).
      toast.error(err instanceof Error ? err.message : "Failed to delete duration.");
      setDeleting(null);
      loadPage(pagination.page);
    } finally {
      setDeletingBusy(false);
    }
  }

  return (
    <div>
      <Link
        href="/admin/internships"
        className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-secondary-500 hover:text-secondary-800"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Manage Internship
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-secondary-800">
            Manage Duration
          </h1>
          <p className="mt-1 text-sm text-secondary-500">
            Add, edit and remove the durations and fees available for internships.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openForm(null)}
          className="inline-flex shrink-0 items-center gap-2 rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Add Duration
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-secondary-100 bg-white shadow-sm">
        {isInitialLoading && (
          <p className="p-6 text-sm text-secondary-500">Loading durations…</p>
        )}

        {status === "failed" && (
          <p className="p-6 text-sm text-red-600">{error ?? "Failed to load durations."}</p>
        )}

        {status === "succeeded" && items.length === 0 && (
          <div className="flex flex-col items-center gap-2 p-12 text-center text-secondary-400">
            <Clock className="h-8 w-8" />
            <p className="text-sm">No duration found.</p>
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
                    <th className="px-5 py-3 font-semibold">#</th>
                    <th className="px-5 py-3 font-semibold">Duration</th>
                    <th className="px-5 py-3 font-semibold">Amount</th>
                    <th className="px-5 py-3 font-semibold">Used By</th>
                    <th className="px-5 py-3 font-semibold">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-secondary-100">
                  {items.map((item, i) => {
                    const usedBy = item.internshipCount ?? 0;
                    return (
                      <tr key={item.id} className="hover:bg-secondary-50">
                        <td className="px-5 py-3 text-secondary-500">
                          {(pagination.page - 1) * pagination.limit + i + 1}
                        </td>
                        <td className="px-5 py-3 font-medium text-secondary-800">
                          {item.duration}
                        </td>
                        <td className="px-5 py-3 text-secondary-600">{formatFee(Number(item.amount))}</td>
                        <td className="px-5 py-3 whitespace-nowrap text-secondary-600">
                          {usedBy > 0 ? (
                            plural(usedBy, "internship")
                          ) : (
                            <span className="text-secondary-400">Not used</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openForm(item)}
                            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-secondary-600 hover:bg-secondary-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(item)}
                            disabled={usedBy > 0}
                            title={
                              usedBy > 0
                                ? `Used by ${plural(usedBy, "internship")}. Change their duration before deleting.`
                                : undefined
                            }
                            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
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
              itemLabel="durations"
            />
          </>
        )}
      </div>

      {formOpen && (
        <DurationFormModal
          duration={editing}
          onClose={() => setFormOpen(false)}
          onSave={handleSave}
          saving={saving}
        />
      )}

      {deleting && (
        <ConfirmDeleteModal
          title="Delete duration?"
          message={`"${deleting.duration}" (${formatFee(Number(deleting.amount))}) will be permanently removed. This cannot be undone.`}
          busy={deletingBusy}
          onConfirm={handleConfirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
