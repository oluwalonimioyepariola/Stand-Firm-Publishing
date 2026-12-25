import { records, type SearchProps } from "@/components/admin/Records";
import { OrdersTable } from "@/components/admin/OrdersTable";
export const metadata = { title: "Orders" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: SearchProps) {
  const f = await records("/admin/orders", await searchParams);
  return <OrdersTable f={f} />;
}
