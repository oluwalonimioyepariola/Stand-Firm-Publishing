"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Pencil, X } from "lucide-react";
import { CoverThumb } from "./CoverThumb";
import type { PerformanceData } from "@/lib/analytics";
import { formatPrice } from "@/lib/utils";
import s from "./Overview.module.css";

type Props = { bookId: string; onClose: () => void };
export function BookPerformance({ bookId, onClose }: Props) {
  const search = useSearchParams();
  const query = new URLSearchParams({ bookId });
  for (const key of ["range", "from", "to"])
    if (search.get(key)) query.set(key, search.get(key)!);
  const url = "/api/admin/performance?" + query;
  return <Panel key={url} url={url} onClose={onClose} />;
}

function Panel({ url, onClose }: { url: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [attempt, retry] = useState(0);
  const [data, setData] = useState<PerformanceData>();
  const [error, setError] = useState("");
  useEffect(() => {
    const element = dialog.current!;
    const trigger = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (trigger instanceof HTMLElement)
        trigger.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (response.redirected || [401, 403].includes(response.status))
          throw Error(
            "Your session needs administrator access. Sign in again.",
          );
        if (!response.ok)
          throw Error(
            response.status === 404
              ? "This book is unavailable."
              : "Couldn’t load performance.",
          );
        const result = await response.json();
        if (!controller.signal.aborted) setData(result);
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setError(reason.message);
      });
    return () => controller.abort();
  }, [url, attempt]);
  return (
    <dialog
      ref={dialog}
      className={s.modal}
      aria-labelledby="performance-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={s.stack}>
        <header className={s.row}>
          <h2 id="performance-title">Book Performance</h2>
          <button
            type="button"
            aria-label="Close performance"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>
        {data ? (
          <Details data={data} />
        ) : error ? (
          <div role="alert">
            {error}{" "}
            <button
              type="button"
              onClick={() => {
                setError("");
                retry((n) => n + 1);
              }}
            >
              Retry
            </button>
          </div>
        ) : (
          <p role="status">Loading performance…</p>
        )}
      </div>
    </dialog>
  );
}

function Details({ data: d }: { data: PerformanceData }) {
  const { book: b } = d;
  const rows = [
    ["Paid sales", d.sales],
    ["Revenue", formatPrice(d.revenue)],
    ["Paid units", d.units],
    ["Paperback units", null],
    ["Hardback units", null],
    ["Print · edition unknown", d.physical],
    ["Digital downloads", d.downloads],
    ["E-books delivered", d.delivered],
    ["Purchase-link clicks", d.activations],
  ] as const;
  return (
    <>
      <div className={s.title}>
        <CoverThumb {...b} width="w-20" />
        <div>
          <h3>{b.title}</h3>
          <p>{b.author}</p>
          <small>{d.label}</small>
        </div>
      </div>
      <dl className={s.figures}>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value ?? "Unavailable"}</dd>
          </div>
        ))}
      </dl>
      <small>
        Paid sales count orders containing paid copies. Revenue uses the
        original line prices. Print orders have no recorded binding. Delivered
        counts digital units on delivered orders. Delivery emails covered{" "}
        {d.emailed} units.
      </small>
      <details>
        <summary>Purchase-link clicks by provider</summary>
        {d.clicks.map((c) => (
          <div className={s.row} key={c.label}>
            {c.label}
            <b>{d.clickStart ? c.count : "Unavailable"}</b>
          </div>
        ))}
      </details>
      <small>
        Downloads count authorised EPUB responses. Clicks count activations of
        purchase links. External sales are unknown. First site records · EPUB{" "}
        {d.downloadStart ?? "unavailable"} · clicks{" "}
        {d.clickStart ?? "unavailable"}. Earlier history is unavailable.
      </small>
      <div className={s.row}>
        {b.visibility !== "deleted" ? (
          <Link
            href={"/admin/books/" + encodeURIComponent(b.id) + "/preview"}
            target="_blank"
          >
            <BookOpen size={16} /> Preview
          </Link>
        ) : (
          <details>
            <summary>Preview</summary>
            <p>{b.description}</p>
          </details>
        )}
        {b.visibility !== "deleted" && (
          <Link
            className={s.gold}
            href={"/admin/books/" + encodeURIComponent(b.id) + "/edit"}
          >
            <Pencil size={16} /> Edit book
          </Link>
        )}
      </div>
    </>
  );
}
