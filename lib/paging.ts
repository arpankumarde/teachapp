// Pages of a product list. Pure, so pages and client components share it.

export const PAGE_SIZE = 20

export function pageCount(total: number) {
  return Math.max(1, Math.ceil(total / PAGE_SIZE))
}

// From ?page=. Anything unreadable is page 1, and past the end is the last page.
export function readPage(raw: unknown, total: number) {
  const page = typeof raw === "string" && /^[1-9]\d{0,3}$/.test(raw) ? +raw : 1
  return Math.min(page, pageCount(total))
}
