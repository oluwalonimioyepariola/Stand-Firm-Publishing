import { Skeleton } from "@/components/ui/skeleton";

export default function BooksLoading() {
  return (
    <div
      role="status"
      aria-label="Loading the catalogue"
      className="mx-auto min-h-screen w-[90%] max-w-[1440px] pt-10"
    >
      <div className="flex flex-wrap justify-between gap-4">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-12 w-full sm:w-96" />
      </div>
      <Skeleton className="mt-6 h-8 w-2/3" />
      <Skeleton className="mt-6 h-[45svh] w-full" />
    </div>
  );
}
