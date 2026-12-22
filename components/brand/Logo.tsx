import Link from "next/link";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "[zoom:.74]",
  default: "max-[760px]:[zoom:.84] max-[360px]:[zoom:.7]",
  lg: "[zoom:1.12]",
};

export function Logo({
  href = "/",
  size = "default",
}: {
  href?: string;
  size?: keyof typeof sizes;
}) {
  return (
    <Link
      href={href}
      aria-label={href === "/admin" ? "Stand Firm Publishing — admin" : "Stand Firm Publishing — home"}
      className={cn(
        "focus-brass inline-flex shrink-0 items-center gap-[7px] rounded-sm align-middle",
        "mix-blend-lighten [filter:brightness(.91)_contrast(1.18)]",
        sizes[size],
      )}
    >
      {/* Crop the illustration and lettering from the same supplied artwork. */}
      <span className="h-[51px] w-[82px] bg-[url(/book-logo.webp)] bg-size-[82px] bg-position-[center_-1px] bg-no-repeat" />
      <span className="h-[50px] w-[123px] bg-[url(/book-logo.webp)] bg-size-[150px] bg-position-[center_-93px] bg-no-repeat" />
    </Link>
  );
}
