import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BookForm } from "@/components/admin/BookForm";

export const metadata: Metadata = { title: "Add a book" };

export default function NewBookPage() {
  return (
    <>
      <AdminPageHeader
        eyebrow="Catalogue"
        title="Add a book"
        back={{ href: "/admin/books", label: "Books" }}
        meta="The slug is generated from the title when the book is saved."
      />

      <BookForm />
    </>
  );
}
