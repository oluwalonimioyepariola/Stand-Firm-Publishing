"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Book } from "@prisma/client";
import { ExternalLink, Loader2, Pencil, Search, Trash2 } from "lucide-react";

import { CoverThumb } from "@/components/admin/CoverThumb";
import { formatCount, LOW_STOCK_THRESHOLD, mediumDate } from "@/components/admin/metrics";
import { SortableHead, type SortDirection } from "@/components/admin/SortableHead";
import { EmptyState } from "@/components/books/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPrice } from "@/lib/utils";

type SortKey = "title" | "price" | "stock" | "updated";

const ALL = "ALL";

export function BooksTable({ books }: { books: Book[] }) {
  const router = useRouter();
  const { toast } = useToast();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(ALL);
  const [sortKey, setSortKey] = useState<SortKey>("updated");
  const [direction, setDirection] = useState<SortDirection>("descending");
  const [pending, setPending] = useState<Book | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Read off the catalogue rather than `BOOK_CATEGORIES`, so a book filed under
  // a retired category never becomes unreachable through the filter.
  const categories = useMemo(
    () => [...new Set(books.map((book) => book.category))].sort((a, b) => a.localeCompare(b)),
    [books],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = books.filter((book) => {
      if (category !== ALL && book.category !== category) return false;
      if (!needle) return true;
      return [book.title, book.category, book.author, book.isbn ?? ""].some((field) =>
        field.toLowerCase().includes(needle),
      );
    });

    const sign = direction === "ascending" ? 1 : -1;
    return rows.sort((a, b) => {
      if (sortKey === "price") return sign * (a.price - b.price);
      if (sortKey === "stock") return sign * (a.stock - b.stock);
      if (sortKey === "updated")
        return sign * (a.updatedAt.getTime() - b.updatedAt.getTime());
      return sign * a.title.localeCompare(b.title);
    });
  }, [books, query, category, sortKey, direction]);

  function sortBy(next: SortKey) {
    if (next === sortKey) {
      setDirection((previous) => (previous === "ascending" ? "descending" : "ascending"));
      return;
    }
    setSortKey(next);
    setDirection(next === "title" ? "ascending" : "descending");
  }

  const sortState = (candidate: SortKey): SortDirection | "none" =>
    sortKey === candidate ? direction : "none";

  const filtering = query.trim().length > 0 || category !== ALL;

  async function confirmDelete() {
    if (!pending) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/books/${pending.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("The book could not be deleted.");
      toast(`“${pending.title}” was deleted.`, "success");
      setPending(null);
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "The book could not be deleted.", "error");
    } finally {
      setDeleting(false);
    }
  }

  if (books.length === 0) {
    return (
      <EmptyState
        title="No titles in the catalogue"
        description="Add the first book and it will appear on the storefront straight away."
        action={
          <Button variant="brass" asChild>
            <Link href="/admin/books/new">Add a Book</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_13rem_13rem]">
        <Field>
          <Label htmlFor="book-search">Search</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-subtle"
              aria-hidden="true"
            />
            <Input
              id="book-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Title, author, category or ISBN"
              className="pl-10"
            />
          </div>
        </Field>

        <Field>
          <Label htmlFor="book-category-filter">Category</Label>
          <Select
            id="book-category-filter"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value={ALL}>All categories</option>
            {categories.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </Field>

        <Field>
          <Label htmlFor="book-sort">Sort by</Label>
          <Select
            id="book-sort"
            value={`${sortKey}:${direction}`}
            onChange={(event) => {
              const [key, dir] = event.target.value.split(":");
              setSortKey(key as SortKey);
              setDirection(dir as SortDirection);
            }}
          >
            <option value="updated:descending">Recently updated</option>
            <option value="updated:ascending">Least recently updated</option>
            <option value="title:ascending">Title, A–Z</option>
            <option value="title:descending">Title, Z–A</option>
            <option value="price:descending">Price, high to low</option>
            <option value="price:ascending">Price, low to high</option>
            <option value="stock:ascending">Stock, lowest first</option>
            <option value="stock:descending">Stock, highest first</option>
          </Select>
        </Field>
      </div>

      <p aria-live="polite" className="tnum text-[0.8125rem] text-fg-subtle">
        {formatCount(filtered.length)} of {formatCount(books.length)}{" "}
        {books.length === 1 ? "title" : "titles"}
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          title="Nothing matches those filters"
          description="Try a shorter phrase, or widen the category filter to see the whole catalogue."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setCategory(ALL);
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : (
        <>
          {/* Phones get a stacked list: eight columns cannot be read at 390px. */}
          <ul className="flex flex-col gap-3 sm:hidden">
            {filtered.map((book) => (
              <li key={book.id} className="flex gap-3 rounded-lg border border-line bg-ink-850 p-3">
                <CoverThumb
                  title={book.title}
                  author={book.author}
                  coverImage={book.coverImage}
                  slug={book.slug}
                  width="w-12"
                />

                <div className="min-w-0 flex-1">
                  <p className="font-serif text-[0.9375rem] leading-snug font-medium text-fg">
                    {book.title}
                  </p>
                  <p className="mt-0.5 text-[0.75rem] text-fg-subtle">{book.category}</p>

                  <p className="tnum mt-2 text-[0.8125rem] text-fg">
                    {book.hasPhysical ? formatPrice(book.price) : "Ebook only"}
                    {book.hasDigital && (
                      <span className="text-fg-subtle"> · ebook free</span>
                    )}
                    {book.hasDigital && !book.digitalFileUrl && (
                      <Badge variant="warn" className="ml-2 align-middle">
                        No file
                      </Badge>
                    )}
                  </p>
                  <p className="tnum mt-1 text-[0.75rem] text-fg-subtle">
                    {book.stock} in stock · updated {mediumDate(book.updatedAt)}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <BookFlags book={book} />
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/books/${book.id}/edit`}>Edit</Link>
                    </Button>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/books/${book.slug}`}>View</Link>
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => setPending(book)}>
                      Delete
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden rounded-lg border border-line bg-ink-850 sm:block">
            <Table>
              <TableCaption className="px-4 pb-4 text-left">
                The catalogue as it appears on the storefront
                {filtering ? ", filtered" : ""}. Stock is flagged below{" "}
                {LOW_STOCK_THRESHOLD} copies.
              </TableCaption>

              <TableHeader>
                <TableRow>
                  <SortableHead
                    label="Title"
                    state={sortState("title")}
                    onSort={() => sortBy("title")}
                  />
                  <TableHead scope="col" className="hidden lg:table-cell">
                    Category
                  </TableHead>
                  <SortableHead
                    label="Paperback"
                    align="right"
                    state={sortState("price")}
                    onSort={() => sortBy("price")}
                  />
                  <TableHead scope="col" className="hidden text-right md:table-cell">
                    Ebook
                  </TableHead>
                  <SortableHead
                    label="Stock"
                    align="right"
                    state={sortState("stock")}
                    onSort={() => sortBy("stock")}
                  />
                  <TableHead scope="col" className="hidden xl:table-cell">
                    Flags
                  </TableHead>
                  <SortableHead
                    label="Updated"
                    className="hidden xl:table-cell"
                    state={sortState("updated")}
                    onSort={() => sortBy("updated")}
                  />
                  <TableHead scope="col" className="text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filtered.map((book) => (
                  <TableRow key={book.id}>
                    <TableCell className="py-3">
                      <div className="flex items-center gap-3">
                        <CoverThumb
                          title={book.title}
                          author={book.author}
                          coverImage={book.coverImage}
                          slug={book.slug}
                        />
                        <div className="min-w-0">
                          <Link
                            href={`/admin/books/${book.id}/edit`}
                            className="focus-brass block rounded-sm font-serif text-[0.9375rem] leading-snug font-medium text-fg transition-colors hover:text-brass-200"
                          >
                            {book.title}
                          </Link>
                          <p className="mt-0.5 text-[0.75rem] text-fg-subtle">{book.author}</p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="hidden lg:table-cell">{book.category}</TableCell>

                    <TableCell className="tnum text-right text-fg">
                      {book.hasPhysical ? formatPrice(book.price) : "—"}
                    </TableCell>

                    <TableCell className="hidden text-right md:table-cell">
                      {!book.hasDigital ? (
                        <span className="text-fg-subtle">—</span>
                      ) : book.digitalFileUrl ? (
                        <span className="text-fg">Free</span>
                      ) : (
                        <span className="inline-flex items-center gap-2">
                          <span className="text-fg">Free</span>
                          <Badge variant="warn">No file</Badge>
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="text-right">
                      <span className="tnum inline-flex items-center gap-2 text-fg">
                        {book.stock}
                        {book.hasPhysical && book.stock < LOW_STOCK_THRESHOLD && (
                          <Badge variant={book.stock === 0 ? "bad" : "warn"}>
                            {book.stock === 0 ? "Out" : "Low"}
                          </Badge>
                        )}
                      </span>
                    </TableCell>

                    <TableCell className="hidden xl:table-cell">
                      <div className="flex flex-wrap gap-1.5">
                        <BookFlags book={book} />
                      </div>
                    </TableCell>

                    <TableCell className="tnum hidden whitespace-nowrap text-fg-subtle xl:table-cell">
                      {mediumDate(book.updatedAt)}
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" asChild>
                          <Link
                            href={`/admin/books/${book.id}/edit`}
                            aria-label={`Edit ${book.title}`}
                          >
                            <Pencil className="size-4" />
                          </Link>
                        </Button>

                        <Button variant="ghost" size="icon-sm" asChild>
                          <Link
                            href={`/books/${book.slug}`}
                            aria-label={`View ${book.title} on the storefront`}
                          >
                            <ExternalLink className="size-4" />
                          </Link>
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${book.title}`}
                          onClick={() => setPending(book)}
                          className="hover:text-bad"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <Dialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setPending(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this book?</DialogTitle>
            <DialogDescription>
              “{pending?.title}” will be removed from the catalogue and the storefront. Past
              orders keep their records. This cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" disabled={deleting} onClick={() => setPending(null)}>
              Keep it
            </Button>
            <Button variant="destructive" disabled={deleting} onClick={() => void confirmDelete()}>
              {deleting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {deleting ? "Deleting…" : "Delete Book"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Featured, new release, and whether a download exists — nothing else. */
function BookFlags({ book }: { book: Book }) {
  const flags = [
    book.isFeatured && <Badge key="featured">Featured</Badge>,
    book.isNewRelease && (
      <Badge key="new" variant="info">
        New Release
      </Badge>
    ),
    book.heroPosition != null && (
      <Badge key="hero" variant="default">
        Hero {book.heroPosition}
      </Badge>
    ),
    book.hasDigital && (
      <Badge key="digital" variant="quiet">
        {book.hasPhysical ? "Digital" : "Digital only"}
      </Badge>
    ),
  ].filter(Boolean);

  if (flags.length === 0) return <span className="text-fg-subtle">—</span>;
  return <>{flags}</>;
}
