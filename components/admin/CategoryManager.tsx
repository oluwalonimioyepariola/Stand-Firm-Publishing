"use client";
import { useRef, useState } from "react";
import { Pencil, X, Trash2, Check } from "lucide-react";
import { useRouter } from "next/navigation";
type Category = { id: string; name: string; count: number };
export function CategoryManager({ onChange }: { onChange?: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null),
    router = useRouter();
  const [list, setList] = useState<Category[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [editing, edit] = useState(""),
    [removing, remove] = useState(""),
    [value, setValue] = useState(""),
    [target, setTarget] = useState("");
  function reset() {
    edit("");
    remove("");
    setTarget("");
    setValue("");
    setError("");
  }
  async function sync(data?: object) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (data) {
        const response = await fetch("/api/admin/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (!response.ok)
          throw Error(
            (await response.json()).error || "Could not save the category.",
          );
        reset();
        onChange?.();
        router.refresh();
      }
      const res = await fetch("/api/admin/categories", { cache: "no-store" });
      if (!res.ok)
        throw Error("Could not load categories. Check your session.");
      setList((await res.json()).categories);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load categories.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="cat-launch"
        onClick={() => {
          reset();
          dialog.current?.showModal();
          void sync();
        }}
      >
        <Pencil size={15} />
        {onChange ? "Manage categories" : "Categories"}
      </button>
      <dialog
        ref={dialog}
        className="cat-panel"
        aria-label="Manage categories"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <header>
            <h2>Categories</h2>
            <button
              type="button"
              aria-label="Close categories"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </header>
          <fieldset disabled={busy}>
            <div className="cat-create">
              <input
                aria-label="Category name"
                autoFocus
                maxLength={80}
                placeholder="Category name"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.parentElement
                      ?.querySelector("button")
                      ?.click();
                  }
                }}
              />
              <button
                type="button"
                disabled={!value.trim()}
                onClick={() =>
                  sync(
                    editing
                      ? {
                          action: "rename",
                          id: editing,
                          previous: list.find((x) => x.id === editing)?.name,
                          name: value,
                        }
                      : { action: "add", name: value },
                  )
                }
              >
                {editing ? "Rename" : "Add"}
              </button>
              {editing && (
                <button type="button" onClick={reset}>
                  Cancel
                </button>
              )}
            </div>
            {list.map((c) => (
              <div key={c.id} className="cat-item">
                <div>
                  <span>
                    {c.name} ({c.count})
                  </span>
                  <button
                    type="button"
                    aria-label={"Rename " + c.name}
                    onClick={() => {
                      reset();
                      edit(c.id);
                      setValue(c.name);
                      dialog.current?.querySelector("input")?.focus();
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label={"Remove " + c.name}
                    onClick={() => {
                      reset();
                      remove(c.id);
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                {removing === c.id && (
                  <>
                    <p>Remove this category and move {c.count} books?</p>
                    <div>
                      <select
                        aria-label="Move books to"
                        value={target}
                        onChange={(e) => setTarget(e.target.value)}
                      >
                        <option value="">Uncategorised</option>
                        {list
                          .filter((x) => x.id !== c.id)
                          .map((x) => (
                            <option key={x.id}>{x.name}</option>
                          ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          sync({
                            action: "remove",
                            id: c.id,
                            count: c.count,
                            previous: c.name,
                            target,
                          })
                        }
                      >
                        <Check size={15} />
                        Remove
                      </button>
                      <button type="button" onClick={reset}>
                        Cancel
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </fieldset>
          {busy && <p role="status">Updating…</p>}
          {error && (
            <p role="alert">
              {error}{" "}
              <button type="button" onClick={() => sync()}>
                Reload
              </button>
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
