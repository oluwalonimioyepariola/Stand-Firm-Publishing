"use client";
import { useMemo, useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  ArrowDownWideNarrow,
  ChevronDown,
  BookOpen,
} from "lucide-react";
import { LibraryShelf } from "@/components/books/LibraryShelf";
import { useReader } from "@/components/home/useReader";
import type { Title } from "@/components/home/Book";
import {
  SORT_OPTIONS,
  applyFilters,
  readFilters,
  writeFilters,
  countLabel,
  isFiltered,
  type CatalogueFilters,
  type SortKey,
} from "./catalogue";

export function CatalogueView({
  books,
  categories,
  initialFilters,
}: {
  books: Title[];
  categories: string[];
  initialFilters: CatalogueFilters;
}) {
  const params = useSearchParams();
  const raw = params.toString();
  const filters = useMemo(
    () => readFilters(new URLSearchParams(raw), categories),
    [raw, categories],
  );
  const [term, setTerm] = useState(initialFilters.query);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const visible = useMemo(() => applyFilters(books, filters), [books, filters]);
  const { open, card } = useReader(books);
  useEffect(() => {
    const pop = () => {
      clearTimeout(timer.current);
      setTerm(new URLSearchParams(location.search).get("q") ?? "");
    };
    window.addEventListener("popstate", pop);
    return () => {
      window.removeEventListener("popstate", pop);
      clearTimeout(timer.current);
    };
  }, []);
  function update(patch: Partial<CatalogueFilters>, replace = false) {
    clearTimeout(timer.current);
    const query = writeFilters(new URLSearchParams(location.search), {
      ...filters,
      query: term,
      ...patch,
    });
    const path = location.pathname + (query ? "?" + query : "");
    if (replace) history.replaceState(null, "", path);
    else history.pushState(null, "", path);
  }
  return (
    <>
      <div id="library">
        <div className="lib-wrap">
          <div className="lib-top">
            <h1 id="libTitle">The Bookshelf</h1>
            <div className="lib-tools">
              <label className="lib-find">
                <Search aria-hidden />
                <input
                  type="search"
                  maxLength={120}
                  aria-label="Search books"
                  placeholder="Search books…"
                  autoComplete="off"
                  value={term}
                  onChange={(e) => {
                    const query = e.target.value;
                    setTerm(query);
                    clearTimeout(timer.current);
                    timer.current = setTimeout(
                      () => update({ query }, true),
                      180,
                    );
                  }}
                />
              </label>
              <label className="lib-order">
                <ArrowDownWideNarrow aria-hidden />
                <select
                  aria-label="Sort books"
                  value={filters.sort}
                  onChange={(e) => update({ sort: e.target.value as SortKey })}
                >
                  {SORT_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden />
              </label>
            </div>
          </div>
          <div className="lib-line">
            <div
              className="lib-subjects"
              role="group"
              aria-label="Filter by category"
            >
              {categories.map((category) => (
                <button
                  key={category}
                  aria-pressed={category === filters.category}
                  onClick={() => update({ category })}
                >
                  {category}
                </button>
              ))}
            </div>
            <span id="libCount" role="status">
              {countLabel(visible.length, books.length, isFiltered(filters))}
            </span>
          </div>
          <div className="case-wrap">
            <LibraryShelf books={visible} onPick={open} />
            {!visible.length && (
              <div className="nothing">
                <BookOpen />
                <h2>No books found.</h2>
                <button
                  onClick={() => {
                    setTerm("");
                    update({ category: categories[0], query: "" });
                  }}
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      {card}
    </>
  );
}
