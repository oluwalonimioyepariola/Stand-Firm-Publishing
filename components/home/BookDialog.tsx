import { useLayoutEffect, useRef } from "react";
import { Cover, Details, type Title } from "./Book";

export type Selection = { book: Title; source: HTMLButtonElement };
export function BookDialog({
  selection,
  onDismiss,
}: {
  selection: Selection;
  onDismiss: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const dismiss = useRef(() => {});
  const { source, book } = selection;
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const pages = dialog.querySelector<HTMLElement>(".pages")!;
    const portrait = dialog.querySelector<HTMLElement>(".portrait")!;
    const moving = dialog.querySelector<HTMLElement>(".moving")!;
    const veil = dialog.querySelector<HTMLElement>(".veil")!;
    const sheet = dialog.querySelector<HTMLElement>(".sheet")!;
    const original = source.querySelector<HTMLElement>(".book")!;
    const shelf = source.classList.contains("pick");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    dialog.showModal();
    let closing = false;
    let flight: Animation | undefined;
    function finish() {
      moving.hidden = true;
      portrait.style.visibility = "visible";
      dialog.classList.remove("in-flight");
      if (closing) {
        dialog.close();
        onDismiss();
      }
    }
    // Always start from the current on-screen rectangle, including when
    // Escape or rotation interrupts a flight or the reader scrolled down.
    function fly() {
      const from = (
        !moving.hidden ? moving : closing ? portrait : original
      ).getBoundingClientRect();
      if (flight) {
        flight.onfinish = null;
        flight.cancel();
      }
      source.classList.toggle("away", shelf);
      if (!shelf || reduce.matches) {
        finish();
        return;
      }
      const to = (closing ? source : portrait).getBoundingClientRect();
      // Bring a portrait scrolled off the panel back from the panel edge.
      const bounds = pages.getBoundingClientRect();
      if (closing && moving.hidden)
        from.y = Math.max(from.y, bounds.top - from.height * 0.45);
      portrait.style.visibility = "hidden";
      dialog.classList.add("in-flight");
      moving.hidden = false;
      moving.style.width = to.width + "px";
      const pose = (r: DOMRect, angle: number) =>
        `translate3d(${r.left + r.width / 2}px,${r.top + r.height / 2}px,0) translate(-50%,-50%) scale(${r.width / to.width}) perspective(1100px) rotateY(${angle}deg)`;
      flight = moving.animate(
        [
          { transform: pose(from, closing ? 18 : 0) },
          { transform: pose(to, closing ? 10 : 18) },
        ],
        {
          duration: closing ? 420 : 540,
          easing: "cubic-bezier(.21,.76,.24,1)",
          fill: "both",
        },
      );
      flight.onfinish = finish;
    }
    function fade() {
      for (const el of [veil, sheet])
        el.animate(
          [
            { opacity: closing ? getComputedStyle(el).opacity : 0 },
            { opacity: closing ? 0 : 1 },
          ],
          { duration: reduce.matches ? 0 : 300, fill: "both" },
        );
    }
    dismiss.current = () => {
      if (closing) return;
      closing = true;
      fade();
      fly();
    };
    function resize() {
      if (!moving.hidden) fly();
    }
    pages.scrollTop = 0;
    fade();
    fly();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      flight?.cancel();
      source.classList.remove("away");
      dialog.close();
      source.focus({ preventScroll: true });
    };
  }, [source, onDismiss]);
  return (
    <dialog
      ref={ref}
      aria-labelledby="book-title"
      onCancel={(e) => {
        e.preventDefault();
        dismiss.current();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss.current();
      }}
    >
      <div className="veil" onClick={() => dismiss.current()} />
      <div className="sheet">
        <button
          className="close"
          aria-label="Close book details"
          onClick={() => dismiss.current()}
        >
          ×
        </button>
        <div className="pages">
          <article>
            <div className="portrait">
              <Cover book={book} eager />
            </div>
            <Details book={book} modal />
          </article>
        </div>
      </div>
      <div className="moving" hidden aria-hidden="true">
        <Cover book={book} eager />
      </div>
    </dialog>
  );
}
