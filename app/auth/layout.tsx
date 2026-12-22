import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Logo } from "@/components/brand/Logo";
import { AuthAside } from "@/components/auth/AuthAside";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
      <div className="flex flex-col px-5 py-7 sm:px-8 md:px-12 lg:px-16">
        <div className="flex items-center justify-between gap-4">
          <Logo size="default" />
          <Link
            href="/books"
            className="focus-brass hidden items-center gap-2 rounded-sm text-sm text-fg-muted transition-colors hover:text-fg sm:inline-flex"
          >
            <ArrowLeft className="size-3.5" />
            Back to the Catalogue
          </Link>
        </div>

        <div className="flex flex-1 items-center py-12">
          <div className="mx-auto w-full max-w-[25rem]">{children}</div>
        </div>

        <p className="text-center text-xs text-fg-subtle lg:text-left">
          © {new Date().getFullYear()} Stand Firm Publishing
        </p>
      </div>

      <AuthAside />
    </div>
  );
}
