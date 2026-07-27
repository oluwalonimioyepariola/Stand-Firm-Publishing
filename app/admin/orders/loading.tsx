import {
  AdminSkeleton,
  FiltersSkeleton,
  HeaderSkeleton,
  TableSkeleton,
} from "@/components/admin/AdminSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminOrdersLoading() {
  return (
    <AdminSkeleton label="Loading orders">
      <HeaderSkeleton withAction={false} />

      <div className="mb-5 flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-[5.25rem] w-[7.5rem] shrink-0" />
        ))}
      </div>

      <FiltersSkeleton count={4} />
      <TableSkeleton rows={8} />
    </AdminSkeleton>
  );
}
