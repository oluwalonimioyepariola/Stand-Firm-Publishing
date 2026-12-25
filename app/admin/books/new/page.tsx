import type { Metadata } from "next";
import { BookEditor } from "@/components/admin/BookEditor";

export const metadata: Metadata = { title: "Add Book" };

export default function NewBookPage() {
  return <BookEditor />;
}
