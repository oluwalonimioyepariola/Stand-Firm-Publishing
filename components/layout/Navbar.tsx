"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
  SheetTitle,
  SheetClose,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useCart } from "@/components/cart/CartProvider";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/books", label: "Books" },
  { href: "/books/new-releases", label: "New Releases" },
  { href: "/missions", label: "Missions" },
  { href: "/about", label: "About" },
];

export function Navbar({ bookPage = false }: { bookPage?: boolean }) {
  const pathname = usePathname() || "/";
  const { data: session } = useSession();
  const { itemCount, setCartOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const bar = useRef<HTMLElement>(null);
  const [section, setSection] = useState("/");
  const home = pathname === "/";
  const links = NAV.map((item) =>
    home && item.href === "/books/new-releases"
      ? { ...item, href: "#new" }
      : item,
  );
  useEffect(() => {
    function update() {
      setScrolled(window.scrollY > 22);
      const total = document.documentElement.scrollHeight - innerHeight;
      bar.current?.style.setProperty(
        "--read",
        String(total > 0 ? Math.min(1, scrollY / total) : 0),
      );
      if (home) {
        const shelf = document.getElementById("shelf"),
          releases = document.getElementById("new");
        setSection(
          shelf && shelf.getBoundingClientRect().top < innerHeight * 0.5
            ? "/books"
            : releases &&
                releases.getBoundingClientRect().top < innerHeight * 0.35
              ? "#new"
              : "/",
        );
      }
    }
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [home]);

  const isActive = (href: string) =>
    home
      ? section === href
      : bookPage && href === "/books"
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
      ref={bar}
      className={cn(
        "publisher-bar sticky top-0 z-40",
        home && "home-bar",
        scrolled && "scrolled",
      )}
    >
      <div className="mx-auto flex h-full w-[92%] items-center justify-between gap-2">
        <Logo />

        {/* Desktop nav */}
        <nav aria-label="Main" className="hidden items-center lg:flex xl:gap-2">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "focus-brass relative rounded-md px-3.5 py-2 text-[0.875rem] font-medium transition-colors duration-150",
                isActive(item.href)
                  ? "text-[#ffce80]"
                  : "text-[#fff8e9] hover:text-[#ffce80]",
              )}
            >
              {item.label}
              {isActive(item.href) && (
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
                    My Orders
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
                      Admin Dashboard
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => signOut()}
                >
                  <LogOut />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/auth/signin">
                  <UserIcon size={16} />
                  Sign In
                </Link>
              </Button>
              <Button
                size="sm"
                asChild
                className="hidden lg:inline-flex h-10 border border-[#ffce8099] bg-transparent px-4 text-[#ffce80] hover:bg-[#ffce801a]"
              >
                <Link href="/auth/signup">Create Account</Link>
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
            <SheetContent
              aria-describedby={undefined}
              side="right"
              className="max-w-[19rem]"
            >
              <div className="border-b border-line px-5 py-5">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <Logo size="sm" />
              </div>
              <nav aria-label="Mobile" className="flex flex-col px-2 py-3">
                {links.map((item) => (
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
                        <Link href="/orders">My Orders</Link>
                      </Button>
                    </SheetClose>
                    {session.user.isAdmin && (
                      <SheetClose asChild>
                        <Button variant="ghost" className="w-full" asChild>
                          <Link href="/admin">Admin Dashboard</Link>
                        </Button>
                      </SheetClose>
                    )}
                    <Button
                      variant="ghost"
                      className="w-full"
                      onClick={() => signOut()}
                    >
                      Sign Out
                    </Button>
                  </>
                ) : (
                  <>
                    <SheetClose asChild>
                      <Button className="w-full" asChild>
                        <Link href="/auth/signup">Create Account</Link>
                      </Button>
                    </SheetClose>
                    <SheetClose asChild>
                      <Button variant="outline" className="w-full" asChild>
                        <Link href="/auth/signin">Sign In</Link>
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
