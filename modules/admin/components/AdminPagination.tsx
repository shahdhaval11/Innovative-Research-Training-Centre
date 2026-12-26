"use client";

import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@/lib/pagination";

// First, last, and the pages around the current one; gaps become "…".
function pageItems(page: number, totalPages: number): (number | "gap")[] {
  const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
  const pages = [...wanted].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const items: (number | "gap")[] = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) items.push("gap");
    items.push(p);
  });
  return items;
}

const BOX =
  "flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-semibold transition-colors";

// Footer for admin list tables: "Showing 11–20 of 45" plus page buttons.
export default function AdminPagination({
  pagination,
  onPageChange,
  disabled = false,
  itemLabel = "items",
}: {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  itemLabel?: string;
}) {
  const { page, limit, total, totalPages } = pagination;
  if (total === 0) return null;

  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  const goTo = (target: number) => {
    if (disabled || target < 1 || target > totalPages || target === page) return;
    onPageChange(target);
  };

  const arrow = (target: number, label: string, Icon: typeof ChevronLeft) => (
    <button
      type="button"
      onClick={() => goTo(target)}
      disabled={disabled || target < 1 || target > totalPages}
      aria-label={label}
      className={clsx(
        BOX,
        "text-secondary-600 hover:bg-primary-50 hover:text-primary-700",
        "disabled:cursor-not-allowed disabled:text-secondary-300 disabled:hover:bg-transparent",
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-secondary-100 px-5 py-3 sm:flex-row">
      <p className="text-xs text-secondary-500">
        Showing <span className="font-semibold text-secondary-700">{from}</span>–
        <span className="font-semibold text-secondary-700">{to}</span> of{" "}
        <span className="font-semibold text-secondary-700">{total}</span> {itemLabel}
      </p>

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-1">
          {arrow(page - 1, "Previous page", ChevronLeft)}
          {pageItems(page, totalPages).map((item, i) =>
            item === "gap" ? (
              <span key={`gap-${i}`} aria-hidden className={clsx(BOX, "text-secondary-400")}>
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => goTo(item)}
                disabled={disabled && item !== page}
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                className={clsx(
                  BOX,
                  item === page
                    ? "bg-primary-600 text-white shadow-sm"
                    : "text-secondary-600 hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed",
                )}
              >
                {item}
              </button>
            ),
          )}
          {arrow(page + 1, "Next page", ChevronRight)}
        </nav>
      )}
    </div>
  );
}
