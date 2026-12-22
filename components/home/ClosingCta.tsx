import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ClosingCta() {
  return (
    <section className="section-tight">
      <div className="container-page">
        <div className="flex flex-col items-start gap-7 md:flex-row md:items-center md:justify-between">
          <div className="max-w-lg">
            <h2 className="display-3">Start with one book.</h2>
            <p className="mt-3 text-[0.9375rem] leading-relaxed text-fg-muted">
              Paperback posted across the UK, or read the ebook tonight.
            </p>
          </div>
          <Button size="lg" asChild>
            <Link href="/books">
              Browse the Catalogue
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
