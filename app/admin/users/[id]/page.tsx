import { notFound } from "next/navigation";
import { records, type SearchProps } from "@/components/admin/Records";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { prisma } from "@/lib/prisma";
export const metadata = { title: "Customer" };
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
  params,
}: SearchProps & { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = await records("/admin/users/" + id, await searchParams);
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, phone: true, createdAt: true },
  });
  if (!user) notFound();
  return <OrdersTable f={f} user={user} />;
}
