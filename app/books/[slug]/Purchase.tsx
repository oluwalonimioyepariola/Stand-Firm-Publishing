"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Book } from "@prisma/client";
import { BookMarked, ChevronUp, Download, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { formatPrice } from "@/lib/utils";
import {
  GIFT_PRESETS,
  MIN_GIFT,
  normaliseGift,
  FREE_DELIVERY_THRESHOLD,
} from "@/lib/pricing";
import s from "./book.module.css";

type Product = Pick<
  Book,
  | "id"
  | "title"
  | "author"
  | "coverImage"
  | "slug"
  | "price"
  | "stock"
  | "hasDigital"
  | "hasPhysical"
>;
type Format = "PHYSICAL" | "DIGITAL";

const magnetic = {
  onPointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const button = e.currentTarget;
    const rect = button.getBoundingClientRect();
    button.style.setProperty("--x", 4 * Math.tanh((e.clientX - rect.left - rect.width / 2) / 68) + "px");
    button.style.setProperty("--y", 3 * Math.tanh((e.clientY - rect.top - rect.height / 2) / 32) + "px");
  },
  onPointerLeave(e: React.PointerEvent<HTMLButtonElement>) {
    e.currentTarget.style.removeProperty("--x");
    e.currentTarget.style.removeProperty("--y");
  },
};

