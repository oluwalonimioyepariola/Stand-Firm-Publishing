"use client";

import { useState } from "react";
import Link from "next/link";
import type { Book } from "@prisma/client";
import { BookOpen, Check, Minus, Package, Plus, ShoppingBag, Truck } from "lucide-react";

import { BookCover } from "@/components/books/BookCover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCart } from "@/components/cart/CartProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPrice, formatDate, cn } from "@/lib/utils";
import { EBOOK_PRICE, FREE_DELIVERY_THRESHOLD, GIFT_PRESETS, MIN_GIFT, normaliseGift } from "@/lib/pricing";

type Format = "PHYSICAL" | "DIGITAL";

export function BookDetail({ book }: { book: Book }) {
  const { addItem, setCartOpen } = useCart();
  const { toast } = useToast();

  const [format, setFormat] = useState<Format>(book.hasPhysical ? "PHYSICAL" : "DIGITAL");
  const [quantity, setQuantity] = useState(1);
  const [gift, setGift] = useState<number>(0);
  const [customGift, setCustomGift] = useState("");
  const [added, setAdded] = useState(false);

  const digital = format === "DIGITAL";
  const outOfStock = !digital && book.stock <= 0;
  const effectiveGift = customGift ? normaliseGift(customGift) : gift;
  const unitPrice = digital ? EBOOK_PRICE + effectiveGift : book.price;
  const lineTotal = digital ? unitPrice : unitPrice * quantity;

  function addToBasket() {
    if (outOfStock) return;

    addItem({
      bookId: book.id,
      title: book.title,
      author: book.author,
      price: unitPrice,
      coverImage: book.coverImage,
      format,
      quantity: digital ? 1 : quantity,
      slug: book.slug,
    });

    setAdded(true);
    window.setTimeout(() => setAdded(false), 2200);
    toast(
      digital
        ? effectiveGift > 0
          ? `Ebook added, with a ${formatPrice(effectiveGift)} gift. Thank you.`
          : "Ebook added to your basket."
        : `${book.title} added to your basket.`,
      "success",
    );
  }

  const facts: { label: string; value: string }[] = [
    { label: "Publisher", value: "Stand Firm Publishing" },
    ...(book.pages ? [{ label: "Pages", value: String(book.pages) }] : []),
    { label: "Published", value: formatDate(book.publishedAt) },
    ...(book.isbn ? [{ label: "ISBN", value: book.isbn }] : []),
    {
      label: "Formats",
      value: [book.hasPhysical && "Paperback", book.hasDigital && "Ebook"]
        .filter(Boolean)
        .join(", "),
    },
  ];

  return (
    <article className="container-page py-10 md:py-14 lg:py-16">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16 xl:gap-20">
        {/* Cover */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="mx-auto w-full max-w-[18rem] lg:mx-0 lg:max-w-none">
            <BookCover
              title={book.title}
              author={book.author}
              coverImage={book.coverImage}
              slug={book.slug}
              priority
              sizes="(max-width: 1024px) 70vw, 380px"
              className="shadow-cover-lift"
            />
          </div>

          <dl className="mt-8 hidden border-t border-line lg:block">
            {facts.map((fact) => (
              <div
                key={fact.label}
                className="flex items-baseline justify-between gap-6 border-b border-line py-2.5"
              >
                <dt className="text-[0.8125rem] text-fg-subtle">{fact.label}</dt>
                <dd className="text-right text-[0.8125rem] text-fg-muted tnum">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Detail */}
        <div>
          <p className="eyebrow">
            {book.isNewRelease && <span className="text-brass-300">New release</span>}
            {book.isNewRelease && <span className="mx-2 text-fg-subtle">·</span>}
            {book.category}
          </p>

          <h1 className="display-2 mt-4">{book.title}</h1>

          <p className="mt-4 text-[0.9375rem] text-fg-muted">
            by <span className="text-fg">{book.author}</span>
          </p>

          <p className="lede mt-6 max-w-xl">{book.description}</p>

          {/* Buy box */}
          <div className="mt-9 rounded-lg border border-line bg-ink-850 p-5 sm:p-6">
            <fieldset>
              <legend className="eyebrow-muted mb-3">Choose a format</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {book.hasPhysical && (
                  <FormatOption
                    icon={<Package className="size-4" />}
                    name="Paperback"
                    detail="Posted from the UK"
                    price={formatPrice(book.price)}
                    selected={format === "PHYSICAL"}
                    onSelect={() => setFormat("PHYSICAL")}
                  />
                )}
                {book.hasDigital && (
                  <FormatOption
                    icon={<BookOpen className="size-4" />}
                    name="Ebook"
                    detail="PDF, emailed to you"
                    price="Free"
                    selected={format === "DIGITAL"}
                    onSelect={() => setFormat("DIGITAL")}
                  />
                )}
              </div>
            </fieldset>

            {/* Physical: quantity */}
            {!digital && (
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <div>
                  <Label htmlFor="quantity" className="mb-2">
                    Quantity
                  </Label>
                  <div className="inline-flex items-center rounded-md border border-line-strong">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                      className="focus-brass inline-flex size-10 items-center justify-center rounded-l-md text-fg-muted transition-colors hover:bg-white/5 hover:text-fg disabled:opacity-35"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <output
                      id="quantity"
                      aria-live="polite"
                      className="min-w-10 text-center text-sm text-fg tnum"
                    >
                      {quantity}
                    </output>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(book.stock || 99, q + 1))}
                      aria-label="Increase quantity"
                      className="focus-brass inline-flex size-10 items-center justify-center rounded-r-md text-fg-muted transition-colors hover:bg-white/5 hover:text-fg"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-6 text-[0.8125rem] text-fg-subtle">
                  {book.stock > 0 ? (
                    <>
                      <span className="mr-1.5 inline-block size-1.5 rounded-full bg-ok align-middle" />
                      In stock
                    </>
                  ) : (
                    "Currently out of stock"
                  )}
                </p>
              </div>
            )}

            {/* Digital: optional gift */}
            {digital && (
              <div className="mt-6 border-t border-line pt-5">
                <p className="text-[0.9375rem] text-fg">
                  The ebook is free. If it&apos;s useful to you, you can buy the author a
                  coffee.
                </p>
                <p className="mt-1.5 text-[0.8125rem] text-fg-subtle">
                  Entirely optional — the download is the same either way.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <GiftChip
                    label="No thanks"
                    selected={effectiveGift === 0}
                    onSelect={() => {
                      setGift(0);
                      setCustomGift("");
                    }}
                  />
                  {GIFT_PRESETS.map((amount) => (
                    <GiftChip
                      key={amount}
                      label={formatPrice(amount)}
                      selected={!customGift && gift === amount}
                      onSelect={() => {
                        setGift(amount);
                        setCustomGift("");
                      }}
                    />
                  ))}
                  <div className="flex items-center gap-2">
                    <Label htmlFor="custom-gift" className="sr-only">
                      Other amount in pounds
                    </Label>
                    <div className="relative">
                      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-fg-subtle">
                        £
                      </span>
                      <Input
                        id="custom-gift"
                        inputMode="decimal"
                        placeholder="Other"
                        value={customGift}
                        onChange={(e) => {
                          setCustomGift(e.target.value.replace(/[^\d.]/g, ""));
                          setGift(0);
                        }}
                        className="h-9 w-28 pl-7 text-sm"
                      />
                    </div>
                  </div>
                </div>

                {customGift && normaliseGift(customGift) === 0 && (
                  <p className="mt-2 text-xs text-fg-subtle">
                    Gifts start at {formatPrice(MIN_GIFT)}. Leave it blank to take the book
                    for free.
                  </p>
                )}
              </div>
            )}

            {/* Total + action */}
            <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5">
              <div>
                <p className="eyebrow-muted">Total</p>
                <p className="mt-1 font-serif text-2xl text-[#f4f5f8] tnum">
                  {lineTotal === 0 ? "Free" : formatPrice(lineTotal)}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button size="lg" onClick={addToBasket} disabled={outOfStock}>
                  {added ? <Check className="size-4" /> : <ShoppingBag className="size-4" />}
                  {outOfStock ? "Out of stock" : added ? "Added" : "Add to basket"}
                </Button>
                <Button variant="outline" size="lg" onClick={() => setCartOpen(true)}>
                  View basket
                </Button>
              </div>
            </div>

            <p className="mt-4 flex items-start gap-2 text-[0.8125rem] text-fg-subtle">
              <Truck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              {digital
                ? "Emailed as a PDF as soon as the order is confirmed."
                : `Free UK delivery over ${formatPrice(FREE_DELIVERY_THRESHOLD)}. Royal Mail, 2–4 working days.`}
            </p>
          </div>

          {/* Long description */}
          {book.longDescription && (
            <section className="mt-12" aria-labelledby="about-heading">
              <h2 id="about-heading" className="display-3">
                About this book
              </h2>
              <div className="editorial mt-5">
                {book.longDescription
                  .split(/\n{2,}/)
                  .map((paragraph, i) => <p key={i}>{paragraph.trim()}</p>)}
              </div>
            </section>
          )}

          {book.tags.length > 0 && (
            <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-line pt-7">
              <span className="eyebrow-muted mr-1">Themes</span>
              {book.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/books?q=${encodeURIComponent(tag)}`}
                  className="focus-brass rounded-full border border-line px-3 py-1 text-[0.8125rem] text-fg-muted transition-colors hover:border-line-brass hover:text-brass-200"
                >
                  {tag}
                </Link>
              ))}
            </div>
          )}

          {/* Facts on small screens */}
          <dl className="mt-8 border-t border-line lg:hidden">
            {facts.map((fact) => (
              <div
                key={fact.label}
                className="flex items-baseline justify-between gap-6 border-b border-line py-2.5"
              >
                <dt className="text-[0.8125rem] text-fg-subtle">{fact.label}</dt>
                <dd className="text-right text-[0.8125rem] text-fg-muted tnum">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </article>
  );
}

function FormatOption({
  icon,
  name,
  detail,
  price,
  selected,
  onSelect,
}: {
  icon: React.ReactNode;
  name: string;
  detail: string;
  price: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-md border p-3.5 transition-colors",
        selected
          ? "border-brass-500/60 bg-brass-400/[0.07]"
          : "border-line-strong bg-white/[0.02] hover:border-white/20",
      )}
    >
      <input
        type="radio"
        name="format"
        checked={selected}
        onChange={onSelect}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md",
          selected ? "bg-brass-400/15 text-brass-300" : "bg-white/5 text-fg-subtle",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className={cn("text-sm font-medium", selected ? "text-fg" : "text-fg-muted")}>
            {name}
          </span>
          {selected && <Check aria-hidden="true" className="size-4 shrink-0 text-brass-400" />}
        </span>
        <span className="mt-0.5 block text-xs text-fg-subtle">{detail}</span>
        <span
          className={cn(
            "mt-1.5 block text-[0.9375rem] font-medium tnum",
            selected ? "text-brass-200" : "text-fg-muted",
          )}
        >
          {price}
        </span>
      </span>
    </label>
  );
}

function GiftChip({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "focus-brass rounded-full border px-3.5 py-1.5 text-[0.8125rem] font-medium transition-colors tnum",
        selected
          ? "border-brass-500/60 bg-brass-400/12 text-brass-200"
          : "border-line-strong text-fg-muted hover:border-white/25 hover:text-fg",
      )}
    >
      {label}
    </button>
  );
}
