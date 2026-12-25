"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { Book } from "@prisma/client";
import { ArrowUpRight, ChevronDown, Sparkles, Star, X } from "lucide-react";
import { CategoryManager } from "./CategoryManager";
import { slotLabel } from "./CatalogueHero";
import { EditorUpload } from "./EditorUpload";
import { BookCover } from "@/components/books/BookCover";
import { ReleaseBackground } from "@/components/home/ReleaseBackground";
import { theme } from "@/components/home/theme";
import { useToast } from "@/components/ui/ToastProvider";
import { linkFields, validBookLink } from "@/lib/printlink";
import s from "./BookForm.module.css";

type LinkKey = (typeof linkFields)[number]["key"];
type RecordData = Pick<
  Book,
  | LinkKey
  | "id"
  | "title"
  | "subtitle"
  | "author"
  | "description"
  | "category"
  | "isbn"
  | "language"
  | "publishedAt"
  | "coverImage"
  | "releaseBackground"
  | "extraImages"
  | "isFeatured"
  | "isNewRelease"
  | "visibility"
  | "heroPosition"
  | "updatedAt"
> & { hasFile: boolean };
type Category = { id: string; name: string };
type Props = {
  book?: RecordData;
  lineup: { id: string; title: string }[];
  capacity: number;
  categories: Category[];
};

function initial(book?: RecordData) {
  return {
    title: book?.title ?? "",
    subtitle: book?.subtitle ?? "",
    author: book?.author ?? "",
    category: book?.category ?? "",
    description: book?.description ?? "",
    isbn: book?.isbn ?? "",
    language: book?.language ?? "",
    publishedAt: book?.publishedAt.toISOString().slice(0, 16) ?? "",
    coverImage: book?.coverImage ?? "",
    releaseBackground: book?.releaseBackground ?? null,
    extraImages: book?.extraImages ?? [],
    digitalFileUrl: undefined as string | null | undefined,
    isFeatured: book?.isFeatured ?? false,
    isNewRelease: book?.isNewRelease ?? false,
    heroPosition: book?.heroPosition ?? null,
    ...(Object.fromEntries(
      linkFields.map(({ key }) => [key, book?.[key] ?? ""]),
    ) as Record<LinkKey, string>),
  };
}
type Values = ReturnType<typeof initial>;
type Errors = Partial<Record<keyof Values, string>>;
const linkName = (label: string) => label.split(" (")[0];

function Preview({ values: v }: { values: Values }) {
  const [failed, setFailed] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  return (
    <section className={s.preview} aria-label="New Releases preview">
      <small>New Releases preview</small>
      <div key={v.coverImage} ref={stage} className={s.stage}>
        <ReleaseBackground src={v.releaseBackground} />
        {v.coverImage && failed !== v.coverImage ? (
          <Image
            src={v.coverImage}
            alt="Book cover"
            width={200}
            height={280}
            sizes="160px"
            className={s.jacket}
            onLoad={(e) => {
              if (stage.current) theme(stage.current, e.currentTarget);
            }}
            onError={() => setFailed(v.coverImage)}
          />
        ) : (
          <div className={s.fallback}>
            <BookCover title={v.title || "Book title"} author={v.author} />
          </div>
        )}
      </div>
      {(v.isFeatured || v.isNewRelease) && (
        <div className={s.row}>
          {v.isFeatured && (
            <span className={s.featured}>
              <Star size={14} />
              Featured
            </span>
          )}
          {v.isNewRelease && (
            <span className={s.release}>
              <Sparkles size={14} />
              New Release
            </span>
          )}
        </div>
      )}
      <h2>{v.title || "Book title"}</h2>
      {v.subtitle && <strong>{v.subtitle}</strong>}
      <small>{v.author}</small>
      <p>{v.description}</p>
      <div className={s.row}>
        {linkFields.map(
          ({ key, label }) =>
            validBookLink(key, v[key].trim()) && (
              <a
                key={key}
                className={s.button}
                href={v[key].trim()}
                target="_blank"
                rel="noopener noreferrer"
              >
                {linkName(label)}
                <ArrowUpRight size={15} />
              </a>
            ),
        )}
      </div>
    </section>
  );
}

const discard = "Discard unsaved changes to this book?";
function useDiscardWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    function unload(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    function navigate(e: MouseEvent) {
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (
        !link ||
        link.target === "_blank" ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey ||
        e.button !== 0
      )
        return;
      if (!window.confirm(discard)) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", navigate, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", navigate, true);
    };
  }, [dirty]);
}

