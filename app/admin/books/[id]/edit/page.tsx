import type { Metadata } from "next";
import { BookEditor } from "@/components/admin/BookEditor";

export const metadata: Metadata = { title: "Edit book" };

export default async function EditBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BookEditor id={id} />;
}
