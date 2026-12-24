import { Landing } from "@/components/home/Landing";
import { getAllBooks } from "@/lib/queries";
import { publicBook } from "@/lib/public-book";
import "./landing.css";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const books = await getAllBooks();
  return <Landing books={books.map(publicBook)} />;
}
