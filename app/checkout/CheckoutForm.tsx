"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { OrderFormat } from "@prisma/client";
import { BookOpen, ChevronDown, Loader2, Lock, Package } from "lucide-react";

import { EmptyState } from "@/components/books/EmptyState";
import { type CartItem, useCart } from "@/components/cart/CartProvider";
import {
  DEFAULT_SHIPPING_COUNTRY,
  SHIPPING_COUNTRIES,
  looksLikeUkPostcode,
} from "@/components/commerce/countries";
import {
  CHECKOUT_PENDING_KEY,
  type SummaryLine,
  deliveryFor,
  formatLabel,
  linesItemCount,
  linesSubtotal,
} from "@/components/commerce/lines";
import { OrderLines, OrderSummary, OrderTotals } from "@/components/commerce/OrderSummary";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldHint } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { cn, formatPrice } from "@/lib/utils";

/* ── Form shape ──────────────────────────────────────────────────────── */

const FIELD_ORDER = [
  "name",
  "email",
  "line1",
  "line2",
  "city",
  "county",
  "postcode",
  "country",
] as const;

type FieldName = (typeof FIELD_ORDER)[number];
type FormValues = Record<FieldName, string>;
type FormErrors = Partial<Record<FieldName, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(values: FormValues, needsAddress: boolean): FormErrors {
  const errors: FormErrors = {};

  const email = values.email.trim();
  if (!email) {
    errors.email = "Enter the email address for this order.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "That does not look like an email address.";
  }

  if (!needsAddress) return errors;

  if (values.name.trim().length < 2) {
    errors.name = "Enter the name the parcel should be addressed to.";
  }
  if (!values.line1.trim()) {
    errors.line1 = "Enter the first line of the address.";
  }
  if (!values.city.trim()) {
    errors.city = "Enter the town or city.";
  }
  if (!values.postcode.trim()) {
    errors.postcode = "Enter the postcode.";
  }
  if (!values.country.trim()) {
    errors.country = "Choose a delivery country.";
  }

  return errors;
}

/* ── API contract ────────────────────────────────────────────────────── */

type CheckoutResponse = { url?: string; orderId?: string; error?: string };

function cartLine(item: CartItem): SummaryLine {
  return {
    key: `${item.bookId}-${item.format}`,
    title: item.title,
    author: item.author,
    coverImage: item.coverImage,
    slug: item.slug,
    format: item.format,
    quantity: item.quantity,
    unitPrice: item.price,
  };
}

/* ── Page body ───────────────────────────────────────────────────────── */

