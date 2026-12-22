"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import {
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  LayoutDashboard,
  User as UserIcon,
} from "lucide-react";

import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useCart } from "@/components/cart/CartProvider";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/books", label: "Books" },
  { href: "/books/new-releases", label: "New releases" },
  { href: "/missions", label: "Missions" },
  { href: "/about", label: "About" },
];

export function Navbar({ bookPage = false }: { bookPage?: boolean }) {
  const pathname = usePathname() || "/";
  const { data: session } = useSession();
  const { itemCount, setCartOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (href: string) =>
    bookPage && href === "/books"
      ? true
      : href === "/" || href === "/books"
        ? pathname === href
        : pathname.startsWith(href);

  const initials =
    session?.user?.name
      ?.split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("") ||
    session?.user?.email?.[0]?.toUpperCase() ||
    "?";

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-colors duration-300",
        bookPage
          ? "relative border-b border-[#a6c6ed30] bg-[#040e20]"
          : scrolled
            ? "border-b border-line bg-ink-900/88 backdrop-blur-xl supports-[backdrop-filter]:bg-ink-900/72"
            : "border-b border-transparent bg-transparent",
      )}
    >
      <div
        className={
          bookPage
            ? "mx-auto flex w-[89%] max-w-[1180px] min-h-[70px] min-[761px]:min-h-[86px] items-center justify-between gap-2"
            : "container-page flex h-16 items-center justify-between gap-2 sm:gap-6 md:h-[4.5rem]"
        }
      >
        {bookPage ? (
          <Link
            href="/"
            aria-label="Stand Firm Publishing — home"
            className="flex shrink-0 items-center gap-[7px] mix-blend-lighten [filter:brightness(.91)_contrast(1.18)] max-[760px]:[zoom:.84] max-[360px]:[zoom:.7]"
          >
            <span className="h-[51px] w-[82px] bg-[url(/book-logo.webp)] bg-size-[82px] bg-position-[center_-1px] bg-no-repeat" />
            <span className="h-[50px] w-[123px] bg-[url(/book-logo.webp)] bg-size-[150px] bg-position-[center_-93px] bg-no-repeat" />
          </Link>
        ) : (
          <Logo
            size="default"
            priority
            className="max-[360px]:gap-1.5 max-[360px]:[&>img]:size-8"
          />
        )}

        {/* Desktop nav */}
        <nav
          aria-label="Main"
          className={cn(
            "hidden items-center gap-1 lg:flex",
            bookPage && "lg:gap-0 xl:gap-2",
          )}
        >
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "focus-brass relative rounded-md px-3.5 py-2 text-[0.875rem] font-medium transition-colors duration-150",
                bookPage
                  ? isActive(item.href)
                    ? "text-[#efc579]"
                    : "text-[#d3dce9] hover:text-[#efc579]"
                  : isActive(item.href)
                    ? "text-fg"
                    : "text-fg-muted hover:text-fg",
              )}
            >
              {item.label}
              {!bookPage && isActive(item.href) && (
                <span className="absolute inset-x-3.5 -bottom-px h-px bg-brass-400" />
              )}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          {/* Cart */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Basket${itemCount ? `, ${itemCount} item${itemCount === 1 ? "" : "s"}` : " (empty)"}`}
            className="focus-brass relative inline-flex size-10 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-white/5 hover:text-fg"
          >
            <ShoppingBag className="size-[1.15rem]" />
            {itemCount > 0 && (
              <span className="absolute top-1.5 right-1 flex min-w-4 items-center justify-center rounded-full bg-brass-400 px-1 text-[0.625rem] font-semibold text-[#14161d] tnum">
                {itemCount}
              </span>
            )}
          </button>

          {/* Account */}
          {session?.user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="focus-brass ml-0.5 inline-flex size-9 items-center justify-center rounded-full border border-line-strong bg-white/[0.04] text-[0.75rem] font-semibold text-brass-300 transition-colors hover:border-brass-400/40 hover:bg-brass-400/10"
                >
                  {initials}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  {session.user.name || session.user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/orders">
                    <Package />
                    My orders
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/account">
                    <UserIcon />
                    Account
                  </Link>
                </DropdownMenuItem>
                {session.user.isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin">
                      <LayoutDashboard />
                      Admin dashboard
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => signOut()}
                >
                  <LogOut />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/auth/signin">Sign in</Link>
              </Button>
              <Button
                size="sm"
                asChild
                className={cn(
                  "hidden lg:inline-flex",
                  bookPage &&
                    "h-10 border-[#efc57999] bg-linear-to-b from-[#17243b] to-[#0b1729] px-4 text-[#efc579] hover:brightness-125",
                )}
              >
                <Link href="/auth/signup">Create account</Link>
              </Button>
            </div>
          )}

          {/* Mobile menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open menu"
                className="focus-brass inline-flex size-10 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-white/5 hover:text-fg lg:hidden"
              >
                <Menu className="size-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="max-w-[19rem]">
              <div className="border-b border-line px-5 py-5">
                <Logo size="sm" />
              </div>
              <nav aria-label="Mobile" className="flex flex-col px-2 py-3">
                {NAV.map((item) => (
                  <SheetClose asChild key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "rounded-md px-3 py-3 font-serif text-lg transition-colors",
                        isActive(item.href)
                          ? "text-brass-300"
                          : "text-fg-muted hover:bg-white/5 hover:text-fg",
                      )}
                    >
                      {item.label}
                    </Link>
                  </SheetClose>
                ))}
              </nav>
              <div className="mt-auto space-y-2 border-t border-line px-4 py-5">
                {session?.user ? (
                  <>
                    <SheetClose asChild>
                      <Button variant="outline" className="w-full" asChild>
                        <Link href="/orders">My orders</Link>
                      </Button>
                    </SheetClose>
                    {session.user.isAdmin && (
                      <SheetClose asChild>
                        <Button variant="ghost" className="w-full" asChild>
                          <Link href="/admin">Admin dashboard</Link>
                        </Button>
                      </SheetClose>
                    )}
                    <Button
                      variant="ghost"
                      className="w-full"
                      onClick={() => signOut()}
                    >
                      Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <SheetClose asChild>
                      <Button className="w-full" asChild>
                        <Link href="/auth/signup">Create account</Link>
                      </Button>
                    </SheetClose>
                    <SheetClose asChild>
                      <Button variant="outline" className="w-full" asChild>
                        <Link href="/auth/signin">Sign in</Link>
                      </Button>
                    </SheetClose>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
