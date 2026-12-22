"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";

/** Admin and auth screens own their full viewport — no marketing chrome. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const bookPage = /^\/books\/(?!new-releases\/?$)[^/]+\/?$/.test(pathname);
  const bare = pathname.startsWith("/admin") || pathname.startsWith("/auth");

  if (bare) {
    return (
      <>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-brass-400 focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-[#14161d]"
        >
          Skip to content
        </a>
        <div id="main">{children}</div>
      </>
    );
  }

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-brass-400 focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-[#14161d]"
      >
        Skip to content
      </a>
      <Navbar bookPage={bookPage} />
      <main id="main" className={bookPage ? "min-h-[60vh] bg-[#061124]" : "min-h-[60vh]"}>
        {children}
      </main>
      {bookPage ? (
        <footer className="border-t border-[#a6c6ed30] bg-[#061124] text-sm text-[#a7b8ce]">
          <div className="mx-auto flex min-h-[98px] w-[89%] max-w-[1180px] flex-wrap items-center justify-between gap-4 py-5">
            <span>Stand Firm Publishing</span>
            <nav aria-label="Footer" className="flex gap-6 text-[#d3dce9] [&_a:hover]:text-[#efc579]">
              <Link href="/contact">Contact</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
            </nav>
          </div>
        </footer>
      ) : <Footer />}
      <CartDrawer />
    </>
  );
}
