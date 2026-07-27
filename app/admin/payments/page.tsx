import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { formatCount } from "@/components/admin/metrics";
import { PaymentsTable } from "@/components/admin/PaymentsTable";
import { StatTile } from "@/components/admin/StatTile";
import { getAdminPayments } from "@/lib/analytics";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Payments" };
export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const payments = await getAdminPayments();

  const volume = (status: string) =>
    payments
      .filter((payment) => payment.status === status)
      .reduce((sum, payment) => sum + payment.amount, 0);

  const count = (status: string) =>
    payments.filter((payment) => payment.status === status).length;

  return (
    <>
      <AdminPageHeader
        eyebrow="Ledger"
        title="Payments"
        meta={
          <span className="tnum">
            {formatCount(payments.length)}{" "}
            {payments.length === 1 ? "payment record" : "payment records"}
          </span>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Paid"
          value={formatPrice(volume("PAID"))}
          hint={`${formatCount(count("PAID"))} settled`}
        />
        <StatTile
          label="Pending"
          value={formatPrice(volume("PENDING"))}
          hint={`${formatCount(count("PENDING"))} awaiting settlement`}
        />
        <StatTile
          label="Refunded"
          value={formatPrice(volume("REFUNDED"))}
          hint={`${formatCount(count("REFUNDED"))} refunds`}
        />
        <StatTile
          label="Failed"
          value={formatCount(count("FAILED"))}
          hint={`${formatPrice(volume("FAILED"))} not collected`}
        />
      </div>

      <PaymentsTable payments={payments} />
    </>
  );
}
