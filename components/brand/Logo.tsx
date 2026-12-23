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
        sizes[size],
      )}
    >
      {/* Crop the illustration and lettering from the same supplied artwork. */}
      <span className="h-[43px] w-[72px] bg-[url(/stand-firm.webp)] bg-size-[72px] bg-position-[center_-2px] bg-no-repeat" />
      <span className="h-[43px] w-[104px] bg-[url(/stand-firm.webp)] bg-size-[129px] bg-position-[center_-80px] bg-no-repeat" />
    </Link>
  );
}
