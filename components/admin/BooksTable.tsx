"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Dialog, DropdownMenu as Menu } from "radix-ui";
import {
  Archive, ArchiveRestore, ChevronLeft, ChevronRight, Copy, Crown, Ellipsis,
  Eye, LayoutGrid, List, Pencil, Plus, RefreshCw, Search, SlidersHorizontal,
  Sparkles, Star, Trash2, X,
} from "lucide-react";
import { CategoryManager } from "./CategoryManager";
import { BookPerformance } from "./BookPerformance";
import { CatalogueHero, HeroChoices, Jacket, slotLabel, type HeroProps, type HeroView, type JacketBook } from "./CatalogueHero";
import s from "./BooksTable.module.css";

type Book = JacketBook & {
  category: string;
  isFeatured: boolean;
  isNewRelease: boolean;
  visibility: string;
  date: string;
};
type Category = { id: string; name: string };
type Filters = { status: string; promotion: string; category: string; sort: string; q: string };
type Props = HeroProps & {
  books: Book[];
  categories: Category[];
  total: number;
  count: number;
  page: number;
  pages: number;
  filters: Filters;
  initialTable: boolean;
};
type Request = {
  book: JacketBook;
  action: "update" | "duplicate" | "archive" | "restore" | "delete" | "hero" | "undo";
  changes?: Partial<Pick<Book, "category" | "isFeatured" | "isNewRelease">>;
  position?: number | null;
  lineup?: string[];
  undo?: string;
};
type Panel = HeroView | { kind: "filters" } |
  { kind: "confirm"; title: string; message: string; confirm: string; request: Request };

const messages = {
  update: "Changes saved", duplicate: "Draft created", archive: "Book archived",
  restore: "Book restored as a draft", delete: "Book deleted", hero: "Hero lineup updated", undo: "Change undone",
};
const contextKey = "admin-books-return";

function remember(id: string) {
  try {
    sessionStorage.setItem(contextKey, JSON.stringify({ id, search: location.search, y: window.scrollY }));
  } catch { /* Navigation still works without storage. */ }
}

function BookMenu({ book, act, returnTo }: { returnTo: string; book: Book; act: (request: Request) => void }) {
  const archived = book.visibility === "archived";
  return <Menu.Root>
    <Menu.Trigger className={s.more} aria-label={`Book actions for ${book.title}`} id={`menu-${book.id}`}>
      <Ellipsis size={20} />
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Content align="end" sideOffset={5} collisionPadding={8} className={s.menu}>
        <Menu.Item asChild><Link href={`/admin/books/${book.id}/edit${returnTo}`} onClick={() => remember(book.id)}><Pencil /> Edit</Link></Menu.Item>
        <Menu.Item asChild><Link href={`/admin/books/${book.id}/preview`} onClick={() => remember(book.id)}><Eye /> Preview</Link></Menu.Item>
        <Menu.Item onSelect={() => act({ book, action: "duplicate" })}><Copy /> Duplicate</Menu.Item>
        <Menu.Item onSelect={() => act({ book, action: archived ? "restore" : "archive" })}>
          {archived ? <ArchiveRestore /> : <Archive />} {archived ? "Restore" : "Archive"}
        </Menu.Item>
        <Menu.Item className={s.danger} onSelect={() => act({ book, action: "delete" })}><Trash2 /> Delete</Menu.Item>
      </Menu.Content>
    </Menu.Portal>
  </Menu.Root>;
}

