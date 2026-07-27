import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MissionPaper() {
  return (
    <section className="bg-paper-50 text-paper-ink">
      <div className="container-page section">
        <div className="grid gap-12 lg:grid-cols-[1fr_0.9fr] lg:items-center lg:gap-20">
          <div>
            <p className="font-sans text-[0.6875rem] font-semibold tracking-[0.16em] text-[#8a6d2f] uppercase">
              Why we exist
            </p>

            <blockquote className="mt-6">
              <p className="font-serif text-[clamp(1.6rem,3.4vw,2.5rem)] leading-[1.18] font-normal tracking-[-0.015em] text-[#14161d]">
                &ldquo;Therefore, my beloved brethren, be steadfast, immovable, always
                abounding in the work of the Lord.&rdquo;
              </p>
              <footer className="mt-5 font-sans text-[0.75rem] font-semibold tracking-[0.16em] text-[#6b6659] uppercase">
                1 Corinthians 15:58
              </footer>
            </blockquote>
          </div>

          <div className="max-w-md">
            <p className="text-[1.0625rem] leading-[1.7] text-[#33353d]">
              We publish for the believer who wants more than encouragement — who wants
              footing. Every manuscript is tested against Scripture, edited for clarity,
              and written to be applied on a Monday.
            </p>
            <p className="mt-5 text-[1.0625rem] leading-[1.7] text-[#33353d]">
              We measure our work not in units sold, but in believers who came through a
              hard season without being moved.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="paper" size="lg" asChild className="bg-[#14161d] text-paper-50 hover:bg-[#292c36]">
                <Link href="/missions">
                  Read our mission
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                asChild
                className="border-[#14161d]/20 text-[#14161d] hover:border-[#14161d]/40 hover:bg-[#14161d]/5"
              >
                <Link href="/about">About the author</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