export function Purchase({
  book,
  digitalLabel,
  fileReady,
  preview,
}: {
  book: Product;
  digitalLabel: string;
  fileReady: boolean;
  preview: boolean;
}) {
  const slot = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<Format>("DIGITAL");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [gift, setGift] = useState("");
  const { items, addItem, setCartOpen } = useCart();
  const digital = format === "DIGITAL";
  const inCart =
    items.find((i) => i.bookId === book.id && i.format === format)?.quantity ??
    0;
  const available = book.stock - inCart;
  const price = digital ? normaliseGift(gift) : book.price;
  const canPrint = book.hasPhysical && book.stock > 0;
  const enabled = book.hasDigital || canPrint;

  useEffect(() => {
    const anchor = slot.current!;
    const dock = trigger.current!.parentElement!;
    function position() {
      const rect = anchor.getBoundingClientRect();
      const pinned =
        rect.top + 55 >
        window.innerHeight -
          17 -
          (parseFloat(getComputedStyle(dock).getPropertyValue("--safe")) || 0);
      dock.classList.toggle(s.pinned, pinned);
      dock.style.left = pinned ? rect.left + "px" : "";
      dock.style.width = pinned ? rect.width + "px" : "";
      const button = dock.getBoundingClientRect();
      dock
        .querySelector("#choices")
        ?.classList.toggle(
          s.below,
          button.top < 145 && window.innerHeight - button.bottom > button.top,
        );
    }
    function outside(e: Event) {
      if (!anchor.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && open) {
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }
    }
    const observer = new ResizeObserver(position);
    observer.observe(document.body);
    window.addEventListener("scroll", position, { passive: true });
    window.addEventListener("resize", position);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    position();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", position);
      window.removeEventListener("resize", position);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function select(value: Format) {
    setOpen(false);
    setFormat(value);
    setDialogOpen(true);
    setQuantity(1);
    setGift("");
  }
  function viewCart() {
    setDialogOpen(false);
    setCartOpen(true);
  }
  const alreadyAdded = digital ? inCart > 0 : available <= 0;
  function submit() {
    if (alreadyAdded || (!digital && quantity > available)) return;
    addItem({
      bookId: book.id,
      title: book.title,
      author: book.author,
      slug: book.slug,
      coverImage: book.coverImage,
      price,
      quantity,
      format,
    });
    viewCart();
  }
  const choices = [
    {
      label: book.hasDigital ? (fileReady ? "Free " + digitalLabel : "Request free ebook") : digitalLabel,
      icon: <Download size={20} />,
      name: digitalLabel,
      format: book.hasDigital ? ("DIGITAL" as const) : null,
    },
    ...[
      ["Amazon", "amazon.ico"],
      ["Apple Books", "apple-books.jpg"],
      ["Google Books", "google-books.ico"],
    ].map(([label, file]) => ({
      label,
      icon: (
        <Image unoptimized src={"/" + file} width={25} height={25} alt="" />
      ),
      format: null,
      name: "",
    })),
    {
      label: canPrint
        ? "Paperback · " + formatPrice(book.price)
        : book.hasPhysical
          ? "Out of stock"
          : "Paperback",
      icon: <BookMarked size={22} />,
      name: canPrint ? "Print" : "",
      format: canPrint ? ("PHYSICAL" as const) : null,
    },
  ];
  return (
    <section className={s.access} aria-label="Book access">
      <div ref={slot} className={s.slot}>
        <div className={s.dock}>
          <button
            type="button"
            ref={trigger}
            {...magnetic}
            className={s.take}
            aria-expanded={open}
            aria-controls="choices"
            disabled={!enabled}
            onClick={() => setOpen(!open)}
          >
            {book.hasDigital ? (
              <Download size={20} />
            ) : (
              <ShoppingBag size={20} />
            )}
            {enabled
              ? "Get the Book!"
              : book.hasPhysical
                ? "Out of stock"
                : "Currently unavailable"}
            {enabled && <ChevronUp size={18} />}
          </button>
          <div
            id="choices"
            className={s.choices}
            hidden={!open}
            role="group"
            aria-label="Book formats"
          >
            <div className={s.tray}>
              {choices.map(({ label, icon, format: choice, name }, index) => (
                <div
                  key={label}
                  className={s.tile + " " + (!choice ? s.off : "")}
                  style={{ animationDelay: index * 35 + "ms" }}
                >
                  <button
                    {...magnetic}
                    className={choice ? s.edition : undefined}
                    disabled={!choice}
                    aria-label={choice ? label : label + " unavailable"}
                    onClick={() => choice && select(choice)}
                  >
                    {icon}
                    {choice && name}
                  </button>
                  <span className={s.tip}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Dialog
        open={dialogOpen}
        onOpenChange={(v) => {
          if (!v) setDialogOpen(false);
        }}
      >
        <DialogContent
          className="max-h-[90dvh] overflow-auto text-left"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            trigger.current?.focus({ preventScroll: true });
          }}
        >
          <DialogTitle className="pr-8">{book.title}</DialogTitle>
          <DialogDescription className="mt-2">
            {digital && preview && !fileReady ? "This is a preview. No ebook file is attached." : digital
              ? fileReady
                ? digitalLabel + " · Free download after checkout"
                : "The ebook file is not available yet. We’ll email you when it’s ready."
              : "Paperback · " + formatPrice(book.price) + " each"}
          </DialogDescription>
          {digital && preview && !fileReady ? (
            <Button className="mt-4 w-full" onClick={() => setDialogOpen(false)}>Close</Button>
          ) : alreadyAdded ? (
            <p className="my-5">
              {digital
                ? "This ebook is already in your basket."
                : "All available copies are already in your basket."}
            </p>
          ) : digital ? (
            <fieldset className="my-5">
              <legend>Optional gift for the author</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {[0, ...GIFT_PRESETS].map((amount) => (
                  <Button
                    key={amount}
                    size="sm"
                    variant={price === amount ? "default" : "outline"}
                    aria-pressed={price === amount}
                    onClick={() => setGift(String(amount))}
                  >
                    {amount ? formatPrice(amount) : "No Gift"}
                  </Button>
                ))}
              </div>
              <label className="mt-4 block text-sm">
                Other amount (£)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  className="ml-3 w-24 rounded border border-line-strong p-2"
                  value={gift}
                  onChange={(e) => setGift(e.target.value)}
                />
              </label>
              {gift && Number(gift) > 0 && !price && (
                <p>Minimum gift is {formatPrice(MIN_GIFT)}.</p>
              )}
            </fieldset>
          ) : (
            <div className="my-5">
              <div className="flex items-center gap-4">
                Quantity
                <Button
                  variant="outline"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity(quantity - 1)}
                >
                  −
                </Button>
                <output>{quantity}</output>
                <Button
                  variant="outline"
                  aria-label="Increase quantity"
                  disabled={quantity >= available}
                  onClick={() => setQuantity(quantity + 1)}
                >
                  +
                </Button>
              </div>
              <p className="mt-4 text-sm text-fg-muted">
                Free UK delivery over {formatPrice(FREE_DELIVERY_THRESHOLD)}.
                Royal Mail, 2–4 working days.
              </p>
            </div>
          )}
          {!(digital && preview && !fileReady) && <Button className="w-full" onClick={alreadyAdded ? viewCart : submit}>
            {alreadyAdded
              ? "View Basket"
              : "Add to Basket · " +
                (price ? formatPrice(price * quantity) : "Free")}
          </Button>}
        </DialogContent>
      </Dialog>
    </section>
  );
}
