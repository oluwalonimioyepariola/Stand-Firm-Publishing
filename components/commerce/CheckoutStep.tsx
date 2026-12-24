"use client";
import { useSession } from "next-auth/react";
import { useRef, useState, useEffect, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Download } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import type { Title } from "@/components/home/Book";
import { formatPrice } from "@/lib/utils";
import {
  deliverySchema,
  paperbackLimit,
  requiresRegion,
  type Delivery,
} from "@/lib/paperback";
import {
  DEFAULT_SHIPPING_COUNTRY,
  SHIPPING_COUNTRIES,
  countryName,
} from "./countries";
import { deliveryFor } from "./lines";

function requestReturn(book: Title, edition: string, quantity: number) {
  const url = new URL(location.href);
  url.searchParams.set("book", book.id);
  url.searchParams.set("step", edition);
  url.searchParams.set("offset", String(Math.round(scrollY)));
  if (edition === "paperback") url.searchParams.set("qty", String(quantity));
  return url.pathname + url.search;
}

export function CheckoutStep({
  book,
  edition,
  onBack,
}: {
  book: Title;
  edition: "ebook" | "paperback";
  onBack: () => void;
}) {
  const { data, status } = useSession();
  const { items } = useCart();
  const digital = edition === "ebook";
  const inCart =
    items.find((i) => i.bookId === book.id && i.format === "PHYSICAL")
      ?.quantity ?? 0;
  const limit = Math.max(0, Math.min(book.stock, paperbackLimit) - inCart);
  const [qty, setQty] = useState(() =>
    Math.max(
      1,
      Math.min(
        limit,
        parseInt(new URLSearchParams(location.search).get("qty") || "1") || 1,
      ),
    ),
  );
  const [stage, setStage] = useState<"quantity" | "details" | "summary">(
    digital ? "details" : "quantity",
  );
  const [address, setAddress] = useState<Delivery>({
    email: data?.user?.email ?? "",
    name: data?.user?.name ?? "",
    line1: "",
    line2: "",
    county: "",
    postcode: "",
    city: "",
    country: DEFAULT_SHIPPING_COUNTRY,
  });
  const accountEmail = data?.user?.email;
  useEffect(() => {
    if (accountEmail) {
      const frame = requestAnimationFrame(() =>
        setAddress((a) =>
          a.email
            ? a
            : {
                ...a,
                email: accountEmail,
                name: a.name || data?.user?.name || "",
              },
        ),
      );
      return () => cancelAnimationFrame(frame);
    }
  }, [accountEmail, data?.user?.name]);
  const [error, fail] = useState("");
  const [downloaded, done] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  const attempt = useRef("");
  useEffect(() => {
    back.current?.focus({ preventScroll: true });
    back.current?.parentElement?.scrollTo(0, 0);
  }, [stage]);
  useEffect(() => () => pending.current?.abort(), []);
  const amount = book.price * qty;
  const line = {
    bookId: book.id,
    price: book.price,
    title: book.title,
    author: book.author,
    coverImage: book.coverImage,
    slug: book.slug,
    quantity: qty,
    format: "PHYSICAL" as const,
  };
  const delivery = deliveryFor([
    { ...line, key: book.id, unitPrice: book.price },
  ]);
  const shipping = delivery.kind === "free" ? "Free" : "Quoted at checkout";
  function change(next: typeof stage) {
    fail("");
    if (next !== "summary") attempt.current = "";
    setStage(next);
  }
  function previous() {
    if (digital || stage === "quantity") onBack();
    else change(stage === "summary" ? "details" : "quantity");
  }
  function field(
    name: keyof Delivery,
    label: string,
    autoComplete: string,
    required = true,
  ) {
    return (
      <label>
        {label}
        <input
          name={name}
          value={address[name]}
          autoComplete={autoComplete}
          required={required}
          type={name === "email" ? "email" : "text"}
          onChange={(e) => setAddress({ ...address, [name]: e.target.value })}
        />
      </label>
    );
  }
  const available = digital ? book.epubReady : book.hasPhysical && limit >= qty;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !available) return;
    const returnUrl = requestReturn(book, edition, qty);
    if (!data?.user) {
      location.assign(
        "/auth/signin?callbackUrl=" + encodeURIComponent(returnUrl),
      );
      return;
    }
    if (stage === "quantity") {
      change("details");
      return;
    }
    if (!digital && stage === "details") {
      const validated = deliverySchema.safeParse(address);
      if (!validated.success) {
        const issue = validated.error.issues[0];
        fail(issue.message);
        event.currentTarget
          .querySelector<HTMLInputElement>(
            '[name="' + String(issue.path[0]) + '"]',
          )
          ?.focus();
        return;
      }
      setAddress(validated.data);
      change("summary");
      return;
    }
    fail("");
    setBusy(true);
    attempt.current ||= crypto.randomUUID();
    let leaving = false;
    const task = new AbortController();
    pending.current = task;
    try {
      const response = await fetch(
        digital ? "/api/checkout/free" : "/api/stripe/checkout",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: task.signal,
          body: JSON.stringify(
            digital
              ? { download: book.id, email: address.email }
              : {
                  items: [line],
                  format: "PHYSICAL",
                  email: address.email,
                  shipping: address,
                  returnUrl,
                  attempt: attempt.current,
                },
          ),
        },
      );
      if (response.status === 401) {
        location.assign(
          "/auth/signin?callbackUrl=" + encodeURIComponent(returnUrl),
        );
        return;
      }
      if (!response.ok) {
        fail((await response.json()).error || "Please try again.");
        return;
      }
      if (digital) {
        if (response.headers.get("content-type") !== "application/epub+zip")
          throw Error();
        const file = await response.blob();
        if (!file.size || task.signal.aborted) throw Error();
        const link = document.createElement("a");
        link.href = URL.createObjectURL(file);
        link.download =
          response.headers.get("content-disposition")?.split('"')[1] ||
          "book.epub";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        done(true);
      } else {
        const { url } = await response.json();
        if (!url) throw Error();
        if (task.signal.aborted) return;
        location.assign(url);
        leaving = true;
        return;
      }
    } catch {
      if (!task.signal.aborted) fail("Couldn’t connect. Please try again.");
    } finally {
      if (!leaving) {
        pending.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <div className="checkout-step">
      <button
        className="card-back"
        ref={back}
        disabled={busy}
        onClick={previous}
      >
        <ArrowLeft size={16} /> Back
      </button>
      <form key={stage} onSubmit={submit}>
        {digital ? (
          <>
            <h4>Free E-Book</h4>
            {field("email", "Email", "email")}
            <p>Download the EPUB to your device.</p>
          </>
        ) : stage === "quantity" ? (
          <>
            <h4>Paperback</h4>
            <p>{formatPrice(book.price)} each</p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={qty <= 1}
                onClick={() => setQty(qty - 1)}
              >
                −
              </button>
              <output aria-label="Quantity">{qty}</output>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={qty >= limit}
                onClick={() => setQty(qty + 1)}
              >
                +
              </button>
            </div>
            <p aria-live="polite">Subtotal · {formatPrice(amount)}</p>
            <p>Delivery · {shipping}</p>
          </>
        ) : stage === "details" ? (
          <>
            <h4>Delivery details</h4>
            <div className="fields">
              {field("email", "Email", "email")}
              {field("name", "Full name", "shipping name")}
              {field("line1", "Street address", "shipping address-line1")}
              {field(
                "line2",
                "Address line 2 (optional)",
                "shipping address-line2",
                false,
              )}
              {field("city", "Town or city", "shipping address-level2")}
              {field(
                "county",
                "County / State",
                "shipping address-level1",
                requiresRegion(address.country),
              )}
              {field("postcode", "Postcode", "shipping postal-code")}
              <label>
                Country
                <select
                  autoComplete="shipping country"
                  value={address.country}
                  onChange={(e) =>
                    setAddress({ ...address, country: e.target.value })
                  }
                >
                  {SHIPPING_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </>
        ) : (
          <>
            <h4>Order summary</h4>
            <p>
              {book.title} · Paperback × {qty}
              <br />
              {formatPrice(amount)}
            </p>
            <p>
              {address.name}
              <br />
              {address.email}
              <br />
              {[
                address.line1,
                address.line2,
                address.city,
                address.county,
                address.postcode,
                countryName(address.country),
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p>Delivery · {shipping}</p>
            <strong>
              {delivery.kind === "free" ? "Total" : "Subtotal"} ·{" "}
              {formatPrice(amount)}
            </strong>
          </>
        )}
        {!available && (
          <p role="status">
            {digital ? "EPUB unavailable." : "No more copies available."}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <button
          className="card-action"
          disabled={!available || busy || status === "loading"}
        >
          {busy
            ? "Please wait…"
            : digital
              ? downloaded
                ? "Download again"
                : "Get E-Book"
              : stage === "quantity"
                ? "Checkout"
                : stage === "details"
                  ? "Review order"
                  : "Continue to Stripe"}
          {digital ? <Download /> : <ArrowRight />}
        </button>
      </form>
    </div>
  );
}
