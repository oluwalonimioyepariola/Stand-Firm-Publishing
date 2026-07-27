import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CustomersTable } from "@/components/admin/CustomersTable";
import { formatCount } from "@/components/admin/metrics";
import { StatTile } from "@/components/admin/StatTile";
import { getAdminCustomers } from "@/lib/analytics";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };
export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const customers = await getAdminCustomers();

  const buyers = customers.filter((customer) => customer.orders > 0);
  const repeat = customers.filter((customer) => customer.orders > 1);
  const lifetime = customers.reduce((sum, customer) => sum + customer.revenue, 0);

  return (
    <>
      <AdminPageHeader
        eyebrow="Audience"
        title="Customers"
        meta={
          <span className="tnum">
            {formatCount(customers.length)}{" "}
            {customers.length === 1 ? "account" : "accounts"} ·{" "}
            {formatCount(buyers.length)} have ordered
          </span>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Accounts" value={formatCount(customers.length)} hint="All time" />
        <StatTile
          label="Buyers"
          value={formatCount(buyers.length)}
          hint={
            customers.length
              ? `${Math.round((buyers.length / customers.length) * 100)}% of accounts`
              : "No accounts yet"
          }
        />
        <StatTile
          label="Repeat buyers"
          value={formatCount(repeat.length)}
          hint={
            buyers.length
              ? `${Math.round((repeat.length / buyers.length) * 100)}% of buyers`
              : "No orders yet"
          }
        />
        <StatTile
          label="Average lifetime value"
          value={formatPrice(buyers.length ? lifetime / buyers.length : 0)}
          hint="Per buying customer"
        />
      </div>

      <CustomersTable customers={customers} />
    </>
  );
}
