"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Book } from "@prisma/client";

import { MAX_HERO_BOOKS, type HeroSlotSummary } from "@/lib/hero";
import { Loader2, Trash2 } from "lucide-react";

import { ToggleField } from "@/components/admin/ToggleField";
import { BookCover } from "@/components/books/BookCover";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldHint } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/ToastProvider";
import { UploadButton } from "@/lib/uploadthing";
import { linkFields, validBookLink } from "@/lib/printlink";
import { BOOK_CATEGORIES } from "@/lib/utils";

type BookFormValues = {
  title: string;
  author: string;
  description: string;
  longDescription: string;
  category: string;
  tags: string;
  isbn: string;
  pages: string;
  price: string;
  publishedAt: string;
  stock: string;
  coverImage: string;
  mixamPrintLink: string;
  mixamHardbackLink: string;
  amazonLink: string;
  appleBooksLink: string;
  googleBooksLink: string;
  digitalFileUrl: string;
  hasPhysical: boolean;
  hasDigital: boolean;
  isNewRelease: boolean;
  isFeatured: boolean;
  showInHero: boolean;
};

type FormErrors = Partial<Record<keyof BookFormValues, string>>;

function initialValues(book?: Book): BookFormValues {
  return {
    title: book?.title ?? "",
    author: book?.author ?? "Andrew D. Umoren",
    description: book?.description ?? "",
    longDescription: book?.longDescription ?? "",
    category: book?.category ?? BOOK_CATEGORIES[0],
    tags: (book?.tags ?? []).join(", "),
    isbn: book?.isbn ?? "",
    pages: book?.pages != null ? String(book.pages) : "",
    price: book?.price != null ? String(book.price) : "",
    publishedAt: book
      ? new Date(book.publishedAt).toISOString().slice(0, 16)
      : "",
    stock: book?.stock != null ? String(book.stock) : "100",
    coverImage: book?.coverImage ?? "",
    mixamPrintLink: book?.mixamPrintLink ?? "",
    mixamHardbackLink: book?.mixamHardbackLink ?? "",
    amazonLink: book?.amazonLink ?? "",
    appleBooksLink: book?.appleBooksLink ?? "",
    googleBooksLink: book?.googleBooksLink ?? "",
    digitalFileUrl: book?.digitalFileUrl ?? "",
    hasPhysical: book?.hasPhysical ?? true,
    hasDigital: book?.hasDigital ?? true,
    isNewRelease: book?.isNewRelease ?? false,
    isFeatured: book?.isFeatured ?? false,
    showInHero: book?.heroPosition != null,
  };
}

function isMoney(value: string): boolean {
  return /^\d+(\.\d{1,2})?$/.test(value.trim());
}

function validate(values: BookFormValues): FormErrors {
  const errors: FormErrors = {};

  if (values.title.trim().length < 2) errors.title = "Give the book a title.";
  if (values.description.trim().length < 20)
    errors.description =
      "Write at least a sentence — this is what appears in listings.";
  if (!values.category) errors.category = "Choose a category.";

  if (values.price.trim() && !isMoney(values.price))
    errors.price = "Use pounds and pence, e.g. 12.99.";

  if (!/^\d+$/.test(values.stock.trim()))
    errors.stock = "Stock must be a whole number.";

  if (values.pages.trim() && !/^\d+$/.test(values.pages.trim()))
    errors.pages = "Pages must be a whole number.";

  if (
    values.isbn.trim() &&
    values.isbn.trim().replace(/[\s-]/g, "").length < 10
  )
    errors.isbn = "An ISBN is 10 or 13 digits.";

  for (const { key, label } of linkFields) {
    const link = values[key].trim();
    if (link && !validBookLink(key, link))
      errors[key] = "Enter a valid HTTPS link for " + label + ".";
  }

  if (
    !values.hasPhysical &&
    !values.hasDigital &&
    !values.amazonLink.trim() &&
    !values.appleBooksLink.trim() &&
    !values.googleBooksLink.trim()
  )
    errors.hasPhysical = "A book needs at least one edition.";

  return errors;
}

