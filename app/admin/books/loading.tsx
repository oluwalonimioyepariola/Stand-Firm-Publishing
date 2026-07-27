import {
  AdminSkeleton,
  FiltersSkeleton,
  HeaderSkeleton,
  TableSkeleton,
} from "@/components/admin/AdminSkeleton";

export default function AdminBooksLoading() {
  return (
    <AdminSkeleton label="Loading the catalogue">
      <HeaderSkeleton />
      <FiltersSkeleton count={3} />
      <TableSkeleton rows={6} />
    </AdminSkeleton>
  );
}
