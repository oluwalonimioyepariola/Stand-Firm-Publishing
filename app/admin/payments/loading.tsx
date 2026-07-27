import {
  AdminSkeleton,
  FiltersSkeleton,
  HeaderSkeleton,
  TableSkeleton,
} from "@/components/admin/AdminSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminPaymentsLoading() {
  return (
    <AdminSkeleton label="Loading the payment ledger">
      <HeaderSkeleton withAction={false} />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-[6.5rem]" />
        ))}
      </div>

      <FiltersSkeleton count={2} />
      <TableSkeleton rows={8} />
    </AdminSkeleton>
  );
}
