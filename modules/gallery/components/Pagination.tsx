import Link from "next/link";
import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";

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
  "flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-sm font-semibold transition-colors";

export default function Pagination({
  page,
  totalPages,
  hrefFor,
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  const arrow = (target: number, label: string, Icon: typeof ChevronLeft) =>
    target < 1 || target > totalPages ? (
      <span aria-hidden className={clsx(BOX, "text-secondary-300")}>
        <Icon className="h-4 w-4" />
      </span>
    ) : (
      <Link
        href={hrefFor(target)}
        aria-label={label}
        className={clsx(BOX, "text-secondary-600 hover:bg-primary-50 hover:text-primary-700")}
      >
        <Icon className="h-4 w-4" />
      </Link>
    );

  return (
    <nav aria-label="Gallery pages" className="mt-10 flex items-center justify-center gap-1">
      {arrow(page - 1, "Previous page", ChevronLeft)}
      {pageItems(page, totalPages).map((item, i) =>
        item === "gap" ? (
          <span key={`gap-${i}`} aria-hidden className={clsx(BOX, "text-secondary-400")}>
            …
          </span>
        ) : item === page ? (
          <span
            key={item}
            aria-current="page"
            className={clsx(BOX, "bg-primary-600 text-white shadow-sm")}
          >
            {item}
          </span>
        ) : (
          <Link
            key={item}
            href={hrefFor(item)}
            aria-label={`Page ${item}`}
            className={clsx(BOX, "text-secondary-600 hover:bg-primary-50 hover:text-primary-700")}
          >
            {item}
          </Link>
        ),
      )}
      {arrow(page + 1, "Next page", ChevronRight)}
    </nav>
  );
}
