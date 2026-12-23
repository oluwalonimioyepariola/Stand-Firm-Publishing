"use client";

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
      <main id="main" className="public-content min-h-[60vh]">
        {children}
      </main>
      <Footer />
      <CartDrawer />
    </>
  );
}
