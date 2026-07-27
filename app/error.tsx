"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep the detail in the server/browser log, never on the page.
    console.error(error);
  }, [error]);

  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow-muted">Something went wrong</p>

      <h1 className="display-2 mt-5 max-w-[26ch]">This page didn&apos;t load</h1>

      <p className="lede mt-5 max-w-[48ch]">
        Sorry — that&apos;s on us, not on you. Trying again usually clears it. If it
        keeps happening, tell us and we&apos;ll look into it.
      </p>

      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Button size="lg" onClick={reset}>
          <RotateCcw className="size-4" />
          Try again
        </Button>
        <Button variant="outline" size="lg" asChild>
          <Link href="/">Back to home</Link>
        </Button>
      </div>

      <p className="mt-8 text-xs text-fg-subtle">
        Still stuck?{" "}
        <Link
          href="/contact"
          className="focus-brass rounded-sm text-fg-muted underline underline-offset-4 hover:text-fg"
        >
          Contact us
        </Link>
        {error.digest ? (
          <>
            {" "}
            and quote reference <span className="tnum">{error.digest}</span>.
          </>
        ) : (
          "."
        )}
      </p>
    </div>
  );
}
