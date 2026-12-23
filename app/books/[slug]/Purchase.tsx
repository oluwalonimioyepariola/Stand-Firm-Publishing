"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { BookMarked, ChevronUp, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import s from "./book.module.css";

const magnetic = {
  onPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (
      e.pointerType !== "mouse" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const button = e.currentTarget;
    const rect = button.getBoundingClientRect();
    button.style.setProperty(
      "--x",
      4 * Math.tanh((e.clientX - rect.left - rect.width / 2) / 68) + "px",
    );
    button.style.setProperty(
      "--y",
      3 * Math.tanh((e.clientY - rect.top - rect.height / 2) / 32) + "px",
    );
  },
  onPointerLeave(e: React.PointerEvent<HTMLElement>) {
    e.currentTarget.style.removeProperty("--x");
    e.currentTarget.style.removeProperty("--y");
  },
};

export function Purchase({
  bookId,
  title,
  printLink,
  hasDigital,
  digitalLabel,
}: {
  bookId: string;
  title: string;
  printLink: string | null;
  hasDigital: boolean;
  digitalLabel: string;
}) {
  const { status } = useSession();
  const router = useRouter();
  const slot = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const enabled = hasDigital || !!printLink;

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

  async function requestEbook() {
    if (sending) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/ebooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId }),
      });
      if (response.status === 401) {
        router.push(
          "/auth/signin?callbackUrl=" +
            encodeURIComponent(window.location.pathname),
        );
        return;
      }
      if (!response.ok) throw new Error();
      const { orderId } = await response.json();
      router.push("/orders/" + orderId);
    } catch {
      setError("Couldn’t request this ebook. Please try again.");
      setSending(false);
    }
  }

  const choices = [
    {
      label: hasDigital ? "Free " + digitalLabel : digitalLabel,
      icon: <Download size={20} />,
      name: digitalLabel,
      format: hasDigital ? ("DIGITAL" as const) : null,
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
      label: "Paperback",
      icon: <BookMarked size={22} />,
      name: "Print",
      format: printLink ? ("PHYSICAL" as const) : null,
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
            {hasDigital ? <Download size={20} /> : <BookMarked size={20} />}
            {enabled ? "Get the Book!" : "Currently unavailable"}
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
                  {choice === "PHYSICAL" && printLink ? (
                    <a
                      {...magnetic}
                      className={s.edition}
                      href={printLink}
                      aria-label="Paperback on Mixam"
                    >
                      {icon}
                      {name}
                    </a>
                  ) : (
                    <button
                      {...magnetic}
                      className={choice ? s.edition : undefined}
                      disabled={!choice}
                      aria-label={choice ? label : label + " unavailable"}
                      onClick={() => {
                        setOpen(false);
                        setDialogOpen(true);
                      }}
                    >
                      {icon}
                      {choice && name}
                    </button>
                  )}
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
          <DialogTitle className="pr-8">{title}</DialogTitle>
          <DialogDescription className="my-4">
            Free {digitalLabel} · Delivered by email
          </DialogDescription>
          {error && (
            <p role="alert" className="mb-3 text-bad">
              {error}
            </p>
          )}
          <Button
            className="w-full"
            disabled={sending || status === "loading"}
            onClick={requestEbook}
          >
            {sending
              ? "Requesting…"
              : status === "unauthenticated"
                ? "Sign In to Get the Ebook"
                : "Email Me the Ebook"}
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
