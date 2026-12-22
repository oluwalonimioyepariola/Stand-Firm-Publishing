import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BookForm } from "@/components/admin/BookForm";
import { getHeroSlots } from "@/lib/hero";

export const metadata: Metadata = { title: "Add a Book" };

export default async function NewBookPage() {
  const heroSlots = await getHeroSlots();

  return (
    <>
      <AdminPageHeader
        eyebrow="Catalogue"
        title="Add a Book"
        back={{ href: "/admin/books", label: "Books" }}
        meta="The slug is generated from the title when the book is saved."
      />

      <BookForm heroSlots={heroSlots} />
    </>
  );
}