export function BookForm(props: Props) {
  // Keep the concurrency token paired with the exact values the editor opened.
  const [{ book, lineup, capacity }] = useState(props);
  const [baseline] = useState(() => initial(book));
  const [staged, setValues] = useState(baseline);
  const [categoryEdited, setCategoryEdited] = useState(false);
  const [categories, setCategories] = useState(props.categories);
  // Category management can update the open book. Accept a refreshed version
  // only if the old category disappeared and every other editor field agrees.
  const fresh = props.book;
  const categoryUpdate =
    book &&
    fresh &&
    book.category !== fresh.category &&
    !categories.some((c) => c.name === book.category) &&
    JSON.stringify({
      ...fresh,
      category: book.category,
      updatedAt: book.updatedAt,
    }) === JSON.stringify(book)
      ? fresh
      : undefined;
  const v =
    categoryUpdate && !categoryEdited
      ? { ...staged, category: categoryUpdate.category }
      : staged;
  const [categoryError, setCategoryError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const router = useRouter();
  const { toast } = useToast();
  const dirty =
    !saved && (uploading || JSON.stringify(v) !== JSON.stringify(baseline));
  useDiscardWarning(dirty);

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    if (key === "category") setCategoryEdited(true);
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  async function refreshCategories() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/categories", {
        cache: "no-store",
      });
      if (!response.ok) throw new Error();
      const next: Category[] = (await response.json()).categories;
      if (!Array.isArray(next)) throw new Error();
      setValues((prev) => {
        const selected = categories.find((c) => c.name === prev.category);
        return selected
          ? {
              ...prev,
              category: next.find((c) => c.id === selected.id)?.name ?? "",
            }
          : prev;
      });
      setCategories(next);
      setCategoryError(false);
    } catch {
      setCategoryError(true);
    } finally {
      setLoading(false);
    }
  }

  function exit() {
    const back = new URLSearchParams(window.location.search).get("returnTo");
    router.replace(
      back && /^\/admin\/books(?:\?|$)/.test(back) ? back : "/admin/books",
    );
    router.refresh();
  }

  function showErrors(next: Errors) {
    setErrors(next);
    const key = Object.keys(next)[0];
    if (!key) return false;
    const target = root.current?.querySelector<HTMLElement>(`[name="${key}"]`);
    const section = target?.closest("details");
    if (section) section.open = true;
    requestAnimationFrame(() => {
      target?.focus();
      target?.scrollIntoView({ block: "center" });
    });
    return true;
  }

  async function save(visibility: "published" | "draft") {
    if (pending.current || uploading || loading || categoryError) return;
    setError("");
    const publish = visibility === "published";
    const invalid: Errors = {};
    if (!v.title.trim()) invalid.title = "Enter a book title.";
    if (publish && !v.author.trim())
      invalid.author = "Enter the author’s name.";
    if (publish && !v.description.trim())
      invalid.description = "Enter a description before publishing.";
    if (
      v.isbn.trim() &&
      !/^(?:\d{9}[\dX]|\d{13})$/i.test(v.isbn.replace(/[\s-]/g, ""))
    )
      invalid.isbn = "Enter an ISBN of 10 or 13 characters.";
    if (
      (book && !v.publishedAt) ||
      (v.publishedAt && !Number.isFinite(Date.parse(v.publishedAt + "Z")))
    )
      invalid.publishedAt = "Choose a valid publication date.";
    for (const { key, label } of linkFields) {
      if (v[key].trim() && !validBookLink(key, v[key].trim()))
        invalid[key] = "Enter a valid HTTPS link for " + label + ".";
    }
    const heroPosition = publish ? v.heroPosition : null;
    if (
      heroPosition &&
      v.publishedAt &&
      Date.parse(v.publishedAt + "Z") > Date.now()
    )
      invalid.heroPosition = "Scheduled books can join the Hero once released.";
    if (showErrors(invalid)) return;

    const heroChanged = heroPosition !== baseline.heroPosition;
    const displaced =
      heroPosition && heroChanged ? lineup[heroPosition - 1] : null;
    const warnings = [];
    if (!publish && book?.visibility === "published")
      warnings.push("Saving as a draft removes this book from the storefront.");
    if (!heroPosition && baseline.heroPosition)
      warnings.push(
        "This removes the book from the Homepage Hero and moves remaining titles up.",
      );
    else if (!publish && v.heroPosition)
      warnings.push("Drafts cannot keep a Hero position.");
    if (displaced)
      warnings.push(
        baseline.heroPosition
          ? `Swap Hero positions with “${displaced.title}”?`
          : `Replace “${displaced.title}” in Hero ${heroPosition}?`,
      );
    if (book?.hasFile && v.digitalFileUrl === null)
      warnings.push("The current e-book will be detached.");
    if (warnings.length && !window.confirm(warnings.join("\n") + "\nContinue?"))
      return;

    const data: Record<string, unknown> = {
      visibility,
      updatedAt: categoryUpdate?.updatedAt ?? book?.updatedAt,
    };
    for (const key of Object.keys(v) as (keyof Values)[]) {
      const required = [
        "title",
        "author",
        "description",
        "category",
        "isFeatured",
        "isNewRelease",
      ].includes(key);
      if (
        key === "heroPosition" ||
        (!required && book && v[key] === baseline[key])
      )
        continue;
      const value = v[key];
      if (key === "publishedAt") {
        if (value) data[key] = new Date(value + "Z").toISOString();
      } else if (typeof value === "string") {
        data[key] =
          value.trim() ||
          ([
            "title",
            "author",
            "description",
            "category",
            "coverImage",
          ].includes(key)
            ? ""
            : null);
      } else data[key] = value;
    }
    if (heroChanged)
      Object.assign(data, { heroPosition, lineup: lineup.map((b) => b.id) });
    pending.current = true;
    setSaving(true);
    try {
      const response = await fetch(
        book ? "/api/books/" + encodeURIComponent(book.id) : "/api/books",
        {
          method: book ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
      );
      if ([401, 403].includes(response.status) || response.redirected)
        throw new Error(
          "Check your admin session in another tab, then retry here.",
        );
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.id) {
        const fieldName = result?.field ?? result?.error?.split(" ")[0];
        if (fieldName && Object.hasOwn(v, fieldName))
          showErrors({ [fieldName]: result.error });
        throw new Error(
          result?.error || "Save failed. Check your connection and try again.",
        );
      }
      setSaved(true);
      toast(
        !publish ? "Draft saved." : book ? "Book updated." : "Book published.",
        "success",
      );
      exit();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save. Try again.",
      );
      pending.current = false;
      setSaving(false);
    }
  }

  const upload = { busy: setUploading, disabled: saving || uploading };
  const blocked = saving || uploading || loading || categoryError;
  function cancel() {
    if (!dirty || window.confirm(discard)) exit();
  }
  function message(key: keyof Values) {
    return (
      errors[key] && (
        <span className={s.error} role="alert">
          {errors[key]}
        </span>
      )
    );
  }
  function field(
    key:
      | LinkKey
      | "title"
      | "subtitle"
      | "author"
      | "isbn"
      | "publishedAt"
      | "language",
    label: string,
    type = "text",
  ) {
    return (
      <label key={key} className={s.field}>
        {label}
        <input
          name={key}
          type={type}
          value={v[key]}
          placeholder={type === "url" ? "https://…" : undefined}
          aria-invalid={!!errors[key]}
          onChange={(e) => set(key, e.target.value)}
        />
        {message(key)}
      </label>
    );
  }
  function heading(title: string) {
    return (
      <summary>
        {title}
        <ChevronDown aria-hidden size={18} />
      </summary>
    );
  }

  return (
    <div className={s.editor} ref={root}>
      <div className={s.header}>
        <h1>{book ? "Edit book" : "Add Book"}</h1>
        <button
          type="button"
          className={s.close}
          disabled={saving}
          aria-label="Close editor"
          onClick={cancel}
        >
          <X size={20} />
        </button>
      </div>
      <div className={s.columns}>
        <fieldset className={s.sections} disabled={saving}>
          <details open>
            {heading("Book details")}
            <div className={s.stack}>
              {field("title", "Book title *")}
              {field("subtitle", "Subtitle")}
              <div className={s.pair}>
                {field("author", "Author *")}
                <div>
                  <label className={s.field}>
                    Category
                    <select
                      name="category"
                      value={v.category}
                      disabled={loading}
                      onChange={(e) => set("category", e.target.value)}
                    >
                      <option value="">Uncategorised</option>
                      {v.category &&
                        !categories.some((c) => c.name === v.category) && (
                          <option>{v.category}</option>
                        )}
                      {categories.map((c) => (
                        <option key={c.id}>{c.name}</option>
                      ))}
                    </select>
                    {message("category")}
                  </label>
                  <CategoryManager onChange={refreshCategories} />
                  {categoryError && (
                    <p role="alert">
                      Categories unavailable.{" "}
                      <button type="button" onClick={refreshCategories}>
                        Retry
                      </button>
                    </p>
                  )}
                </div>
              </div>
              <label className={s.field}>
                Description
                <textarea
                  name="description"
                  rows={4}
                  aria-invalid={!!errors.description}
                  value={v.description}
                  onChange={(e) => set("description", e.target.value)}
                />
                {message("description")}
              </label>
              <div className={s.pair}>
                {field("isbn", "ISBN")}
                {field(
                  "publishedAt",
                  "Publication date (UTC)",
                  "datetime-local",
                )}
              </div>
              {field("language", "Language")}
            </div>
          </details>
          <details>
            {heading("Images & background")}
            <div className={s.stack}>
              <EditorUpload
                {...upload}
                label="Cover"
                image={v.coverImage}
                change={(url) => set("coverImage", url ?? "")}
              />
              <EditorUpload
                {...upload}
                label="New Releases background (optional)"
                image={v.releaseBackground ?? ""}
                change={(url) => set("releaseBackground", url)}
              />
              <small>
                Choose a landscape image to place behind the book. Leave it
                empty to use colours from the cover.
              </small>
              {v.extraImages.map((image, i) => (
                <EditorUpload
                  {...upload}
                  key={image + i}
                  label={"Additional image " + (i + 1)}
                  image={image}
                  change={(url) =>
                    set(
                      "extraImages",
                      url
                        ? v.extraImages.map((item, j) => (i === j ? url : item))
                        : v.extraImages.filter((_, j) => i !== j),
                    )
                  }
                />
              ))}
              {v.extraImages.length < 20 ? (
                <EditorUpload
                  {...upload}
                  label="Additional image"
                  change={(url) => {
                    if (url) set("extraImages", [...v.extraImages, url]);
                  }}
                />
              ) : (
                <small>
                  All 20 additional images are in use. Replace or remove one to
                  add another.
                </small>
              )}
            </div>
          </details>
          <details>
            {heading("E-book")}
            <div className={s.stack}>
              <EditorUpload
                {...upload}
                label="EPUB file"
                file={
                  v.digitalFileUrl === undefined
                    ? !!book?.hasFile
                    : !!v.digitalFileUrl
                }
                change={(url) => set("digitalFileUrl", url)}
              />
              <small>File changes take effect when you save the book.</small>
            </div>
          </details>
          <details>
            {heading("Purchase links")}
            <div className={s.stack}>
              <small>
                Use Mixam PrintLinks for paperback and hardback. Clear a link to
                remove it.
              </small>
              {linkFields.map(({ key, label }) =>
                field(key, linkName(label) + " Link", "url"),
              )}
            </div>
          </details>
          <details>
            {heading("Visibility")}
            <div className={s.stack}>
              <label className={s.check}>
                <input
                  type="checkbox"
                  checked={v.isFeatured}
                  onChange={(e) => set("isFeatured", e.target.checked)}
                />
                Featured
              </label>
              <label className={s.check}>
                <input
                  type="checkbox"
                  checked={v.isNewRelease}
                  onChange={(e) => set("isNewRelease", e.target.checked)}
                />
                New Release
              </label>
              <label className={s.field}>
                Homepage Hero
                <select
                  name="heroPosition"
                  value={v.heroPosition ?? ""}
                  onChange={(e) =>
                    set("heroPosition", Number(e.target.value) || null)
                  }
                >
                  <option value="">Off</option>
                  {Array.from({ length: capacity }, (_, i) => (
                    <option
                      key={i}
                      value={i + 1}
                      disabled={
                        i >= lineup.length + (baseline.heroPosition ? 0 : 1)
                      }
                    >
                      {slotLabel(i + 1)} — {lineup[i]?.title || "Empty"}
                    </option>
                  ))}
                </select>
                {message("heroPosition")}
              </label>
              <small>
                Only published books appear on the storefront. Saving a draft
                removes its Hero placement.
              </small>
            </div>
          </details>
          {!book &&
            !v.digitalFileUrl &&
            !linkFields.some(({ key }) => v[key]) && (
              <small>
                Save a draft while you prepare a purchase link or EPUB. No
                buying or download options have been added yet.
              </small>
            )}
        </fieldset>
        <Preview values={v} />
      </div>
      <div className={s.footer}>
        {error && (
          <p role="alert" className={s.error}>
            {error}
          </p>
        )}
        <div className={s.row}>
          <button
            type="button"
            className={s.button}
            disabled={saving}
            onClick={cancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className={s.button}
            disabled={blocked}
            onClick={() => save("draft")}
          >
            Save draft
          </button>
          <button
            type="button"
            className={s.primary}
            disabled={blocked}
            onClick={() => save("published")}
          >
            {saving
              ? "Saving…"
              : book?.visibility === "published"
                ? "Save changes"
                : "Publish"}
          </button>
        </div>
      </div>
    </div>
  );
}
