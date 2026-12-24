"use client";
import { useSession } from "next-auth/react";
import { useRef, useState, useEffect, type FormEvent } from "react";
import { ArrowLeft, Download } from "lucide-react";
import type { Title } from "@/components/home/Book";
export function EbookStep({
  book,
  onBack,
}: {
  book: Title;
  onBack: () => void;
}) {
  const { data, status } = useSession();
  const [error, fail] = useState("");
  const [downloaded, done] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const back = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    back.current?.focus({ preventScroll: true });
    back.current?.parentElement?.scrollTo(0, 0);
  }, []);
  useEffect(() => () => pending.current?.abort(), []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !book.epubReady) return;
    const url = new URL(location.href);
    url.searchParams.set("book", book.id);
    url.searchParams.set("step", "ebook");
    url.searchParams.set("offset", String(Math.round(scrollY)));
    const signIn =
      "/auth/signin?callbackUrl=" +
      encodeURIComponent(url.pathname + url.search);
    if (!data?.user?.email) {
      location.assign(signIn);
      return;
    }
    fail("");
    setBusy(true);
    const task = new AbortController();
    pending.current = task;
    try {
      const response = await fetch("/api/ebooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: task.signal,
        body: JSON.stringify({ download: book.id, email: data.user.email }),
      });
      if (response.status === 401) {
        location.assign(signIn);
        return;
      }
      if (!response.ok) {
        fail((await response.json()).error || "Please try again.");
        return;
      }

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
    } catch {
      if (!task.signal.aborted) fail("Couldn’t connect. Please try again.");
    } finally {
      pending.current = null;
      setBusy(false);
    }
  }
  return (
    <div className="checkout-step">
      <button className="card-back" ref={back} disabled={busy} onClick={onBack}>
        <ArrowLeft size={16} /> Back
      </button>
      <form onSubmit={submit}>
        <h4>Free E-Book</h4>
        {data?.user?.email && <p>{data.user.email}</p>}
        {error && <p role="alert">{error}</p>}
        <button
          className="card-action"
          disabled={!book.epubReady || busy || status === "loading"}
        >
          {busy
            ? "Please wait…"
            : downloaded
              ? "Download again"
              : data?.user
                ? "Get E-Book"
                : "Sign in to download"}
          <Download />
        </button>
      </form>
    </div>
  );
}