export function CheckoutForm({
  defaultName,
  defaultEmail,
}: {
  defaultName: string;
  defaultEmail: string;
}) {
  const { items, removeItem } = useCart();
  const { toast } = useToast();
  const router = useRouter();
  const uid = useId();

  /**
   * `CartProvider` hydrates from `localStorage` in an effect, and a provider's
   * effect runs *after* its children's, so the first client render always sees
   * an empty basket. Waiting a macrotask means we never flash "your basket is
   * empty" at somebody who has five books in it.
   */
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const physical = useMemo(() => items.filter((i) => i.format === "PHYSICAL"), [items]);
  const digital = useMemo(() => items.filter((i) => i.format === "DIGITAL"), [items]);
  const mixed = physical.length > 0 && digital.length > 0;

  /**
   * Which half of a mixed basket is being paid for. Derived rather than synced,
   * so removing the last paperback from the basket cannot leave the form stuck
   * on a format that is no longer in it.
   */
  const [payForChoice, setPayForChoice] = useState<OrderFormat>("PHYSICAL");
  const payFor: OrderFormat =
    physical.length === 0 ? "DIGITAL" : digital.length === 0 ? "PHYSICAL" : payForChoice;

  const activeItems = mixed ? (payFor === "PHYSICAL" ? physical : digital) : items;
  const heldBack = mixed ? (payFor === "PHYSICAL" ? digital : physical) : [];

  const lines = useMemo(() => activeItems.map(cartLine), [activeItems]);
  const subtotal = linesSubtotal(lines);
  const itemCount = linesItemCount(lines);
  const delivery = deliveryFor(lines);
  const needsAddress = activeItems.some((i) => i.format === "PHYSICAL");
  const free = subtotal === 0;

  const [values, setValues] = useState<FormValues>({
    name: defaultName,
    email: defaultEmail,
    line1: "",
    line2: "",
    city: "",
    county: "",
    postcode: "",
    country: DEFAULT_SHIPPING_COUNTRY,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const inFlight = useRef(false);

  const change = useCallback((name: FieldName, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }, []);

  const blur = useCallback((name: FieldName) => {
    setTouched((current) => ({ ...current, [name]: true }));
  }, []);

  const postcodeWarning =
    values.country === "GB" &&
    values.postcode.trim().length > 0 &&
    !looksLikeUkPostcode(values.postcode)
      ? "That is not a usual UK postcode format. We will post it exactly as written."
      : undefined;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    const found = validate(values, needsAddress);
    setErrors(found);
    setTouched(Object.fromEntries(FIELD_ORDER.map((name) => [name, true])));

    const firstInvalid = FIELD_ORDER.find((name) => found[name]);
    if (firstInvalid) {
      setFormError("Some details need checking before you can pay.");
      setStatus("Some details need checking before you can pay.");
      document.getElementById(`${uid}-${firstInvalid}`)?.focus();
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    setFormError(null);
    setStatus(free ? "Completing your order…" : "Opening Stripe's secure payment page…");

    // Remember what is being paid for, so the confirmation page can empty just
    // these lines even if the webhook has not landed yet.
    try {
      sessionStorage.setItem(
        CHECKOUT_PENDING_KEY,
        JSON.stringify(activeItems.map((i) => ({ bookId: i.bookId, format: i.format }))),
      );
    } catch {
      /* private browsing — the confirmation page falls back to a full clear */
    }

    try {
      const endpoint = free ? "/api/checkout/free" : "/api/stripe/checkout";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: activeItems,
          format: payFor,
          email: values.email.trim(),
          shipping: needsAddress
            ? {
                name: values.name.trim(),
                line1: values.line1.trim(),
                line2: values.line2.trim() || null,
                city: values.city.trim(),
                county: values.county.trim() || null,
                postcode: values.postcode.trim().toUpperCase(),
                country: values.country,
              }
            : null,
        }),
      });

      let data: CheckoutResponse = {};
      try {
        data = (await response.json()) as CheckoutResponse;
      } catch {
        /* a proxy error page rather than JSON — fall through to the status text */
      }

      if (!response.ok) {
        throw new Error(data.error || `We could not start the payment (${response.status}).`);
      }

      if (free && data.orderId) {
        if (activeItems.length === 1) {
          try {
            sessionStorage.setItem("sfp-download", data.orderId);
          } catch {
            // The confirmation page also offers a manual download.
          }
        }
        for (const item of activeItems) removeItem(item.bookId, item.format);
        router.push(`/order/success?order_id=${encodeURIComponent(data.orderId)}`);
        return;
      }

      if (data.url) {
        setStatus("Redirecting to Stripe…");
        window.location.href = data.url;
        return; // keep the button disabled through the redirect
      }

      throw new Error(data.error || "Stripe did not return a payment page.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Something went wrong. Please try again.";
      inFlight.current = false;
      setSubmitting(false);
      setFormError(message);
      setStatus(message);
      toast(message, "error");
    }
  }

  /* ── Loading / empty ───────────────────────────────────────────────── */

  if (!ready) {
    return (
      <div className="container-page section-tight">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
          <div className="space-y-4">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-2/3" />
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-page section-tight">
        <EmptyState
          title="There is nothing in your basket"
          description="Add a paperback or an ebook from the catalogue and it will appear here, ready to pay for."
          action={
            <>
              <Button asChild>
                <Link href="/books">Browse the Catalogue</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/books/new-releases">New Releases</Link>
              </Button>
            </>
          }
        />
      </div>
    );
  }

  /* ── Form ──────────────────────────────────────────────────────────── */

  const payLabel = free ? "Complete Order" : `Pay ${formatPrice(subtotal)}`;

  return (
    <div className="container-page pt-8 pb-20 md:pt-10 md:pb-24">
      {/* Mobile: collapsed summary, total always in view */}
      <details className="group surface-quiet mb-8 lg:hidden">
        <summary className="focus-brass flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-4 py-3.5 [&::-webkit-details-marker]:hidden">
          <span className="text-[0.8125rem] text-fg-muted">
            {itemCount} {itemCount === 1 ? "item" : "items"}{" "}
            <span className="text-fg-subtle">·</span>{" "}
            <span className="font-medium text-fg tnum">{formatPrice(subtotal)}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-brass-300">
            Summary
            <ChevronDown
              aria-hidden
              className="size-3.5 transition-transform duration-200 ease-out group-open:rotate-180"
            />
          </span>
        </summary>
        <div className="border-t border-line p-4">
          <OrderLines lines={lines} />
          <OrderTotals
            subtotal={subtotal}
            delivery={delivery}
            className="mt-5 border-t border-line pt-5"
          />
        </div>
      </details>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-14">
        {/* ── Left: the form ─────────────────────────────────────────── */}
        <form onSubmit={handleSubmit} noValidate className="min-w-0">
          {mixed && (
            <fieldset className="surface-quiet mb-10 p-5">
              {/* Visually a heading, semantically the group's name. */}
              <legend className="sr-only">Which part of your basket to pay for</legend>
              <p aria-hidden className="eyebrow-muted">
                Two orders
              </p>
              <p className="mt-3 max-w-[58ch] text-[0.9375rem] leading-relaxed text-fg-muted">
                Your basket holds both paperbacks and ebooks. We record a paperback
                order and an ebook order separately, so they are paid for one at a
                time. Choose which to pay for now — the rest stays in your basket.
              </p>

              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                <FormatChoice
                  id={`${uid}-payfor-physical`}
                  format="PHYSICAL"
                  checked={payFor === "PHYSICAL"}
                  count={linesItemCount(physical.map(cartLine))}
                  amount={linesSubtotal(physical.map(cartLine))}
                  disabled={submitting}
                  onSelect={setPayForChoice}
                />
                <FormatChoice
                  id={`${uid}-payfor-digital`}
                  format="DIGITAL"
                  checked={payFor === "DIGITAL"}
                  count={linesItemCount(digital.map(cartLine))}
                  amount={linesSubtotal(digital.map(cartLine))}
                  disabled={submitting}
                  onSelect={setPayForChoice}
                />
              </div>

              {heldBack.length > 0 && (
                <p className="mt-4 text-xs leading-relaxed text-fg-subtle">
                  {linesItemCount(heldBack.map(cartLine))}{" "}
                  {formatLabel(heldBack[0].format).toLowerCase()}
                  {linesItemCount(heldBack.map(cartLine)) === 1 ? "" : "s"} worth{" "}
                  <span className="tnum">{formatPrice(linesSubtotal(heldBack.map(cartLine)))}</span>{" "}
                  will still be in your basket afterwards.
                </p>
              )}
            </fieldset>
          )}

          <section aria-labelledby={`${uid}-details-heading`}>
            <h2 id={`${uid}-details-heading`} className="display-3">
              {needsAddress ? "Delivery details" : "Where shall we send it?"}
            </h2>
            <p className="mt-3 max-w-[58ch] text-[0.9375rem] leading-relaxed text-fg-muted">
              {needsAddress
                ? "Stripe asks you to confirm this address on its payment page, which is where the delivery details for your order are recorded."
                : "Your ebook is emailed as a download link, usually within a few minutes of payment. Nothing is posted."}
            </p>

            <div className="mt-8 grid gap-5">
              {needsAddress && (
                <TextField
                  uid={uid}
                  name="name"
                  label="Full name"
                  value={values.name}
                  error={touched.name ? errors.name : undefined}
                  autoComplete="shipping name"
                  disabled={submitting}
                  onChange={change}
                  onBlur={blur}
                />
              )}

              <TextField
                uid={uid}
                name="email"
                label="Email address"
                type="email"
                inputMode="email"
                value={values.email}
                error={touched.email ? errors.email : undefined}
                hint={
                  needsAddress
                    ? "Your confirmation and dispatch emails go here."
                    : "Your download link is emailed to this address."
                }
                autoComplete="email"
                disabled={submitting}
                onChange={change}
                onBlur={blur}
              />

              {needsAddress && (
                <>
                  <TextField
                    uid={uid}
                    name="line1"
                    label="Address line 1"
                    value={values.line1}
                    error={touched.line1 ? errors.line1 : undefined}
                    autoComplete="shipping address-line1"
                    disabled={submitting}
                    onChange={change}
                    onBlur={blur}
                  />

                  <TextField
                    uid={uid}
                    name="line2"
                    label="Address line 2"
                    optional
                    value={values.line2}
                    autoComplete="shipping address-line2"
                    disabled={submitting}
                    onChange={change}
                    onBlur={blur}
                  />

                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextField
                      uid={uid}
                      name="city"
                      label="Town or city"
                      value={values.city}
                      error={touched.city ? errors.city : undefined}
                      autoComplete="shipping address-level2"
                      disabled={submitting}
                      onChange={change}
                      onBlur={blur}
                    />
                    <TextField
                      uid={uid}
                      name="county"
                      label="County"
                      optional
                      value={values.county}
                      autoComplete="shipping address-level1"
                      disabled={submitting}
                      onChange={change}
                      onBlur={blur}
                    />
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextField
                      uid={uid}
                      name="postcode"
                      label="Postcode"
                      value={values.postcode}
                      error={touched.postcode ? errors.postcode : undefined}
                      warning={touched.postcode ? postcodeWarning : undefined}
                      autoComplete="shipping postal-code"
                      inputMode="text"
                      className="uppercase"
                      disabled={submitting}
                      onChange={change}
                      onBlur={blur}
                    />

                    <Field>
                      <Label htmlFor={`${uid}-country`}>Country</Label>
                      <Select
                        id={`${uid}-country`}
                        name="country"
                        value={values.country}
                        autoComplete="shipping country"
                        disabled={submitting}
                        aria-invalid={touched.country && errors.country ? true : undefined}
                        aria-describedby={
                          touched.country && errors.country ? `${uid}-country-error` : undefined
                        }
                        onChange={(event) => change("country", event.target.value)}
                        onBlur={() => blur("country")}
                      >
                        {SHIPPING_COUNTRIES.map((country) => (
                          <option key={country.code} value={country.code}>
                            {country.name}
                          </option>
                        ))}
                      </Select>
                      <FieldError id={`${uid}-country-error`}>
                        {touched.country ? errors.country : undefined}
                      </FieldError>
                    </Field>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* ── Pay ──────────────────────────────────────────────────── */}
          <div className="mt-10 border-t border-line pt-8">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[0.8125rem] font-medium text-fg">
                {free ? "Total" : "Total due now"}
              </span>
              <span className="font-serif text-[1.5rem] leading-none text-[#f4f5f8] tnum">
                {formatPrice(subtotal)}
              </span>
            </div>

            <p
              aria-live="polite"
              role="status"
              className={cn(
                "mt-3 min-h-5 text-xs leading-relaxed",
                formError ? "font-medium text-bad" : "text-fg-subtle",
              )}
            >
              {formError ?? status}
            </p>

            <Button type="submit" size="xl" className="mt-4 w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden />
                  {free ? "Completing…" : "Contacting Stripe…"}
                </>
              ) : (
                <>
                  <Lock aria-hidden />
                  {payLabel}
                </>
              )}
            </Button>

            <p className="mt-4 max-w-[52ch] text-xs leading-relaxed text-fg-subtle">
              Payment is handled by Stripe. Your card details are entered on
              Stripe&rsquo;s own page and never touch Stand Firm Publishing&rsquo;s
              servers.
            </p>

            <p className="mt-3 text-xs text-fg-subtle">
              <Link
                href="/delivery"
                className="focus-brass rounded-sm text-brass-300 underline underline-offset-4 hover:text-brass-200"
              >
                Delivery &amp; Returns
              </Link>
              <span aria-hidden className="mx-2 text-fg-subtle/60">
                ·
              </span>
              <Link
                href="/terms"
                className="focus-brass rounded-sm text-brass-300 underline underline-offset-4 hover:text-brass-200"
              >
                Terms
              </Link>
            </p>
          </div>
        </form>

        {/* ── Right: sticky summary ──────────────────────────────────── */}
        <aside className="hidden min-w-0 lg:block lg:sticky lg:top-28">
          <OrderSummary
            lines={lines}
            delivery={delivery}
            headingId={`${uid}-summary-heading`}
            footer={
              <p className="mt-5 border-t border-line pt-4 text-xs leading-relaxed text-fg-subtle">
                Books are zero-rated for VAT in the UK, so the price you see is the price
                you pay.
              </p>
            }
          />
        </aside>
      </div>
    </div>
  );
}

