"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, useEffect } from "react";
import { signOut } from "next-auth/react";
import {
  BookOpen,
  PanelLeft,
  LayoutGrid,
  Package,
  CreditCard,
  Users,
  ExternalLink,
  LogOut,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";

const nav = [
  ["/admin", "Overview", LayoutGrid],
  ["/admin/books", "Books", BookOpen],
  ["/admin/orders", "Orders", Package],
  ["/admin/payments", "Payments", CreditCard],
  ["/admin/users", "Customers", Users],
] as const;
export function AdminShell({
  children,
  name,
}: {
  children: React.ReactNode;
  name: string;
}) {
  const path = usePathname();
  const [compact, toggle] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const active =
    nav.find(
      ([url]) =>
        url === path || (url !== "/admin" && path.startsWith(url + "/")),
    ) ?? nav[0];
  const sub =
    path === active[0]
      ? ""
      : path.endsWith("/edit")
        ? "Edit Book"
        : path.endsWith("/new")
          ? "Add Book"
          : path.endsWith("/preview")
            ? "Preview"
            : "Details";
  useEffect(() => {
    drawer.current?.close();
  }, [path]);
  useEffect(() => {
    const media = matchMedia("(min-width:901px)");
    function close() {
      drawer.current?.close();
    }
    media.addEventListener("change", close);
    return () => media.removeEventListener("change", close);
  }, []);
  const sidebar = (
    <div className="dash-rail">
      <div className="dash-logo">
        <Logo href="/admin" />
      </div>
      <div className="dash-caption">Workspace</div>
      <nav aria-label="Administration">
        {nav.map(([href, label, Icon]) => (
          <Link
            key={href}
            href={href}
            onClick={() => drawer.current?.close()}
            title={label}
            aria-label={label}
            aria-current={active[0] === href ? "page" : undefined}
          >
            <Icon />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
      <footer>
        <Link
          href="/"
          target="_blank"
          rel="noopener"
          title="View storefront"
          aria-label="View storefront"
        >
          <ExternalLink />
          <span>View storefront</span>
        </Link>
        <div className="dash-person">
          <b>
            {name
              .split(/\s+/)
              .slice(0, 2)
              .map((n) => n[0])
              .join("")
              .toUpperCase()}
          </b>
          <div title={name}>
            {name}
            <small>Administrator</small>
          </div>
          <button
            aria-label="Sign out"
            title="Sign out"
            onClick={() => signOut({ redirectTo: "/" })}
          >
            <LogOut />
          </button>
        </div>
      </footer>
    </div>
  );
  return (
    <div className="admin-workspace" data-compact={compact}>
      <aside className="dash-side">{sidebar}</aside>
      <dialog
        aria-label="Navigation"
        ref={drawer}
        className="dash-drawer"
        onClick={(e) => {
          if (e.target === drawer.current) drawer.current?.close();
        }}
      >
        <button
          aria-label="Close navigation"
          onClick={() => drawer.current?.close()}
        >
          <X />
        </button>
        {sidebar}
      </dialog>
      <div className="dash-top">
        <button
          type="button"
          aria-label="Toggle navigation"
          onClick={() =>
            matchMedia("(max-width:900px)").matches
              ? drawer.current?.showModal()
              : toggle(!compact)
          }
        >
          <PanelLeft size={18} />
        </button>
        <Link href="/admin">Dashboard</Link>
        <span>/</span>
        <Link href={active[0]}>{active[1]}</Link>
        {sub && (
          <>
            <span>/</span>
            <strong>{sub}</strong>
          </>
        )}
      </div>
      <main className="dash-content">{children}</main>
    </div>
  );
}
