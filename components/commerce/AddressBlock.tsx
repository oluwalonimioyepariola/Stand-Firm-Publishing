import { cn } from "@/lib/utils";
import { countryName } from "./countries";

export type PostalAddress = {
  name?: string | null;
  line1?: string | null;
  line2?: string | null;
  city?: string | null;
  county?: string | null;
  postcode?: string | null;
  country?: string | null;
};

/**
 * A postal address as it would be written on the parcel — one line per line,
 * postcode on its own, country last. Returns `null` when there is no street to
 * show, so callers can render it unconditionally without guarding.
 */
export function AddressBlock({
  address,
  className,
}: {
  address: PostalAddress;
  className?: string;
}) {
  if (!address.line1?.trim()) return null;

  const country = countryName(address.country);
  const lines = [
    address.name,
    address.line1,
    address.line2,
    address.city,
    address.county,
    address.postcode,
    country,
  ]
    .map((line) => line?.trim())
    .filter((line): line is string => Boolean(line));

  return (
    <address className={cn("text-[0.9375rem] leading-relaxed text-fg-muted not-italic", className)}>
      {lines.map((line, index) => (
        <span key={`${line}-${index}`} className="block break-words">
          {line}
        </span>
      ))}
    </address>
  );
}
