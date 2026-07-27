import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminMobileBar } from "@/components/admin/AdminMobileBar";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · Stand Firm Publishing" },
  robots: { index: false, follow: false },
};

/**
 * Admin chrome. The marketing navbar and footer are suppressed for `/admin` by
 * `components/layout/SiteChrome.tsx`, so this owns the whole viewport.
 *
 * `middleware.ts` already gates these routes. The guard is repeated here so a
 * misconfigured matcher can never expose the data, and the two outcomes are
 * kept distinct: a signed-out visitor is sent to sign in and returned here
 * afterwards, while a signed-in non-admin is sent to the storefront — telling
 * them an admin area exists at this URL would be the wrong answer.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session?.user) {
    redirect("/auth/signin?callbackUrl=%2Fadmin");
  }

  const configuredAdmin = process.env.ADMIN_EMAIL;
  const isAdmin =
    session.user.isAdmin === true ||
    (!!configuredAdmin && session.user.email === configuredAdmin);

  if (!isAdmin) {
    redirect("/");
  }

  const adminEmail = session.user.email ?? null;

  return (
    <div className="min-h-screen bg-ink-900">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r border-line bg-ink-850 lg:block">
        <AdminSidebar adminEmail={adminEmail} />
      </aside>

      <AdminMobileBar adminEmail={adminEmail} />

      <main className="min-w-0 lg:pl-60">
        <div className="mx-auto max-w-[90rem] px-5 py-8 md:px-8">{children}</div>
      </main>
    </div>
  );
}
