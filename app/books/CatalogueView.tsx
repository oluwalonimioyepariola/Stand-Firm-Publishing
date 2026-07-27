"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Book } from "@prisma/client";

import { BookFilters } from "@/components/books/BookFilters";
import { BookGrid } from "@/components/books/BookGrid";
import { EmptyState } from "@/components/books/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import {
  ALL_CATEGORIES,
  applyFilters,
  countLabel,
  isFiltered,
  readFilters,
  writeFilters,
  type CatalogueFilters,
  type SortKey,
} from "@/app/books/catalogue";

/**
 * The interactive half of `/books`.
 *
 * The server has already parsed the query string and filtered nothing away —
 * it hands over the whole catalogue plus the filters it read, so this renders
 * the correct grid during SSR and hydrates onto identical markup. From then on
 * filtering is local and instant; the URL is only bookkeeping.
 */
export function CatalogueView({
  books,
  categories,
  initialFilters,
}: {
  books: Book[];
  categories: string[];
  initialFilters: CatalogueFilters;
}) {
  const searchParams = useSearchParams();
  const paramString = searchParams.toString();

  const [filters, setFilters] = useState<CatalogueFilters>(initialFilters);

  /** The query string we last read from or wrote to, so the effects never fight. */
  const synced = useRef(paramString);

  // Adopt URL changes we did not make — e.g. the footer's category deep links
  // being clicked while this page is already mounted, or a back/forward step.
  useEffect(() => {
    if (paramString === synced.current) return;
    synced.current = paramString;
    setFilters(readFilters(new URLSearchParams(paramString), categories));
  }, [paramString, categories]);

  // Mirror state into the URL so a filtered view is shareable. `replaceState`
  // rather than `router.replace` on purpose: the route is server-rendered from
  // the query string, and we do not want a round trip per keystroke. Next's
  // router observes the native History API, so `useSearchParams` stays honest.
  useEffect(() => {
    const next = writeFilters(new URLSearchParams(paramString), filters);
    if (next === synced.current) return;

    const timer = setTimeout(() => {
      synced.current = next;
      window.history.replaceState(
        null,
        "",
        next ? `${window.location.pathname}?${next}` : window.location.pathname,
      );
    }, 200);
    return () => clearTimeout(timer);
  }, [paramString, filters]);

  const visible = useMemo(() => applyFilters(books, filters), [books, filters]);

  const setCategory = useCallback(
    (category: string) => setFilters((current) => ({ ...current, category })),
    [],
  );
  const setQuery = useCallback(
    (query: string) => setFilters((current) => ({ ...current, query })),
    [],
  );
  const setSort = useCallback(
    (sort: SortKey) => setFilters((current) => ({ ...current, sort })),
    [],
  );
  const clearFilters = useCallback(
    () => setFilters((current) => ({ ...current, category: ALL_CATEGORIES, query: "" })),
    [],
  );

  const filtered = isFiltered(filters);
  const trimmed = filters.query.trim();

  return (
    <>
      <PageHeader
        eyebrow="The catalogue"
        title="Every title in print"
        lede="Faith-building books by Andrew D. Umoren — short enough to finish, weighty enough to return to. Filter by subject, search for a title, or sort by price."
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-[0.8125rem] text-fg-subtle tnum" aria-live="polite">
            {countLabel(visible.length, books.length, filtered)}
          </p>
          {filtered ? (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>
      </PageHeader>

      <div className="border-b border-line">
        <div className="container-page py-6 md:py-7">
          <BookFilters
            categories={categories}
            category={filters.category}
            onCategoryChange={setCategory}
            query={filters.query}
            onQueryChange={setQuery}
            sort={filters.sort}
            onSortChange={setSort}
          />
        </div>
      </div>

      <div className="container-page pt-10 pb-20 md:pt-14 md:pb-24">
        {visible.length === 0 ? (
          <EmptyState
            title="Nothing on that shelf"
            description={describeMiss(filters.category, trimmed)}
            action={
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <BookGrid books={visible} />
        )}
      </div>
    </>
  );
}

/** Say what was filtered, in words, rather than a bare "no results". */
function describeMiss(category: string, query: string): string {
  const narrowed = category !== ALL_CATEGORIES;

  if (narrowed && query) {
    return `No book in ${category} mentions “${query}”. Try the same search across every category, or a shorter phrase — the catalogue is small, so one word usually finds it.`;
  }
  if (query) {
    return `Nothing in the catalogue mentions “${query}”. Try a shorter phrase, or an author or subject rather than a full title.`;
  }
  if (narrowed) {
    return `There is nothing listed under ${category} at the moment. It will appear here as soon as a title goes to print.`;
  }
  return "The shelves are empty just now. Please check back shortly.";
}
