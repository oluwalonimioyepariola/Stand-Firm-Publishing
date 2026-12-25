import { records, type SearchProps } from "@/components/admin/Records";
import { PaymentsTable } from "@/components/admin/PaymentsTable";
export const metadata = { title: "Payments" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: SearchProps) {
  const f = await records("/admin/payments", await searchParams);
  return <PaymentsTable f={f} />;
}
