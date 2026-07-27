"use client";

import { useState } from "react";
import { Menu } from "lucide-react";

import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { Logo } from "@/components/brand/Logo";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

/**
 * Slim bar below `lg`: the logo, and the sidebar in a left sheet.
 */
export function AdminMobileBar({ adminEmail }: { adminEmail: string | null }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-ink-850/95 px-4 backdrop-blur lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          className="focus-brass -ml-1.5 rounded-md p-2 text-fg-muted transition-colors hover:bg-white/6 hover:text-fg"
          aria-label="Open admin menu"
        >
          <Menu className="size-5" />
        </SheetTrigger>

        <SheetContent side="left" className="p-0" showClose={false}>
          <SheetTitle className="sr-only">Admin navigation</SheetTitle>
          <AdminSidebar adminEmail={adminEmail} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <Logo href="/admin" size="sm" showPublishing={false} />

      <span className="eyebrow-muted ml-auto">Admin</span>
    </div>
  );
}
