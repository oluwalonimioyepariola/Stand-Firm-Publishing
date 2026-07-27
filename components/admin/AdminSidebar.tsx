"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  BookOpen,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  Users,
  type LucideIcon,
} from "lucide-react";

import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";

type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Only `/admin` needs an exact match — the rest own their subtree. */
  exact?: boolean;
};

export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/books", label: "Books", icon: BookOpen },
  { href: "/admin/orders", label: "Orders", icon: Package },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/users", label: "Customers", icon: Users },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * The admin navigation. Rendered twice: fixed to the left edge from `lg` up,
 * and inside a `Sheet` below it. `onNavigate` lets the sheet close itself.
 */
export function AdminSidebar({
  adminEmail,
  onNavigate,
}: {
  adminEmail: string | null;
  onNavigate?: () => void;
}) {
  const pathname = usePathname() || "/admin";

  return (
    <div className="flex h-full min-h-0 flex-col bg-ink-850">
      <div className="border-b border-line px-5 py-5">
        <Logo href="/admin" size="sm" />
        <p className="eyebrow-muted mt-3">Administration</p>
      </div>

      <nav aria-label="Admin sections" className="flex-1 overflow-y-auto py-4">
        <ul className="flex flex-col gap-0.5">
          {ADMIN_NAV.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(pathname, href, exact);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "focus-brass relative flex items-center gap-3 py-2.5 pr-4 pl-5 text-sm transition-colors duration-150",
                    active
                      ? "font-medium text-fg"
                      : "text-fg-muted hover:bg-white/[0.03] hover:text-fg",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-full",
                      active ? "bg-brass-400" : "bg-transparent",
                    )}
                  />
                  <Icon
                    className={cn("size-4 shrink-0", active ? "text-brass-400" : "text-fg-subtle")}
                  />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-line px-5 py-4">
        <p className="eyebrow-muted">Signed in</p>
        <p className="mt-1.5 truncate text-[0.8125rem] text-fg" title={adminEmail ?? undefined}>
          {adminEmail ?? "Administrator"}
        </p>

        <div className="mt-4 flex flex-col gap-2.5">
          <Link
            href="/"
            className="focus-brass inline-flex w-fit items-center gap-2 rounded-sm text-[0.8125rem] text-brass-300 transition-colors hover:text-brass-200"
          >
            View storefront
            <ExternalLink className="size-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => void signOut({ callbackUrl: "/" })}
            className="focus-brass inline-flex w-fit items-center gap-2 rounded-sm text-[0.8125rem] text-fg-subtle transition-colors hover:text-fg"
          >
            <LogOut className="size-3.5" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