export function BooksTable(props: Props) {
  const { books, categories, filters, lineup, count, total, page, pages } = props;
  const router = useRouter();
  const params = useSearchParams();
  const [pending, transition] = useTransition();
  const [table, setTable] = useState(props.initialTable);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [performance, setPerformance] = useState("");
  const [saving, setSaving] = useState<Request | null>(null);
  const lock = useRef(false);
  const [notice, setNotice] = useState<{ text: string; undo?: Request; edit?: string; error?: boolean } | null>(null);
  const [query, setQuery] = useState(filters.q);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const trigger = useRef<HTMLElement | null>(null);
  const catalogue = useRef<HTMLElement>(null);
  const active = [filters.status, filters.promotion, filters.category].filter(Boolean).length;
  const busy = !!saving || pending;

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    let frame: number | undefined;
    try {
      const data = sessionStorage.getItem(contextKey);
      if (!data) return;
      const { id, search, y } = JSON.parse(data);
      if (search && !location.search && /^\?/.test(search)) {
        router.replace("/admin/books" + search, { scroll: false });
        return;
      }
      sessionStorage.removeItem(contextKey);
      if (location.search === search) frame = requestAnimationFrame(() => {
        setQuery(new URLSearchParams(search).get("q") ?? "");
        document.getElementById(id ? "menu-" + id : "add-book")?.focus({ preventScroll: true });
        window.scrollTo(0, y);
      });
    } catch { /* Session storage is optional. */ }
    return () => cancelAnimationFrame(frame ?? 0);
  }, [router, params]);

  function navigate(patch: Partial<Filters> & { page?: string }) {
    clearTimeout(timer.current);
    const next = new URLSearchParams(params);
    next.delete("page");
    for (const [key, value] of Object.entries({ q: query, ...patch })) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    transition(() => router.replace("/admin/books?" + next.toString(), { scroll: false }));
  }

  function clear() {
    setPanel(null);
    setQuery("");
    navigate({ status: "", promotion: "", category: "", q: "" });
  }

  function refresh() {
    transition(() => router.refresh());
  }

  function show(view: Panel) {
    if (!panel) trigger.current = document.activeElement as HTMLElement;
    setPanel(view);
  }

  async function save(request: Request) {
    if (lock.current || pending) return;
    lock.current = true;
    setSaving(request);
    setNotice(null);
    const { book, ...payload } = request;
    try {
      const res = await fetch("/api/admin/catalogue", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, id: book.id, updatedAt: book.updatedAt.toISOString() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.error) {
        setNotice({ error: true, text: data?.error || (res.redirected || res.status === 401
          ? "Your session expired. Refresh to sign in again." : "Couldn’t save. Refresh and try again.") });
        refresh();
      } else {
        setNotice({
          text: messages[request.action],
          edit: request.action === "duplicate" ? data.id : undefined,
          undo: data.undo ? { book, action: "undo", undo: data.undo } : undefined,
        });
        refresh();
      }
    } catch {
      setNotice({ error: true, text: "Connection lost. Refresh to check the latest changes before retrying." });
    } finally {
      setPanel(null);
      setSaving(null);
      lock.current = false;
    }
  }

  function act(request: Request) {
    const { action, book } = request;
    if (action !== "delete" && action !== "archive") return void save(request);
    trigger.current = document.getElementById("menu-" + book.id);
    const placed = lineup.some(b => b.id === book.id);
    const confirm = action === "archive" ? "Archive" : "Delete";
    setPanel({ kind: "confirm", title: confirm + " book?", confirm, request: { ...request, lineup: lineup.map(b => b.id) },
      message: `${confirm} “${book.title}”? ${action === "archive" ? "It will no longer appear on the storefront." : "It will be removed from the catalogue."}${placed ? " This also removes it from Homepage Hero and moves the remaining books up." : ""}` });
  }

  function place(book: JacketBook, position: number | null) {
    const ids = lineup.map(b => b.id);
    const request: Request = { book, action: "hero", position, lineup: ids };
    const displaced = position ? lineup[position - 1] : null;
    if (!position || (displaced && !ids.includes(book.id))) {
      show({ kind: "confirm", title: position ? "Replace Hero book?" : "Remove from Hero?",
        confirm: position ? "Replace" : "Remove", request,
        message: position ? `Replace “${displaced?.title}” with “${book.title}” in ${slotLabel(position)}?`
          : `Remove “${book.title}” from Homepage Hero? The remaining titles will move up.` });
    } else void save(request);
  }

  function renderBook(record: Book) {
    const book = saving?.book.id === record.id ? { ...record, ...saving.changes } : record;
    const slot = lineup.findIndex(b => b.id === book.id) + 1;
    const status = book.visibility !== "published" && <span className={s.status}>{book.visibility}</span>;
    const menu = <BookMenu book={book} act={act} returnTo={returnTo} />;
    const inspect = () => {
      remember(book.id);
      setPerformance(book.id);
    };
    const cover = <button className={s.cover} aria-label={`View performance for ${book.title}`} onClick={inspect}>
      <Jacket book={book} />
    </button>;
    const title = <div className={s.titleBlock}>
      <button className={s.title} onClick={inspect}>{book.title}</button>
      <small>{book.author}</small>
    </div>;
    const category = <select className={s.category} aria-label={`Category for ${book.title}`} value={book.category}
      disabled={busy} onChange={e => save({ book, action: "update", changes: { category: e.target.value } })}>
      <option value="">Uncategorised</option>
      {book.category && !categories.some(c => c.name === book.category) && <option>{book.category}</option>}
      {categories.map(c => <option key={c.id}>{c.name}</option>)}
    </select>;
    const flags = <div className={s.flags} role="group" aria-label={`Promotions for ${book.title}`}>
      <button disabled={busy} aria-pressed={book.isFeatured}
        onClick={() => save({ book, action: "update", changes: { isFeatured: !book.isFeatured } })}>
        <Star /> Featured
      </button>
      <button disabled={busy} aria-pressed={book.isNewRelease}
        onClick={() => save({ book, action: "update", changes: { isNewRelease: !book.isNewRelease } })}>
        <Sparkles /> New Release
      </button>
      {!status && <button data-slot={slot} aria-pressed={!!slot} disabled={busy} aria-haspopup="dialog"
        onClick={() => show({ kind: "assign", book })}><Crown /> Hero{slot ? " " + slot : ""}</button>}
    </div>;
    if (table) return <tr key={book.id}>
      <td><div className={s.row}>{cover}{title}</div></td><td>{category}{status}</td>
      <td>{flags}</td><td><time dateTime={book.date}>{book.date}</time></td><td>{menu}</td>
    </tr>;
    return <article key={book.id} className={s.card}>
      <div className={s.stage}>
        {book.coverImage && <div aria-hidden className={s.tint}><Jacket book={book} /></div>}
        {cover}{status}{menu}
      </div>
      <div className={s.info}>{title}{category}{flags}</div>
    </article>;
  }

  function go(next: number) {
    navigate({ page: String(next) });
    catalogue.current?.scrollIntoView({ block: "start" });
  }

  const heading = panel?.kind === "filters" ? "Filter books" : panel?.kind === "pick" ? slotLabel(panel.position)
    : panel?.kind === "assign" ? "Hero placement" : panel?.kind === "confirm" ? panel.title : "Homepage Hero";
  const returnTo = "?returnTo=" + encodeURIComponent("/admin/books" + (params.size ? "?" + params : ""));

  return <div className={s.workspace}>
    <div className={s.between}>
      <div className={s.intro}><h1>Books</h1><p>Manage your catalogue and storefront visibility.</p></div>
      <div className={s.row}>
        <button className={s.btn} disabled={busy} onClick={() => { setNotice(null); refresh(); }} aria-label="Refresh">
          <RefreshCw size={17} className={pending ? s.spin : ""} />
        </button>
        <Link id="add-book" className={s.gold} href={"/admin/books/new" + returnTo} onClick={() => remember("")}>
          <Plus size={18} /> Add Book
        </Link>
      </div>
    </div>
    <CatalogueHero {...props} open={show} />
    <section ref={catalogue} aria-label="Catalogue" aria-busy={busy}>
      <div className={s.between}>
        <h2>Catalogue <span>{total}</span></h2>
        <CategoryManager />
      </div>
      <div className={s.tools}>
        <label className={s.search}>
          <Search size={18} />
          <input type="search" className={s.field} aria-label="Search books" maxLength={200}
            placeholder="Search title, author, category or ISBN" value={query}
            onChange={e => {
              const q = e.target.value;
              setQuery(q);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => navigate({ q }), 300);
            }} />
        </label>
        <button className={s.btn} onClick={() => show({ kind: "filters" })}>
          <SlidersHorizontal size={17} /> Filters{active ? ` (${active})` : ""}
        </button>
        <select className={s.field} aria-label="Sort" value={filters.sort} onChange={e => navigate({ sort: e.target.value })}>
          <option value="">Recently updated</option><option value="created">Recently created</option>
          <option value="az">Title A–Z</option><option value="za">Title Z–A</option>
        </select>
        <div className={s.tabs}>
          {[LayoutGrid, List].map((Icon, i) => <button key={i} aria-label={i ? "Table" : "Grid"}
            aria-pressed={table === Boolean(i)} onClick={() => {
              setTable(Boolean(i));
              document.cookie = `catalogue-view=${i ? "table" : "grid"}; Path=/admin/books; Max-Age=31536000; SameSite=Lax`;
            }}><Icon size={18} /></button>)}
        </div>
      </div>
      {!!(active || filters.q) && <div className={s.between}>
        <span role="status">{count} {count === 1 ? "result" : "results"}</span>
        <button className={s.icon} onClick={clear}><X size={14} /> Clear filters</button>
      </div>}
      {!books.length ? <div className={s.empty}>
        <h2>{total ? "No matching books" : "Your catalogue is empty"}</h2>
        <p>{total ? "Try another search or clear the filters." : "Use Add Book to create your first title."}</p>
      </div> : table ? <div className={s.scroll} tabIndex={0} role="region" aria-label="Books table">
        <table><thead><tr><th>Book</th><th>Category</th><th>Promotions</th><th>Updated</th><th aria-label="Actions" /></tr></thead>
          <tbody>{books.map(renderBook)}</tbody></table>
      </div> : <div className={s.grid}>{books.map(renderBook)}</div>}
      {pages > 1 && <div className={s.between}>
        <button className={s.btn} disabled={page <= 1 || busy} onClick={() => go(page - 1)}><ChevronLeft size={16} /> Previous</button>
        Page {page} of {pages}
        <button className={s.btn} disabled={page >= pages || busy} onClick={() => go(page + 1)}>Next <ChevronRight size={16} /></button>
      </div>}
    </section>
    {performance && <BookPerformance bookId={performance} onClose={() => {
      setPerformance("");
      try { sessionStorage.removeItem(contextKey); } catch {}
    }} />}
    <Dialog.Root open={!!panel} onOpenChange={open => { if (!open && !saving) setPanel(null); }}>
      <Dialog.Portal>
        <Dialog.Overlay className={s.overlay} />
        <Dialog.Content className={s.dialog} aria-describedby={undefined}
          onCloseAutoFocus={e => { e.preventDefault(); trigger.current?.focus(); }}>
          <div className={s.between}>
            <Dialog.Title>{heading}</Dialog.Title>
            <Dialog.Close className={s.icon} aria-label="Close"><X size={19} /></Dialog.Close>
          </div>
          {panel?.kind === "filters" ? <form className={s.stack} onSubmit={e => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            navigate({ status: String(data.get("status")), promotion: String(data.get("promotion")), category: String(data.get("category")) });
            setPanel(null);
          }}>
            <label>Status<select className={s.field} name="status" defaultValue={filters.status}>
              <option value="">All</option><option value="published">Published</option><option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option><option value="archived">Archived</option>
            </select></label>
            <label>Promotion<select className={s.field} name="promotion" defaultValue={filters.promotion}>
              <option value="">All</option><option value="featured">Featured</option><option value="new">New Release</option><option value="hero">Hero</option>
            </select></label>
            <label>Category<select className={s.field} name="category" defaultValue={filters.category}>
              <option value="">All</option><option value="none">Uncategorised</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></label>
            <div className={s.between}><button className={s.btn} type="button" onClick={clear}>Clear filters</button>
              <button className={s.gold}>Apply filters</button></div>
          </form> : panel?.kind === "confirm" ? <div className={s.stack}>
            <p>{panel.message}</p>
            <div className={s.between}>
              <Dialog.Close className={s.btn}>Cancel</Dialog.Close>
              <button className={s.gold} disabled={busy} onClick={() => save(panel.request)}>{saving ? "Saving…" : panel.confirm}</button>
            </div>
          </div> : panel && <HeroChoices {...props} view={panel} open={show} place={place} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
    {(notice || busy) && !panel && createPortal(<div className={s.notice} role={notice?.error ? "alert" : "status"}>
      {busy ? saving ? "Saving…" : "Updating catalogue…" : notice && <>
        {notice.text}
        {notice.error && <button onClick={() => { setNotice(null); refresh(); }}>Refresh</button>}
        {notice.edit && <Link href={`/admin/books/${notice.edit}/edit${returnTo}`}>Edit draft</Link>}
        {notice.undo && <button onClick={() => notice.undo && save(notice.undo)}>Undo</button>}
        <button aria-label="Dismiss" onClick={() => setNotice(null)}><X size={16} /></button>
      </>}
    </div>, document.body)}
  </div>;
}
