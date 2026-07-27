import { AdminSkeleton, CardSkeleton, HeaderSkeleton } from "@/components/admin/AdminSkeleton";

export default function AdminOrderDetailLoading() {
  return (
    <AdminSkeleton label="Loading the order">
      <HeaderSkeleton />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-6">
          <CardSkeleton height="h-56" />
          <div className="grid gap-6 md:grid-cols-2">
            <CardSkeleton height="h-32" />
            <CardSkeleton height="h-32" />
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <CardSkeleton height="h-72" />
          <CardSkeleton height="h-40" />
        </div>
      </div>
    </AdminSkeleton>
  );
}
