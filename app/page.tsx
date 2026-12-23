import { Landing } from "@/components/home/Landing";
import { getAllBooks } from "@/lib/queries";
import "./landing.css";

export const revalidate = 300;

export default async function HomePage() {
  const books = await getAllBooks();
  return (
    <Landing
      books={books.map(
        ({
          slug,
          title,
          author,
          description,
          coverImage,
          heroPosition,
          isNewRelease,
          price,
          stock,
          hasPhysical,
          hasDigital,
        }) => ({
          slug,
          title,
          author,
          description,
          coverImage,
          heroPosition,
          isNewRelease,
          paperback: hasPhysical && stock > 0 ? price : null,
          hasDigital,
        }),
      )}
    />
  );
}
