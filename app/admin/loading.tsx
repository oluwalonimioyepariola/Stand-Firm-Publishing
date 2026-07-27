import {
  AdminSkeleton,
  CardSkeleton,
  HeaderSkeleton,
  TileRowSkeleton,
} from "@/components/admin/AdminSkeleton";

export default function AdminOverviewLoading() {
  return (
    <AdminSkeleton label="Loading the dashboard">
      <HeaderSkeleton />

      <div className="flex flex-col gap-6">
        <TileRowSkeleton count={5} />
        <CardSkeleton height="h-[300px]" />

        <div className="grid gap-6 xl:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <CardSkeleton height="h-72" />
          <CardSkeleton height="h-72" />
        </div>
      </div>
    </AdminSkeleton>
  );
}