/* ── Field primitives ───────────────────────────────────────────────── */

function TextField({
  uid,
  name,
  label,
  value,
  error,
  warning,
  hint,
  optional = false,
  type = "text",
  inputMode,
  autoComplete,
  disabled,
  className,
  onChange,
  onBlur,
}: {
  uid: string;
  name: FieldName;
  label: string;
  value: string;
  error?: string;
  warning?: string;
  hint?: string;
  optional?: boolean;
  type?: string;
  inputMode?: React.ComponentProps<"input">["inputMode"];
  autoComplete: string;
  disabled?: boolean;
  className?: string;
  onChange: (name: FieldName, value: string) => void;
  onBlur: (name: FieldName) => void;
}) {
  const id = `${uid}-${name}`;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy =
    [error ? errorId : null, warning || hint ? hintId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <Field>
      <Label htmlFor={id}>
        {label}
        {optional && <span className="text-fg-subtle">(optional)</span>}
      </Label>

      <Input
        id={id}
        name={name}
        type={type}
        inputMode={inputMode}
        value={value}
        autoComplete={autoComplete}
        disabled={disabled}
        required={!optional}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={className}
        onChange={(event) => onChange(name, event.target.value)}
        onBlur={() => onBlur(name)}
      />

      <FieldError id={errorId}>{error}</FieldError>

      {!error && (warning || hint) && (
        <FieldHint id={hintId} className={warning ? "text-warn" : undefined}>
          {warning ?? hint}
        </FieldHint>
      )}
    </Field>
  );
}

