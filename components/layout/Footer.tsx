import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { NewsletterForm } from "@/components/layout/NewsletterForm";

const COLUMNS: { heading: string; links: { href: string; label: string }[] }[] = [
  {
    heading: "Catalogue",
    links: [
      { href: "/books", label: "All Books" },
      { href: "/books/new-releases", label: "New Releases" },
      { href: "/books?category=Faith+%26+Devotion", label: "Faith & Devotion" },
      { href: "/books?category=Discipleship", label: "Discipleship" },
      { href: "/books?category=Spiritual+Growth", label: "Spiritual Growth" },
    ],
  },
  {
    heading: "Publisher",
    links: [
      { href: "/about", label: "About Us" },
      { href: "/about#author", label: "The Author" },
      { href: "/missions", label: "Missions" },
    ],
  },
  {
    heading: "Help",
    links: [
      { href: "/orders", label: "Track an Order" },
      { href: "/delivery", label: "Delivery & Returns" },
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-ink-950">
      <div className="container-page py-14 md:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.15fr_2fr]">
          {/* Brand + newsletter */}
          <div className="max-w-sm">
            <Logo size="lg" href="/" />
            <p className="mt-5 text-[0.9375rem] leading-relaxed text-fg-muted">
              An independent Christian publisher. Biblical truth, practical wisdom,
              eternal impact — books written to help believers stand unshaken.
            </p>
            <div className="mt-7">
              <p className="eyebrow-muted mb-3">New titles &amp; announcements</p>
              <NewsletterForm />
            </div>
          </div>

          {/* Link columns */}
          <div className="grid gap-10 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <nav key={col.heading} aria-label={col.heading}>
                <h2 className="eyebrow-muted mb-4">{col.heading}</h2>
                <ul className="space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.href + link.label}>
                      <Link
                        href={link.href}
                        className="focus-brass rounded-sm text-[0.9375rem] text-fg-muted transition-colors duration-150 hover:text-fg"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-5 border-t border-line pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-fg-subtle">
            © {year} Stand Firm Publishing. All rights reserved.
          </p>
          <p className="font-serif text-sm text-fg-subtle italic">
            &ldquo;Therefore, my beloved brethren, be steadfast, immovable…&rdquo;
            <span className="ml-2 font-sans text-[0.6875rem] tracking-[0.14em] uppercase not-italic">
              1 Cor 15:58
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
