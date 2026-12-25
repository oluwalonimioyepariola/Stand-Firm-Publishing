import type { Metadata } from "next";
import { cookies } from "next/headers";
import { publishedBooks } from "@/lib/queries";
import { calendarDate, reportPeriod } from "@/lib/report-period";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";

import { BooksTable } from "@/components/admin/BooksTable";
import { isAdminEmail } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { MAX_HERO_BOOKS } from "@/lib/hero";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Books" };
export const dynamic = "force-dynamic";

const pageSize = 9;
const heroFields = {
  id: true, title: true, author: true, coverImage: true, updatedAt: true,
} as const;

async function authorize() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin?callbackUrl=%2Fadmin%2Fbooks");
  if (!isAdminEmail(session.user.email)) redirect("/");
}

function search(query: string): Prisma.BookWhereInput {
  if (!query.trim()) return {};
  const match = { contains: query.trim().replace(/[\\%_]/g, "\\$&"), mode: "insensitive" } as const;
  return { OR: [{ title: match }, { author: match }, { category: match }, { isbn: match }] };
}

async function findHeroBooks(query: string, page: number) {
  "use server";
  await authorize();
  if (typeof query !== "string" || query.length > 200 ||
    !Number.isSafeInteger(page) || page < 1 || page > 10000000) throw new Error("Invalid search");
  const books = await prisma.book.findMany({
    where: { ...publishedBooks(), ...search(query) },
    orderBy: [{ title: "asc" }, { id: "asc" }],
    select: heroFields,
    skip: (page - 1) * pageSize,
    take: pageSize + 1,
  });
  return { books: books.slice(0, pageSize), more: books.length > pageSize };
}

type Params = Record<string, string | string[] | undefined>;

export default async function AdminBooksPage({ searchParams }: { searchParams: Promise<Params> }) {
  await authorize();
  const params = await searchParams;
  const param = (key: string) => typeof params[key] === "string" ? params[key] : "";
  const q = param("q").slice(0, 200);
  const status = param("status");
  const promotion = param("promotion");
  const sort = param("sort");
  const eligible = publishedBooks();
  const now = eligible.publishedAt.lte;
  const { zone } = reportPeriod({}, now)!;
  const initialTable = (await cookies()).get("catalogue-view")?.value === "table";
  const catalogue = { visibility: { not: "deleted" } };
  const categories = await prisma.category.findMany({
    select: { id: true, name: true }, orderBy: { name: "asc" },
  });
  const category = categories.find(c => c.id === param("category") || c.name === param("category"));
  const where: Prisma.BookWhereInput = {
    ...catalogue,
    ...search(q),
    ...(status === "published" ? eligible
      : status === "scheduled" ? { visibility: "published", publishedAt: { gt: now } }
      : status === "draft" || status === "archived" ? { visibility: status } : {}),
    ...(promotion === "featured" ? { isFeatured: true }
      : promotion === "new" ? { isNewRelease: true }
      : promotion === "hero" ? { heroPosition: { gte: 1, lte: MAX_HERO_BOOKS } } : {}),
    ...(category ? { category: category.name } : param("category") === "none" ? { category: "" } : {}),
  };
  const order: Prisma.BookOrderByWithRelationInput =
    sort === "az" ? { title: "asc" } : sort === "za" ? { title: "desc" }
      : sort === "created" ? { createdAt: "desc" } : { updatedAt: "desc" };
  const [total, count, lineup] = await Promise.all([
    prisma.book.count({ where: catalogue }),
    prisma.book.count({ where }),
    prisma.book.findMany({
      where: { ...eligible, heroPosition: { gte: 1, lte: MAX_HERO_BOOKS } },
      select: heroFields, orderBy: { heroPosition: "asc" }, take: MAX_HERO_BOOKS,
    }),
  ]);
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(param("page"))) || 1));
  const rows = await prisma.book.findMany({
    where, orderBy: [order, { id: "asc" }], skip: (page - 1) * pageSize, take: pageSize,
    select: {
      ...heroFields, category: true, isFeatured: true, isNewRelease: true,
      visibility: true, publishedAt: true,
    },
  });
  const books = rows.map(({ publishedAt, ...row }) => ({
    ...row, date: calendarDate(row.updatedAt, zone), visibility: row.visibility === "published" && publishedAt > now ? "scheduled" : row.visibility,
  }));
  return <BooksTable {...{ books, categories, lineup, initialTable, total, count, page, pages, findHeroBooks }}
    capacity={MAX_HERO_BOOKS} filters={{ q, status, promotion, category: category?.id ?? (param("category") === "none" ? "none" : ""), sort }} />;
}
