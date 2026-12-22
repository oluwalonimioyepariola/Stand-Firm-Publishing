import type { Metadata } from "next";
import Link from "next/link";

import { ContactForm } from "@/components/layout/ContactForm";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" },
  title: "Contact",
  description:
    "Get in touch with Stand Firm Publishing — order help, bulk and wholesale orders, media enquiries, speaking requests and corrections.",
};

const USES: { title: string; body: string }[] = [
  {
    title: "Orders and delivery",
    body: "Anything about a paperback in the post or an ebook download. Include your order number.",
  },
  {
    title: "Bulk and wholesale",
    body: "Church, small group or bookshop quantities. Tell us the title and how many copies.",
  },
  {
    title: "Media and interviews",
    body: "Review copies, podcast and radio requests, press questions.",
  },
  {
    title: "Speaking and events",
    body: "Teaching, conferences and church invitations, with dates and location.",
  },
  {
    title: "Corrections and permissions",
    body: "Typos, citation errors, or permission to quote a passage at length.",
  },
];

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Get in touch"
        title="Contact Us"
        lede="One person reads this inbox, so plain detail helps. We reply to most enquiries within two working days."
      />

      <section className="section-tight">
        <div className="container-page">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:gap-16 xl:gap-20">
            {/* Form */}
            <div>
              <h2 className="eyebrow-muted">Send a message</h2>
              <div className="mt-7">
                <ContactForm />
              </div>
            </div>

            {/* What to expect */}
            <aside className="lg:sticky lg:top-28 lg:self-start">
              <div className="surface-quiet p-6 md:p-7">
                <h2 className="font-serif text-[1.25rem] leading-tight">
                  What to expect
                </h2>
                <p className="mt-3 text-[0.875rem] leading-relaxed text-fg-muted">
                  Messages are answered by hand, Monday to Friday, usually within two
                  working days. Order questions are prioritised.
                </p>

                <dl className="mt-6 border-t border-line">
                  {USES.map((use) => (
                    <div key={use.title} className="border-b border-line py-4">
                      <dt className="text-[0.875rem] font-medium text-fg">
                        {use.title}
                      </dt>
                      <dd className="mt-1.5 text-[0.8125rem] leading-relaxed text-fg-muted">
                        {use.body}
                      </dd>
                    </div>
                  ))}
                </dl>

                <p className="mt-6 text-[0.8125rem] leading-relaxed text-fg-subtle">
                  Returns, postage and damaged items are covered in{" "}
                  <Link
                    href="/delivery"
                    className="focus-brass rounded-sm text-brass-300 underline underline-offset-4 hover:text-brass-200"
                  >
                    delivery &amp; returns
                  </Link>
                  , which may answer your question faster than we can.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
