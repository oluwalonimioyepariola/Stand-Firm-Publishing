"use client";

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Cover, type Title } from "@/components/home/Book";
import { ebookPriceLabel } from "@/lib/pricing";
import styles from "./LibraryShelf.module.css";

type Props = {
  books: Title[];
  onPick: (book: Title, source: HTMLButtonElement) => void;
  compact?: boolean;
};

function measure(width: number, height: number, compact: boolean) {
  const columns =
    width < 260 ? 1 : width < 870 ? 2 : Math.max(4, Math.floor(width / 310));
  const cell = width / columns;
  const jacket = Math.round(
    Math.min(363, cell * 1.055, Math.max(203, (height - 302) * 0.55)),
  );
  const head = Math.round(jacket * 0.22 + 12);
  const lip = Math.round(jacket * 0.21);
  const depth = Math.ceil(head + jacket + lip * 0.54);
  const edge = Math.min(22, Math.max(13, width * 0.016));
  const step = Math.ceil(
    depth + edge + (compact ? 32 : Math.max(147, Math.min(172, cell * 0.49))),
  );
  return { columns, cell, jacket, head, lip, depth, edge, step };
}

type Point = { x: number; y: number };
type Slot = Point & { shown: boolean; motion?: Animation };

// Positions are local to the shelf. Read animated transforms before cancelling
// anything so even a reversal during the arc starts at the painted pose.
function snapshot(node: HTMLElement, slot: Slot) {
  const style = getComputedStyle(node);
  const matrix = new DOMMatrix(
    style.transform === "none" ? undefined : style.transform,
  );
  return {
    x: slot.x + matrix.e,
    y: slot.y + matrix.f,
    angle: (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI,
    scale: Math.hypot(matrix.a, matrix.b),
    opacity: Number(style.opacity),
    filter: style.filter,
  };
}

function rearrange(
  node: HTMLElement,
  from: ReturnType<typeof snapshot> | undefined,
  to: Slot,
) {
  const dx = from ? from.x - to.x : 0;
  const dy = from ? from.y - to.y : 16;
  const pose = (x: number, y: number, angle: number, scale: number) =>
    "translate(" +
    x +
    "px," +
    y +
    "px) rotate(" +
    angle +
    "deg) scale(" +
    scale +
    ")";
  const start = {
    transform: pose(dx, dy, from?.angle ?? 0, from?.scale ?? 0.84),
    opacity: from?.opacity ?? 0,
    filter: from?.filter ?? "none",
  };
  if (!to.shown) {
    return node.animate(
      [
        start,
        { transform: pose(dx, dy + 14, 0, 0.8), opacity: 0, filter: "none" },
      ],
      { duration: 290, easing: "ease-out", fill: "forwards" },
    );
  }
  const turn = Math.sign(dx || dy);
  return node.animate(
    [
      start,
      {
        offset: 0.44,
        transform: pose(dx * 0.42, dy * 0.42 - 24, turn * 3, 1.045),
        opacity: 1,
        filter: "drop-shadow(0 16px 10px #10050066)",
      },
      {
        offset: 0.8,
        transform: pose(-dx * 0.01, -dy * 0.01 + 2, -turn * 0.55, 0.992),
        filter: "none",
      },
      { transform: pose(0, 0, 0, 1), opacity: 1, filter: "none" },
    ],
    { duration: 760, easing: "cubic-bezier(.28,.18,.22,1)" },
  );
}

export function LibraryShelf({ books, onPick, compact = false }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const slots = useRef(new Map<string, Slot>());
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [hover, setHover] = useState<string>();
  const [focus, setFocus] = useState<string>();

  // Retain filtered titles behind the visible keyboard order for reversible exits.
  const [collection, setCollection] = useState({ visible: books, all: books });
  if (collection.visible !== books) {
    const ids = new Set(books.map((book) => book.id));
    setCollection({
      visible: books,
      all: [...books, ...collection.all.filter((book) => !ids.has(book.id))],
    });
    if (hover && !ids.has(hover)) setHover(undefined);
    if (focus && !ids.has(focus)) setFocus(undefined);
  }

  useLayoutEffect(() => {
    const shelf = root.current!;
    function proportion(event: Event) {
      const img = event.target;
      if (img instanceof HTMLImageElement && img.naturalHeight)
        img
          .closest("button")
          ?.style.setProperty(
            "--ratio",
            String(img.naturalWidth / img.naturalHeight),
          );
    }
    shelf.addEventListener("load", proportion, true);
    shelf.querySelectorAll("img").forEach((img) => {
      if (img.naturalHeight)
        img
          .closest("button")
          ?.style.setProperty(
            "--ratio",
            String(img.naturalWidth / img.naturalHeight),
          );
    });
    const resize = () => {
      const width = shelf.clientWidth;
      const height = window.innerHeight;
      setSize((old) =>
        old.width === width && old.height === height ? old : { width, height },
      );
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(shelf);
    window.addEventListener("resize", resize);
    const positions = slots.current;
    return () => {
      window.removeEventListener("resize", resize);
      observer.disconnect();
      shelf.removeEventListener("load", proportion, true);
      positions.forEach((slot) => slot.motion?.cancel());
      positions.clear();
    };
  }, []);

  const { columns, cell, jacket, head, lip, depth, edge, step } = measure(
    size.width || 960,
    size.height || 720,
    compact,
  );
  const rows = Math.max(1, Math.ceil(books.length / columns));
  const point = useCallback(
    (index: number) => {
      const row = Math.floor(index / columns);
      const count = Math.min(columns, books.length - row * columns);
      return {
        x: ((index % columns) + (columns - count) / 2) * cell,
        y: row * step,
      };
    },
    [columns, books.length, cell, step],
  );
  const active = books.findIndex((book) => book.id === (hover ?? focus));
  const light = point(Math.max(0, active));

  useLayoutEffect(() => {
    if (!size.width) return;
    const positions = slots.current;
    const animate =
      positions.size > 0 &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nodes = root.current!.querySelectorAll("figure");
    const updates = collection.all.map((book, index) => {
      const node = nodes[index];
      const old = positions.get(book.id);
      const shown = index < books.length;
      // Returning books are still hidden and have no measurable layout box.
      const target = shown ? point(index) : undefined;
      const x = target ? target.x : (old?.x ?? 0);
      const y = target ? target.y + head : (old?.y ?? 0);
      if (old && old.shown === shown && old.x === x && old.y === y) return;
      const from =
        animate && old && !node.hidden ? snapshot(node, old) : undefined;
      return () => {
        old?.motion?.cancel();
        if (!shown) {
          node.style.left = x + "px";
          node.style.top = y + "px";
        }
        const slot: Slot = { x, y, shown };
        positions.set(book.id, slot);
        node.hidden = !shown && !from;
        if (!animate || node.hidden) return;
        slot.motion = rearrange(node, from, slot);
        slot.motion.onfinish = () => {
          if (positions.get(book.id) !== slot) return;
          node.hidden = !shown;
          slot.motion?.cancel();
          slot.motion = undefined;
        };
      };
    });
    updates.forEach((update) => update?.());
  }, [collection, books.length, size.width, point, head]);

  const variables = {
    "--cell": cell + "px",
    "--jacket": jacket + "px",
    "--head": head + "px",
    "--depth": depth + "px",
    "--lip": lip + "px",
    "--edge": edge + "px",
    height: size.width
      ? books.length
        ? rows * step - 14
        : compact
          ? 0
          : depth + edge
      : rows * step,
  } as CSSProperties;

  return (
    <div
      ref={root}
      aria-label="Books on the shelf"
      role="group"
      className={styles.shelf}
      style={variables}
      data-lit={active >= 0}
    >
      {(!compact || books.length > 0) &&
        Array.from({ length: rows }, (_, row) => (
          <div
            key={row}
            aria-hidden
            className={styles.plank}
            style={{ top: row * step }}
          >
            <i />
          </div>
        ))}
      <div
        aria-hidden
        className={styles.lamp}
        style={{
          transform:
            "translate(" + (light.x - cell * 0.325) + "px," + light.y + "px)",
        }}
      />
      {collection.all.map((book, index) => {
        const shown = index < books.length;
        const { x, y } = point(index);
        const formats = [
          book.mixamPrintLink && "Paperback",
          book.mixamHardbackLink && "Hardback",
          book.hasDigital && book.epubReady && ebookPriceLabel() + " ebook",
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <figure
            key={book.id}
            className={styles.slot}
            inert={!shown}
            data-active={index === active}
            style={shown ? { left: x, top: y + head } : undefined}
          >
            <button
              type="button"
              className={styles.pick}
              data-book-id={book.id}
              aria-label={book.title + " by " + book.author}
              aria-haspopup="dialog"
              onPointerEnter={(event) => {
                if (event.pointerType !== "touch") setHover(book.id);
              }}
              onPointerLeave={() => setHover(undefined)}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible"))
                  setFocus(book.id);
              }}
              onBlur={() => setFocus(undefined)}
              onClick={(event) => onPick(book, event.currentTarget)}
            >
              <Cover book={book} />
            </button>
            {!compact && (
              <figcaption>
                <span>{book.title}</span>
                <small>
                  {formats ||
                    (book.amazonLink ||
                    book.appleBooksLink ||
                    book.googleBooksLink
                      ? "View stores"
                      : "Unavailable")}
                </small>
              </figcaption>
            )}
          </figure>
        );
      })}
    </div>
  );
}
