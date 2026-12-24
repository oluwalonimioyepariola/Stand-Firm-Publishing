import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

const COLUMNS: { heading: string; links: { href: string; label: string }[] }[] =
  [
    {
      heading: "Catalogue",
      links: [
        { href: "/books", label: "All Books" },
        { href: "/books/new-releases", label: "New Releases" },
        { href: "/#shelf", label: "The Bookshelf" },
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
    <footer className="border-t border-line bg-[#000a20]">
      <div className="container-page py-14 md:py-16">
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <Logo />
          <div className="grid gap-8 grid-cols-2 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <nav key={col.heading} aria-label={col.heading}>
                <h2 className="eyebrow mb-4 text-[#ffce80]">{col.heading}</h2>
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
        </div>
      </div>
    </footer>
  );
}
