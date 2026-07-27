"use client";

import { useRef } from "react";
import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SORT_OPTIONS, isSortKey, type SortKey } from "@/app/books/catalogue";
import { cn } from "@/lib/utils";

/**
 * The catalogue's filter bar. Presentational and fully controlled — the route
 * owns the state and the URL; this only reports intent.
 *
 * Category chips are real buttons with `aria-pressed`, not links, because
 * filtering is instant and local. On a phone they scroll to the screen edge;
 * from `lg` they wrap.
 */
export function BookFilters({
  categories,
  category,
  onCategoryChange,
  query,
  onQueryChange,
  sort,
  onSortChange,
}: {
  categories: string[];
  category: string;
  onCategoryChange: (value: string) => void;
  query: string;
  onQueryChange: (value: string) => void;
  sort: SortKey;
  onSortChange: (value: SortKey) => void;
}) {
  const searchRef = useRef<HTMLInputElement>(null);

  return (
    <section aria-label="Filter books" className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Search */}
        <div className="relative w-full sm:max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-subtle"
          />
          <Input
            id="catalogue-search"
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query) {
                event.preventDefault();
                onQueryChange("");
              }
            }}
            placeholder="Search titles, tags, subjects"
            aria-label="Search the catalogue"
            // the native WebKit cancel button would sit beside ours
            className="pr-10 pl-10 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                onQueryChange("");
                searchRef.current?.focus();
              }}
              aria-label="Clear search"
              className="focus-brass absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-fg-subtle transition-colors duration-150 hover:bg-white/6 hover:text-fg"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        {/* Sort */}
        <div className="flex w-full items-center gap-3 sm:w-auto sm:shrink-0">
          <label htmlFor="catalogue-sort" className="eyebrow-muted shrink-0">
            Sort
          </label>
          <div className="min-w-0 flex-1 sm:w-[12.5rem] sm:flex-none">
            <Select
              id="catalogue-sort"
              value={sort}
              onChange={(event) => {
                if (isSortKey(event.target.value)) onSortChange(event.target.value);
              }}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {/* Categories — the negative margins match `container-page` padding, so the
          strip runs to the screen edge without widening the page. */}
      <div
        role="group"
        aria-label="Filter by category"
        className={cn(
          "no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-1",
          "md:-mx-8 md:px-8",
          "lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0",
        )}
      >
        {categories.map((item) => {
          const active = item === category;
          return (
            <button
              key={item}
              type="button"
              onClick={() => onCategoryChange(item)}
              aria-pressed={active}
              className={cn(
                "focus-brass relative inline-flex h-8 shrink-0 items-center rounded-full border px-3.5",
                "text-[0.8125rem] whitespace-nowrap transition-colors duration-150 ease-out",
                // lifts the touch target to 40px without fattening the pill
                "after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
                active
                  ? "border-brass-400/50 bg-brass-400/10 text-brass-300"
                  : "border-line-strong text-fg-muted hover:border-white/25 hover:text-fg",
              )}
            >
              {item}
            </button>
          );
        })}
      </div>
    </section>
  );
}