/** The payload the existing `/api/books` routes expect. */
function toPayload(values: BookFormValues) {
  return {
    title: values.title.trim(),
    author: values.author.trim() || "Andrew D. Umoren",
    description: values.description.trim(),
    longDescription: values.longDescription.trim() || null,
    category: values.category,
    tags: values.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    isbn: values.isbn.trim() || null,
    pages: values.pages.trim() || null,
    price: values.price.trim() || "0",
    // Ebooks are free; the column is left as-is rather than charged.
    digitalPrice: null,
    publishedAt: values.publishedAt
      ? new Date(values.publishedAt + "Z").toISOString()
      : undefined,
    stock: values.stock.trim() || "0",
    coverImage: values.coverImage.trim(),
    mixamPrintLink: values.mixamPrintLink.trim() || null,
    mixamHardbackLink: values.mixamHardbackLink.trim() || null,
    amazonLink: values.amazonLink.trim() || null,
    appleBooksLink: values.appleBooksLink.trim() || null,
    googleBooksLink: values.googleBooksLink.trim() || null,
    digitalFileUrl: values.digitalFileUrl.trim() || null,
    hasPhysical: values.hasPhysical,
    hasDigital: values.hasDigital,
    isNewRelease: values.isNewRelease,
    isFeatured: values.isFeatured,
    showInHero: values.showInHero,
  };
}

async function readError(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (body && typeof body === "object" && "error" in body) {
      const message = (body as { error?: unknown }).error;
      if (typeof message === "string") return message;
    }
  } catch {
    // no JSON body — fall through to the status text
  }
  return response.statusText || "The book could not be saved.";
}

/**
 * One form for both creating and editing. Sectioned, single column, validated
 * in the browser before it ever hits the API.
 */
