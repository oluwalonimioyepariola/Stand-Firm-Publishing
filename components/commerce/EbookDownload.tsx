"use client";

import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EbookDownload({
  itemId,
  title,
  autoOrderId,
}: {
  itemId: string;
  title: string;
  autoOrderId?: string;
}) {
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const download = useCallback(async () => {
    setState("loading");
    try {
      const response = await fetch("/api/ebooks/" + encodeURIComponent(itemId));
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      // UploadThing keys often have no extension. Check the actual file header.
      const header = await blob.slice(0, 64).text();
      const extension = header.startsWith("%PDF-")
        ? "pdf"
        : header.startsWith("PK") && header.includes("application/epub+zip")
          ? "epub"
          : null;
      if (!extension) throw new Error();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download =
        response.headers.get("content-disposition")?.split('"')[1] ||
        "book." + extension;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      setState("idle");
    } catch {
      setState("error");
    }
  }, [itemId]);

  useEffect(() => {
    if (!autoOrderId) return;
    const timer = window.setTimeout(() => {
      try {
        if (sessionStorage.getItem("sfp-download") !== autoOrderId) return;
        sessionStorage.removeItem("sfp-download");
      } catch {
        return;
      }
      void download();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [autoOrderId, download]);

  return (
    <div>
      <Button
        onClick={download}
        disabled={state === "loading"}
        className="max-w-full"
      >
        <Download aria-hidden />
        <span className="truncate">
          {state === "loading" ? "Downloading…" : "Download " + title}
        </span>
      </Button>
      {state === "error" && (
        <p role="alert" className="mt-2 text-sm">
          Download failed. Please try again.
        </p>
      )}
    </div>
  );
}
