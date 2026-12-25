"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import Link from "next/link";
import { Loader2, Mail, Send, Upload } from "lucide-react";

import {
  mediumDate,
  ORDER_STATUSES,
  ORDER_STATUS_LABEL,
  type AdminOrderDetail,
} from "@/components/admin/metrics";
import { Button } from "@/components/ui/button";
import { Field, FieldHint } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/ToastProvider";
import { cn } from "@/lib/utils";

/**
 * Admin actions for one order. Both actions go to the existing
 * `/api/admin/orders/[id]` route, which is what emails the customer.
 */
export function OrderControls({
  order,
}: {
  order: Pick<
    AdminOrderDetail,
    | "id"
    | "status"
    | "format"
    | "updatedAt"
    | "trackingNumber"
    | "adminComment"
    | "customerEmail"
    | "digitalSentAt"
  > & {
    paid: boolean;
    items: { bookId: string; title: string; format: string; ready: boolean }[];
  };
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [trackingNumber, setTrackingNumber] = useState(
    order.trackingNumber ?? "",
  );
  const [adminComment, setAdminComment] = useState(order.adminComment ?? "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);

  const missingBooks = order.items
    .filter((item) => item.format === "DIGITAL" && !item.ready)
    .map((item) => ({ id: item.bookId, title: item.title }));
  const missingLinks = missingBooks.map((book) => book.title);

  const notifies = status === "PROCESSING" || status === "DELIVERED";
  const dirty =
    status !== order.status ||
    trackingNumber !== (order.trackingNumber ?? "") ||
    adminComment !== (order.adminComment ?? "");

  async function patch(body: Record<string, unknown>): Promise<boolean> {
    const response = await fetch(`/api/admin/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, updatedAt: order.updatedAt }),
    });

    const data = await response.json().catch(() => null);
    if (response.redirected || response.status === 403 || !data)
      throw new Error("Check your session and reload before retrying.");
    if (!response.ok) {
      if (data.error) throw new Error(data.error);
      return false;
    }

    if (data.warning) throw new Error(data.warning);
    return true;
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || sending || !dirty) return;
    if (
      status === "CANCELLED" &&
      order.status !== status &&
      !window.confirm("Cancel this order? This does not issue a refund.")
    )
      return;
    setMessage("");
    setSaving(true);
    try {
      const ok = await patch({
        status,
        adminComment: adminComment.trim() || null,
        trackingNumber: trackingNumber.trim() || null,
      });
      if (!ok) throw new Error("The order could not be updated.");
      toast(
        notifies
          ? "Order updated and the customer was emailed."
          : "Order updated.",
        "success",
      );
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please retry.");
      toast(
        error instanceof Error
          ? error.message
          : "The order could not be updated.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSendDownloads() {
    if (saving || sending || dirty) return;
    setMessage("");
    setSending(true);
    try {
      const ok = await patch({ sendDigital: true });
      if (!ok) throw new Error("The download links could not be sent.");
      toast("Download links emailed. Order marked delivered.", "success");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please retry.");
      toast(
        error instanceof Error
          ? error.message
          : "The download links could not be sent.",
        "error",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-5">
      {message && (
        <div role="alert">
          {message}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => router.refresh()}
          >
            Reload order
          </button>
        </div>
      )}
      <Field>
        <Label htmlFor="order-status-control">Status</Label>
        <Select
          id="order-status-control"
          value={status}
          onChange={(event) => setStatus(event.target.value as OrderStatus)}
          disabled={saving || sending}
        >
          {ORDER_STATUSES.map((option) => (
            <option key={option} value={option}>
              {ORDER_STATUS_LABEL[option]}
            </option>
          ))}
        </Select>
        <FieldHint>
          {notifies
            ? "Saving will email the customer this status and your message."
            : "Pending and cancelled changes are saved without an email."}
        </FieldHint>
      </Field>

      {order.format === "PHYSICAL" && (
        <Field>
          <Label htmlFor="order-tracking">Tracking number</Label>
          <Input
            id="order-tracking"
            value={trackingNumber}
            onChange={(event) => setTrackingNumber(event.target.value)}
            placeholder="RM123456789GB"
            disabled={saving || sending}
          />
          <FieldHint>Royal Mail, DPD or Evri reference.</FieldHint>
        </Field>
      )}

      <Field>
        <Label htmlFor="order-comment">Message to the customer</Label>
        <Textarea
          id="order-comment"
          value={adminComment}
          onChange={(event) => setAdminComment(event.target.value)}
          placeholder="Your order goes out on Tuesday by Royal Mail."
          disabled={saving || sending}
        />
        <FieldHint>
          Shown on the customer&apos;s order page and included in the email.
        </FieldHint>
      </Field>

      <div className="border-t border-line pt-5">
        {/* Say what the button does before it is pressed — this sends real mail. */}
        <p
          className={cn(
            "mb-3 flex items-start gap-2 text-[0.8125rem] leading-relaxed",
            notifies && dirty ? "text-warn" : "text-fg-subtle",
          )}
        >
          <Mail className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {notifies ? (
            <span>
              Saving emails{" "}
              <span className="text-fg">{order.customerEmail}</span> a{" "}
              {ORDER_STATUS_LABEL[status].toLowerCase()} notice, including the
              message above.
            </span>
          ) : (
            <span>
              No email is sent for {ORDER_STATUS_LABEL[status].toLowerCase()}{" "}
              orders — the change is saved quietly.
            </span>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={saving || sending || !dirty}>
            {saving && (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            )}
            {saving
              ? "Saving…"
              : notifies
                ? "Save and Notify Customer"
                : "Save Order"}
          </Button>

          {!dirty && !saving && (
            <span className="text-[0.8125rem] text-fg-subtle">
              No unsaved changes.
            </span>
          )}
        </div>
      </div>

      {order.format === "DIGITAL" && (
        <div className="border-t border-line pt-5">
          <p className="text-[0.8125rem] font-medium text-fg">
            Digital delivery
          </p>

          {order.digitalSentAt ? (
            <p className="mt-1.5 text-[0.8125rem] text-fg-muted">
              Download links emailed {mediumDate(order.digitalSentAt)}.
            </p>
          ) : !order.paid || order.status === "CANCELLED" ? (
            <p>Delivery requires an active order with confirmed payment.</p>
          ) : missingLinks.length > 0 ? (
            <>
              <p className="mt-1.5 text-[0.8125rem] text-warn">
                Not yet sent — no download link on{" "}
                {missingLinks.map((title) => title).join(", ")}.
              </p>
              <p className="mt-1.5 text-[0.8125rem] text-fg-subtle">
                Add the file on the book record, then send from here. Nothing
                has been emailed to the customer.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {missingBooks.map((book) => (
                  <Button
                    key={book.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    asChild
                  >
                    <Link href={`/admin/books/${book.id}/edit`}>
                      <Upload className="size-3.5" aria-hidden="true" />
                      Add link to {book.title}
                    </Link>
                  </Button>
                ))}
              </div>
            </>
          ) : (
            <>
              <p className="mt-1.5 text-[0.8125rem] text-fg-muted">
                Every title has a download link. Sending emails the customer and
                marks the order delivered.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                disabled={sending || saving || dirty}
                onClick={() => void handleSendDownloads()}
              >
                {sending ? (
                  <Loader2
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Send className="size-3.5" aria-hidden="true" />
                )}
                {sending ? "Sending…" : "Send download links"}
              </Button>
            </>
          )}
        </div>
      )}
    </form>
  );
}
