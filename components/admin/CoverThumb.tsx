import { BookCover } from "@/components/books/BookCover";
import { cn } from "@/lib/utils";

/**
 * A jacket at table scale. `BookCover` typesets itself from container width, so
 * the only thing to set is the width.
 */
export function CoverThumb({
  title,
  author,
  coverImage,
  slug,
  width = "w-12",
  className,
}: {
  title: string;
  author?: string | null;
  coverImage?: string | null;
  slug?: string;
  /** Tailwind width class — 48px by default, 56px (`w-14`) for feature rows. */
  width?: string;
  className?: string;
}) {
  return (
    <div className={cn("shrink-0", width, className)}>
      <BookCover
        title={title}
        author={author}
        coverImage={coverImage}
        slug={slug}
        compact
        sizes="56px"
      />
    </div>
  );
}
