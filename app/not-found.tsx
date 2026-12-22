import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow-muted">Not found</p>

      <h1 className="display-2 mt-5 max-w-[24ch]">Page not found</h1>

      <p className="lede mt-5 max-w-[46ch]">
        The page you asked for isn&apos;t here — it may have moved, or the link may have
        been mistyped.
      </p>

      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Button size="lg" asChild>
          <Link href="/books">Browse the Catalogue</Link>
        </Button>
        <Button variant="outline" size="lg" asChild>
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    </div>
  );
}