function FormatChoice({
  id,
  format,
  checked,
  count,
  amount,
  disabled,
  onSelect,
}: {
  id: string;
  format: OrderFormat;
  checked: boolean;
  count: number;
  amount: number;
  disabled?: boolean;
  onSelect: (format: OrderFormat) => void;
}) {
  const Icon = format === "DIGITAL" ? BookOpen : Package;

  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-md border p-3.5 transition-colors duration-150",
        checked
          ? "border-line-brass bg-brass-400/[0.07]"
          : "border-line-strong hover:border-white/20 hover:bg-white/[0.03]",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <input
        id={id}
        type="radio"
        name="payFor"
        value={format}
        checked={checked}
        disabled={disabled}
        onChange={() => onSelect(format)}
        className="mt-1 size-4 shrink-0 accent-brass-400"
      />
      <span className="min-w-0">
        <span
          className={cn(
            "flex items-center gap-1.5 text-[0.9375rem] font-medium",
            checked ? "text-brass-200" : "text-fg",
          )}
        >
          <Icon className="size-3.5 shrink-0" aria-hidden />
          {formatLabel(format)}
          {count === 1 ? "" : "s"}
        </span>
        <span className="mt-1 block text-xs text-fg-muted tnum">
          {count} {count === 1 ? "item" : "items"} · {formatPrice(amount)}
        </span>
      </span>
    </label>
  );
}
