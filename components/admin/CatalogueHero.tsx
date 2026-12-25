"use client";

import { useEffect, useState } from "react";
import { ArrowLeftRight, Crown, Plus, X } from "lucide-react";
import { BookCover } from "@/components/books/BookCover";
import s from "./BooksTable.module.css";

export type JacketBook = {
  id: string;
  title: string;
  author: string;
  coverImage: string;
  updatedAt: Date;
};

type Results = { books: JacketBook[]; more: boolean };
export type HeroProps = {
  lineup: JacketBook[];
  capacity: number;
  findHeroBooks: (query: string, page: number) => Promise<Results>;
};

export type HeroView =
  | { kind: "lineup" }
  | { kind: "pick"; position: number }
  | { kind: "assign"; book: JacketBook };

export function Jacket({ book }: { book: JacketBook }) {
  const [failed, setFailed] = useState("");
  return <div className={s.jacket} onErrorCapture={() => setFailed(book.coverImage)}>
    <BookCover title={book.title} author={book.author} compact
      coverImage={failed === book.coverImage ? null : book.coverImage} sizes="120px" />
  </div>;
}

export function slotLabel(position: number) {
  return `Hero ${position} · ${["Centre", "Left", "Right"][position - 1]}`;
}

type HeroControls = Pick<HeroProps, "lineup" | "capacity"> & { open: (view: HeroView) => void };

export function CatalogueHero({ lineup, capacity, open }: HeroControls) {
  return <section className={s.banner} aria-label="Homepage Hero">
    <svg aria-hidden="true" viewBox="0 0 1100 210" preserveAspectRatio="none" fill="none" stroke="#f8d198" strokeOpacity=".23" strokeWidth=".8">
      {Array.from({ length: 29 }, (_, i) => <path key={i}
        d={`M180 ${270 - i * 2} Q520 ${220 - i * 8} 790 ${105 + i * 4} T1210 ${-110 + i * 9}`} />)}
    </svg>
    <div>
      <div className={s.eyebrow}><Crown size={18} /> Storefront</div>
      <h2>Homepage Hero</h2>
      <p>Choose the {capacity === 3 ? "three" : capacity} books that welcome your readers.</p>
      <button className={s.gold} onClick={() => open({ kind: "lineup" })}>
        <ArrowLeftRight size={17} /> Change lineup
      </button>
    </div>
    <div className={s.fan}>
      {Array.from({ length: capacity }, (_, i) => i + 1).map(position => {
        const book = lineup[position - 1];
        const label = `Change ${slotLabel(position)} · ${book?.title || "Empty"}`;
        return <button key={position} data-slot={position} title={label} aria-label={label}
          onClick={() => open({ kind: "pick", position: Math.min(position, lineup.length + 1) })}>
          {book ? <Jacket book={book} /> : <span><Plus /></span>}
        </button>;
      })}
    </div>
  </section>;
}

type Place = (book: JacketBook, position: number | null) => void;

export function HeroChoices({ lineup, capacity, open, view, place, findHeroBooks }: HeroControls &
  HeroProps & { view: HeroView; place: Place }) {
  if (view.kind === "pick") return <HeroSearch {...{ lineup, findHeroBooks, place }} position={view.position} />;
  const selected = view.kind === "assign" ? view.book : null;
  const current = lineup.findIndex(b => b.id === selected?.id) + 1;
  return <div className={s.stack}>
    {selected && <p>Choose a position for <strong>{selected.title}</strong>.</p>}
    {Array.from({ length: capacity }, (_, i) => {
      const position = i + 1;
      const book = lineup[i];
      const disabled = position === current || i > lineup.length || (current > 0 && !book);
      return <div key={i} className={s.choice}>
        {book && <Jacket book={book} />}
        <div><strong>{slotLabel(position)}</strong><p>{book?.title || "Empty"}</p></div>
        <button disabled={disabled} className={s.btn}
          onClick={() => selected ? place(selected, position) : open({ kind: "pick", position })}>
          {!selected ? "Change" : position === current ? "Current" : book && current ? "Swap" : "Select"}
        </button>
        {!selected && book && <button className={s.icon} aria-label={`Remove ${book.title} from Hero`}
          onClick={() => place(book, null)}><X size={17} /></button>}
      </div>;
    })}
    {selected && current > 0 && <button className={s.btn} onClick={() => place(selected, null)}>Remove from Hero</button>}
    {lineup.length < capacity && <small>Empty positions fill from the centre out. Removing a book moves the remaining titles up.</small>}
  </div>;
}

function HeroSearch({ lineup, findHeroBooks, position, place }: Pick<HeroProps, "lineup" | "findHeroBooks"> &
  { position: number; place: Place }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Results | "error" | null>(null);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const data = await findHeroBooks(query, page);
        if (active) setResult(data);
      } catch {
        if (active) setResult("error");
      }
    }, query ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [query, page, attempt, findHeroBooks]);

  function go(next: number) {
    setResult(null);
    setPage(next);
  }

  return <div className={s.stack}>
    <input type="search" className={s.field} placeholder="Search published books" aria-label="Search published books"
      maxLength={200} value={query} onChange={e => { setQuery(e.target.value); go(1); }} />
    {!result ? <p role="status">Loading published books…</p>
      : result === "error" ? <div role="alert">Couldn’t load books. <button className={s.btn}
        onClick={() => { setResult(null); setAttempt(attempt + 1); }}>Retry</button></div>
      : <>
        {!result.books.length && <p>No published books found.</p>}
        {result.books.map(book => {
          const current = lineup.findIndex(b => b.id === book.id) + 1;
          return <button className={s.choice} key={book.id} disabled={current === position || (current > 0 && position > lineup.length)}
            onClick={() => place(book, position)}>
            <Jacket book={book} />
            <span><strong>{book.title}</strong><br />{book.author}</span>
            <small>{current === position ? "Current" : current ? `${position > lineup.length ? "" : "Swap "}Hero ${current}` : "Select"}</small>
          </button>;
        })}
        {(page > 1 || result.more) && <div className={s.between}>
          <button className={s.btn} disabled={page === 1} onClick={() => go(page - 1)}>Previous</button>
          Page {page}
          <button className={s.btn} disabled={!result.more} onClick={() => go(page + 1)}>Next</button>
        </div>}
      </>}
  </div>;
}
