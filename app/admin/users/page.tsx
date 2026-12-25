import { records, type SearchProps } from "@/components/admin/Records";
import { CustomersTable } from "@/components/admin/CustomersTable";
export const metadata = { title: "Customers" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: SearchProps) {
  const f = await records("/admin/users", await searchParams);
  return <CustomersTable f={f} />;
}
