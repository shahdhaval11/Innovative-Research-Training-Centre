// Shared pagination helpers for admin list APIs.

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_LIMIT = 10;
export const MAX_PAGE_LIMIT = 100;

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type PaginationParams = {
  page: number;
  limit: number;
};

function toPositiveInt(value: string | null | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
}

// Reads `page` and `limit` from a request's query string, falling back to page 1 / 10 per page.
export function parsePaginationParams(searchParams: URLSearchParams): PaginationParams {
  return {
    page: toPositiveInt(searchParams.get("page"), DEFAULT_PAGE),
    limit: Math.min(toPositiveInt(searchParams.get("limit"), DEFAULT_PAGE_LIMIT), MAX_PAGE_LIMIT),
  };
}

// Given the total count, clamps the requested page into range and returns the Mongo skip value.
export function resolvePagination(
  total: number,
  { page, limit }: PaginationParams,
): PaginationMeta & { skip: number } {
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  const current = Math.min(Math.max(page, 1), totalPages);
  return { page: current, limit, total, totalPages, skip: (current - 1) * limit };
}
