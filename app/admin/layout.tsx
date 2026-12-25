import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { AdminShell } from "@/components/admin/AdminShell";
import "./workspace.css";
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · Stand Firm Publishing" },
  robots: { index: false, follow: false },
};
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin?callbackUrl=%2Fadmin");
  if (!isAdminEmail(session.user.email)) redirect("/");
  return (
    <AdminShell name={session.user.name || session.user.email!}>
      {children}
    </AdminShell>
  );
}
