import type { Title as Book } from "@/components/home/Book";

/**
 * Catalogue filtering — pure, no React, no browser APIs.
 *
 * Both halves of `/books` read from here: the server component parses the
 * incoming query string with it so a deep link like
 * `/books?category=Faith+%26+Devotion` renders correctly before any JavaScript
 * runs, and the client view re-uses exactly the same functions so hydration
 * lands on identical markup.
 */

/** Sentinel for "no category filter". Never a real category name. */
export const ALL_CATEGORIES = "All";

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title", label: "Title A–Z" },
  { value: "reverse", label: "Title Z–A" },
  { value: "price-asc", label: "Price low to high" },
  { value: "price-desc", label: "Price high to low" },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]["value"];

export const DEFAULT_SORT: SortKey = "newest";

export type CatalogueFilters = {
  category: string;
  sort: SortKey;
  query: string;
};

export const DEFAULT_FILTERS: CatalogueFilters = {
  category: ALL_CATEGORIES,
  sort: DEFAULT_SORT,
  query: "",
};

export function isSortKey(value: string | null | undefined): value is SortKey {
  return SORT_OPTIONS.some((option) => option.value === value);
}

/** Anything with a `URLSearchParams`-shaped read side. */
type ParamReader = { get(key: string): string | null };

export function toSearchParams(
  record: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === "string") params.set(key, value);
    else if (Array.isArray(value) && value[0] !== undefined)
      params.set(key, value[0]);
  }
  return params;
}

/** The categories actually present in the catalogue, "All" first. */
export function categoriesOf(books: { category: string }[]): string[] {
  const present = Array.from(
    new Set(books.map((book) => book.category).filter(Boolean)),
  );
  present.sort((a, b) => a.localeCompare(b, "en-GB"));
  return [ALL_CATEGORIES, ...present];
}

/**
 * Case-insensitive so hand-typed URLs work, and falls back to "All" rather
 * than showing an empty shelf for a category that no longer exists.
 */
export function resolveCategory(
  value: string | null | undefined,
  categories: string[],
): string {
  if (!value) return ALL_CATEGORIES;
  const needle = value.trim().toLowerCase();
  return (
    categories.find((item) => item.toLowerCase() === needle) ?? ALL_CATEGORIES
  );
}

export function readFilters(
  params: ParamReader,
  categories: string[],
): CatalogueFilters {
  const sort = params.get("sort");
  return {
    category: resolveCategory(params.get("category"), categories),
    sort: isSortKey(sort) ? sort : DEFAULT_SORT,
    query: params.get("q")?.slice(0, 120) ?? "",
  };
}

/** Serialise back out, omitting defaults so a clean view has a clean URL. */
export function writeFilters(
  base: URLSearchParams,
  filters: CatalogueFilters,
): string {
  const next = new URLSearchParams(base);
  const set = (key: string, value: string | null) => {
    if (value) next.set(key, value);
    else next.delete(key);
  };

  set(
    "category",
    filters.category === ALL_CATEGORIES ? null : filters.category,
  );
  set("sort", filters.sort === DEFAULT_SORT ? null : filters.sort);
  set("q", filters.query.trim() || null);

  return next.toString();
}

export function isFiltered(filters: CatalogueFilters): boolean {
  return filters.category !== ALL_CATEGORIES || filters.query.trim().length > 0;
}

function matches(book: Book, needle: string): boolean {
  return (
    book.title.toLowerCase().includes(needle) ||
    book.subtitle?.toLowerCase().includes(needle) ||
    book.isbn?.toLowerCase().includes(needle) ||
    book.author.toLowerCase().includes(needle) ||
    book.category.toLowerCase().includes(needle) ||
    book.description.toLowerCase().includes(needle) ||
    book.longDescription?.toLowerCase().includes(needle) ||
    book.tags.some((tag) => tag.toLowerCase().includes(needle))
  );
}

export function applyFilters(books: Book[], filters: CatalogueFilters): Book[] {
  const needle = filters.query.trim().toLowerCase();

  let list = books;
  if (filters.category !== ALL_CATEGORIES) {
    list = list.filter((book) => book.category === filters.category);
  }
  if (needle) {
    list = list.filter((book) => matches(book, needle));
  }

  const byTitle = (a: Book, b: Book) =>
    a.title.localeCompare(b.title, "en-GB") || a.id.localeCompare(b.id);
  const sorted = [...list];
  const price = (book: Book) => book.paperback ?? (book.epubReady ? 0 : null);
  function comparePrice(a: Book, b: Book) {
    const left = price(a),
      right = price(b);
    if (left === null || right === null)
      return Number(left === null) - Number(right === null) || byTitle(a, b);
    return (
      (filters.sort === "price-asc" ? 1 : -1) * (left - right) || byTitle(a, b)
    );
  }

  switch (filters.sort) {
    case "reverse":
      sorted.sort((a, b) => byTitle(b, a));
      break;
    case "title":
      sorted.sort(byTitle);
      break;
    case "price-asc":
    case "price-desc":
      sorted.sort(comparePrice);
      break;
    case "oldest":
    case "newest":
    default:
      sorted.sort(
        (a, b) =>
          (filters.sort === "oldest" ? 1 : -1) *
            (+new Date(a.publishedAt) - +new Date(b.publishedAt)) ||
          byTitle(a, b),
      );
      break;
  }

  return sorted;
}

/** "5 titles" / "3 of 5 titles" — the live count in the page header. */
export function countLabel(
  shown: number,
  total: number,
  filtered: boolean,
): string {
  const noun = total === 1 ? "title" : "titles";
  if (!filtered) return `${total} ${noun}`;
  return `${shown} of ${total} ${noun}`;
}