export function BookForm({
  book,
  heroSlots,
}: {
  book?: Book;
  heroSlots: HeroSlotSummary;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [values, setValues] = useState<BookFormValues>(() =>
    initialValues(book),
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const editing = Boolean(book);
  const [slot, setSlot] = useState(book?.heroPosition ?? null);

  const alreadyOnHero = book?.heroPosition != null;
  const heroFull = !alreadyOnHero && heroSlots.remaining === 0;
  const heroHint = alreadyOnHero
    ? `Currently in slot ${book?.heroPosition} of ${MAX_HERO_BOOKS}. Turning this off promotes the others.`
    : heroFull
      ? `All ${MAX_HERO_BOOKS} hero places are taken by ${heroSlots.titles
          .map((entry) => entry.title)
          .join(", ")}. Remove one to free a place.`
      : `${heroSlots.remaining} of ${MAX_HERO_BOOKS} places left on the hero.`;

  function set<K extends keyof BookFormValues>(
    key: K,
    value: BookFormValues[K],
  ) {
    setValues((previous) => ({ ...previous, [key]: value }));
    if (submitted) {
      setErrors((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);

    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast("Some fields need attention.", "error");
      const firstInvalid = document.querySelector<HTMLElement>(
        "[aria-invalid='true']",
      );
      firstInvalid?.focus();
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(
        editing ? `/api/books/${book?.id}` : "/api/books",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...toPayload(values),
            ...(book &&
            values.publishedAt ===
              new Date(book.publishedAt).toISOString().slice(0, 16)
              ? { publishedAt: undefined }
              : {}),
            ...(alreadyOnHero &&
            values.showInHero &&
            slot !== book?.heroPosition
              ? { moveTo: slot }
              : {}),
          }),
        },
      );

      if (!response.ok) throw new Error(await readError(response));

      toast(
        editing ? "Book updated." : "Book added to the catalogue.",
        "success",
      );
      router.push("/admin/books");
      router.refresh();
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "The book could not be saved.",
        "error",
      );
      setSaving(false);
    }
  }

  const invalid = (key: keyof BookFormValues) =>
    errors[key] ? true : undefined;

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-[46rem]">
      <p className="mb-6 text-[0.8125rem] text-fg-subtle">
        Fields marked with an <span className="text-brass-400">asterisk</span>{" "}
        are required. Everything else can be filled in later.
      </p>

      <div className="flex flex-col gap-8">
        <FormSection
          title="Details"
          description="What the book is, and how it is filed in the catalogue."
        >
          <Field>
            <Label htmlFor="book-title">
              Title <RequiredMark />
            </Label>
            <Input
              id="book-title"
              value={values.title}
              onChange={(event) => set("title", event.target.value)}
              aria-invalid={invalid("title")}
              aria-describedby={errors.title ? "book-title-error" : undefined}
              placeholder="The Double-Minded Man"
              required
            />
            <FieldError id="book-title-error">{errors.title}</FieldError>
          </Field>

          <Field>
            <Label htmlFor="book-author">Author</Label>
            <Input
              id="book-author"
              value={values.author}
              onChange={(event) => set("author", event.target.value)}
            />
          </Field>

          <Field>
            <Label htmlFor="book-description">
              Short description <RequiredMark />
            </Label>
            <Textarea
              id="book-description"
              value={values.description}
              onChange={(event) => set("description", event.target.value)}
              aria-invalid={invalid("description")}
              aria-describedby={
                errors.description ? "book-description-error" : undefined
              }
              placeholder="One or two sentences, shown on catalogue cards."
              required
            />
            <FieldHint>
              Appears on the catalogue grid and in search results.
            </FieldHint>
            <FieldError id="book-description-error">
              {errors.description}
            </FieldError>
          </Field>

          <Field>
            <Label htmlFor="book-long-description">Full description</Label>
            <Textarea
              id="book-long-description"
              value={values.longDescription}
              onChange={(event) => set("longDescription", event.target.value)}
              className="min-h-40"
              placeholder="The full blurb for the book's own page."
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field>
              <Label htmlFor="book-category">
                Category <RequiredMark />
              </Label>
              <Select
                id="book-category"
                value={values.category}
                onChange={(event) => set("category", event.target.value)}
                aria-invalid={invalid("category")}
              >
                {BOOK_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
              <FieldError>{errors.category}</FieldError>
            </Field>

            <Field>
              <Label htmlFor="book-tags">Tags</Label>
              <Input
                id="book-tags"
                value={values.tags}
                onChange={(event) => set("tags", event.target.value)}
                placeholder="Biblical Truth, Discipleship"
              />
              <FieldHint>Comma separated.</FieldHint>
            </Field>

            <Field>
              <Label htmlFor="book-isbn">ISBN</Label>
              <Input
                id="book-isbn"
                value={values.isbn}
                onChange={(event) => set("isbn", event.target.value)}
                aria-invalid={invalid("isbn")}
                inputMode="numeric"
                placeholder="978-1-3999-0000-0"
              />
              <FieldError>{errors.isbn}</FieldError>
            </Field>

            <Field>
              <Label htmlFor="book-pages">Pages</Label>
              <Input
                id="book-pages"
                value={values.pages}
                onChange={(event) => set("pages", event.target.value)}
                aria-invalid={invalid("pages")}
                inputMode="numeric"
                placeholder="182"
              />
              <FieldError>{errors.pages}</FieldError>
            </Field>
          </div>
        </FormSection>

        <FormSection
          title="Pricing & formats"
          description="Mixam manages print prices and stock."
        >
          <div className="grid gap-5 sm:grid-cols-3">
            <Field>
              <Label htmlFor="book-price">Reference price (£)</Label>
              <Input
                id="book-price"
                value={values.price}
                onChange={(event) => set("price", event.target.value)}
                aria-invalid={invalid("price")}
                aria-describedby={errors.price ? "book-price-error" : undefined}
                inputMode="decimal"
                placeholder="12.99"
              />
              <FieldError id="book-price-error">{errors.price}</FieldError>
            </Field>

            <Field>
              <Label>Ebook price</Label>
              <div className="flex h-11 items-center rounded-md border border-line bg-white/[0.02] px-3.5 text-[0.9375rem] text-fg">
                Free
              </div>
            </Field>

            <Field>
              <Label htmlFor="book-stock">
                Stock <RequiredMark />
              </Label>
              <Input
                id="book-stock"
                value={values.stock}
                onChange={(event) => set("stock", event.target.value)}
                aria-invalid={invalid("stock")}
                inputMode="numeric"
                placeholder="100"
              />
              <FieldHint>Flagged below 10.</FieldHint>
              <FieldError>{errors.stock}</FieldError>
            </Field>
          </div>

          <div className="flex flex-col gap-4 border-t border-line pt-5">
            <ToggleRow
              label="Print editions"
              checked={values.hasPhysical}
              onChange={(next) => set("hasPhysical", next)}
              error={errors.hasPhysical}
            />
            <ToggleRow
              label="Available as a download"
              checked={values.hasDigital}
              onChange={(next) => set("hasDigital", next)}
            />
          </div>

          <fieldset className="grid gap-5 sm:grid-cols-2">
            <legend className="mb-3 font-semibold">Purchase links</legend>
            {linkFields.map(({ key, label }) => (
              <Field key={key}>
                <Label htmlFor={"book-" + key}>{label}</Label>
                <Input
                  id={"book-" + key}
                  type="url"
                  value={values[key]}
                  onChange={(event) => {
                    const link = event.target.value;
                    set(key, link);
                    if (
                      (key === "mixamPrintLink" ||
                        key === "mixamHardbackLink") &&
                      link.trim()
                    )
                      set("hasPhysical", true);
                  }}
                  aria-invalid={invalid(key)}
                  aria-describedby={errors[key] ? key + "-error" : undefined}
                  placeholder="https://"
                />
                <FieldError id={key + "-error"}>{errors[key]}</FieldError>
              </Field>
            ))}
          </fieldset>

          {values.hasDigital && (
            <Field>
              <Label htmlFor="book-digital-file">Ebook file</Label>

              <div className="rounded-lg border border-dashed border-line-strong px-4 py-5">
                <UploadButton
                  endpoint="bookFileUploader"
                  onClientUploadComplete={(files) => {
                    const uploaded = files?.[0]?.ufsUrl ?? files?.[0]?.url;
                    if (!uploaded) return;
                    set("digitalFileUrl", uploaded);
                    toast(
                      "Ebook uploaded. Save the book to publish the link.",
                      "success",
                    );
                  }}
                  onUploadError={(error) => {
                    toast(
                      error.message || "The file could not be uploaded.",
                      "error",
                    );
                  }}
                />
                <p className="mt-2 text-center text-[0.6875rem] text-fg-subtle">
                  PDF or EPUB, up to 32MB
                </p>
              </div>

              <Input
                id="book-digital-file"
                value={values.digitalFileUrl}
                onChange={(event) => set("digitalFileUrl", event.target.value)}
                placeholder="https://…/the-double-minded-man.pdf"
              />
              <FieldHint>
                Until this is set, digital orders for this title stay unsent —
                no email goes out, and the order is listed as awaiting a
                download link.
              </FieldHint>
            </Field>
          )}
        </FormSection>

        <FormSection
          title="Cover"
          description="Upload a jacket, or leave it blank — the catalogue typesets one."
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="w-32 shrink-0">
              <BookCover
                title={values.title || "Untitled"}
                author={values.author}
                coverImage={values.coverImage}
                slug={book?.slug}
                sizes="128px"
                className="shadow-cover"
              />
              <p className="mt-2 text-center text-[0.6875rem] text-fg-subtle">
                Live preview
              </p>
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <div className="rounded-lg border border-dashed border-line-strong px-4 py-6">
                <UploadButton
                  endpoint="bookCoverUploader"
                  onClientUploadComplete={(files) => {
                    const uploaded = files?.[0]?.ufsUrl ?? files?.[0]?.url;
                    if (!uploaded) return;
                    set("coverImage", uploaded);
                    toast("Cover uploaded.", "success");
                  }}
                  onUploadError={(error) => {
                    toast(
                      error.message || "The cover could not be uploaded.",
                      "error",
                    );
                  }}
                />
              </div>

              <Field>
                <Label htmlFor="book-cover">Cover image URL</Label>
                <Input
                  id="book-cover"
                  value={values.coverImage}
                  onChange={(event) => set("coverImage", event.target.value)}
                  placeholder="https://…ufs.sh/f/…"
                />
              </Field>

              {values.coverImage && (
                <div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-fit"
                    onClick={() => set("coverImage", "")}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Remove cover
                  </Button>
                  <p className="mt-1.5 text-[0.6875rem] text-fg-subtle">
                    The old image is deleted from storage when you save. The
                    book falls back to its typographic jacket.
                  </p>
                </div>
              )}
            </div>
          </div>
        </FormSection>

        <FormSection
          title="Flags"
          description="Where the book shows up on the storefront."
        >
          <div className="flex flex-col gap-4">
            <div>
              <Label htmlFor="published-at">Publication date (UTC)</Label>
              <Input
                type="datetime-local"
                id="published-at"
                value={values.publishedAt}
                onChange={(event) => set("publishedAt", event.target.value)}
              />
              <p className="text-xs text-fg-muted">
                A future date keeps the book off the public shelves until
                publication.
              </p>
            </div>
            <ToggleRow
              label="New Release"
              hint="Appears in the new releases band."
              checked={values.isNewRelease}
              onChange={(next) => set("isNewRelease", next)}
            />
            <ToggleRow
              label="Featured"
              hint="Eligible for the homepage."
              checked={values.isFeatured}
              onChange={(next) => set("isFeatured", next)}
            />
            <ToggleRow
              label="Show on the home hero"
              hint={heroHint}
              checked={values.showInHero}
              disabled={!values.showInHero && heroSlots.remaining === 0}
              onChange={(next) => set("showInHero", next)}
            />
            {alreadyOnHero && values.showInHero && heroSlots.used > 1 && (
              <label>
                Homepage position
                <select
                  className="ml-3 rounded border border-line bg-ink-900 p-2"
                  value={slot ?? ""}
                  onChange={(event) => setSlot(Number(event.target.value))}
                >
                  {heroSlots.titles.map(({ heroPosition }) => (
                    <option key={heroPosition} value={heroPosition}>
                      {heroPosition === 1 ? "1 · Centre" : heroPosition}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </FormSection>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <Button type="submit" disabled={saving}>
          {saving && (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          )}
          {saving ? "Saving…" : editing ? "Save Changes" : "Add Book"}
        </Button>

        <Button
          type="button"
          variant="outline"
          disabled={saving}
          onClick={() => router.back()}
        >
          Cancel
        </Button>

        <p aria-live="polite" className="text-[0.8125rem] text-fg-subtle">
          {saving ? "Saving the book…" : ""}
        </p>
      </div>
    </form>
  );
}

/**
 * The required marker. Brass so it is visible, but with a real text alternative
 * — an asterisk alone is not a label.
 */
function RequiredMark() {
  return (
    <span className="text-brass-400">
      <span aria-hidden="true">*</span>
      <span className="sr-only">(required)</span>
    </span>
  );
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-line bg-ink-850 p-5 md:p-6">
      <h2 className="font-serif text-[1.0625rem] leading-snug font-medium text-[#f4f5f8]">
        {title}
      </h2>
      {description && (
        <p className="mt-1 text-[0.8125rem] text-fg-subtle">{description}</p>
      )}

      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </section>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
  error,
  disabled,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <ToggleField
        label={label}
        hint={hint}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
      <FieldError className="mt-1.5">{error}</FieldError>
    </div>
  );
}
