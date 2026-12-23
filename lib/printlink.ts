export function isPrintLink(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^https:\/\/(?:www\.)?mixam\.(?:co\.uk|com|ca|com\.au|de|ie)\/print-on-demand\/[a-f0-9]{24}\/?(?:[?#][^\s]*)?$/i.test(
      value,
    )
  );
}
