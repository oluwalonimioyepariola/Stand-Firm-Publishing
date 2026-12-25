export function isPrintLink(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^https:\/\/(?:www\.)?mixam\.(?:co\.uk|com|ca|com\.au|de|ie)\/print-on-demand\/[a-f0-9]{24}\/?(?:[?#][^\s]*)?$/i.test(
      value,
    )
  );
}

export const linkFields = [
  { key: "mixamPrintLink", label: "Paperback (Mixam PrintLink)" },
  { key: "mixamHardbackLink", label: "Hardback (Mixam PrintLink)" },
  { key: "amazonLink", label: "Amazon" },
  { key: "appleBooksLink", label: "Apple Books" },
  { key: "googleBooksLink", label: "Google Books" },
] as const;
type LinkKey = (typeof linkFields)[number]["key"];

export function validBookLink(key: LinkKey, value: unknown): value is string {
  if (key === "mixamPrintLink" || key === "mixamHardbackLink")
    return isPrintLink(value);
  if (typeof value !== "string" || /[\s\\]/.test(value)) return false;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.pathname === "/"
    )
      return false;
    const host = url.hostname;
    switch (key) {
      case "amazonLink":
        return (
          /^(?:(?:www|smile|m)\.)?amazon\.(?:com|co\.uk|ca|com\.au|co\.jp|com\.br|com\.mx|com\.tr|com\.be|de|it|fr|es|in|ie|nl|pl|se|ae|sa|sg|eg|co\.za)$/.test(
            host,
          ) ||
          host === "amzn.to" ||
          host === "a.co" ||
          host === "amzn.eu"
        );
      case "appleBooksLink":
        return host === "books.apple.com" || host === "itunes.apple.com";
      case "googleBooksLink":
        return (
          /^books\.google\.(com|co\.uk|ca|com\.au|co\.in|de|fr|es|it|ie)$/.test(
            host,
          ) ||
          (host === "play.google.com" &&
            url.pathname.startsWith("/store/books"))
        );
    }
  } catch {
    return false;
  }
}

// Normalise only supplied keys so partial edits preserve the other links.
export function normalizeBookLinks(data: Record<string, unknown>) {
  for (const { key, label } of linkFields) {
    const raw = data[key];
    if (raw === undefined) continue;
    const link = typeof raw === "string" ? raw.trim() : raw;
    if (link !== null && link !== "" && !validBookLink(key, link))
      return "Enter a valid HTTPS link for " + label + ".";
    data[key] = link || null;
  }
}
