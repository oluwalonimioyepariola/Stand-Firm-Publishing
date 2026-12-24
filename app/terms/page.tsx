import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Stand Firm Publishing website terms, ebook licences and paperback orders.",
};

const LAST_UPDATED = "26 July 2026";

const SECTIONS: { id: string; title: string }[] = [
  { id: "these-terms", title: "These terms" },
  { id: "orders", title: "Orders" },
  { id: "copyright", title: "Copyright and your licence" },
  { id: "accounts", title: "Accounts and acceptable use" },
  { id: "liability", title: "Our liability" },
  { id: "governing-law", title: "Governing law" },
];

export default function TermsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Terms & Conditions"
        lede="Website terms and ebook licences."
      >
        <div className="max-w-[30rem]">
          <p className="text-xs text-fg-subtle">
            Last updated <span className="tnum">{LAST_UPDATED}</span>
          </p>

          <nav aria-label="On this page" className="mt-6">
            <h2 className="eyebrow-muted">On this page</h2>
            <ol className="mt-4 border-t border-line">
              {SECTIONS.map((section, i) => (
                <li key={section.id} className="border-b border-line">
                  <Link
                    href={`#${section.id}`}
                    className="focus-brass flex items-baseline gap-4 rounded-sm py-2.5 text-[0.9375rem] text-fg-muted transition-colors duration-150 hover:text-fg"
                  >
                    <span className="tnum text-[0.6875rem] tracking-[0.12em] text-brass-400">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {section.title}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </PageHeader>

      <section className="section-tight">
        <div className="container-page">
          <div className="max-w-[46rem]">
            <div className="surface-quiet p-5 md:p-6">
              <p className="font-serif text-[0.9375rem] leading-relaxed text-fg-muted italic">
                Draft terms. This is a template prepared for Stand Firm Publishing. The
                publisher should have it reviewed — and the trading name, registered
                address and company details filled in — before the site goes live.
              </p>
            </div>

            <div className="mt-12 space-y-12 md:mt-14 md:space-y-14">
              <section id="these-terms">
                <h2 className="display-3">These terms</h2>
                <div className="editorial mt-4">
                  <p>
                    Stand Firm Publishing (&ldquo;we&rdquo;, &ldquo;us&rdquo;) is an
                    independent publisher in the United Kingdom. These terms apply
                    to your use of this site and the ebooks you download.
                  </p>
                </div>
              </section>

              <section id="orders" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Orders</h2>
                <div className="editorial mt-4">
                  <p>
                    Mixam handles paperback orders, payment and delivery. Check the price,
                    postage and terms on the book’s Mixam page before ordering.
                  </p>
                  <p>
                    For help with a previous order placed directly with us, see{" "}
                    <Link href="/delivery">Delivery &amp; Returns</Link>.
                  </p>
                </div>
              </section>

              <section id="copyright" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Copyright and your licence</h2>
                <div className="editorial mt-4">
                  <p>
                    The text, cover art and design of every title we publish are the
                    property of the author or of Stand Firm Publishing, and are
                    protected by copyright. The same applies to this site and its
                    contents.
                  </p>
                  <p>
                    Buying a paperback gives you that copy to keep, lend or resell.
                    Downloading an ebook gives you a personal, non-transferable licence to
                    read it on your own devices and to keep a backup. It does not allow
                    you to copy, share, upload, resell or strip protection from the file,
                    or to use any part of a book to train a machine learning model.
                  </p>
                  <p>
                    You may quote short passages in a review, sermon or study with
                    acknowledgement. For anything longer, or for reproduction in another
                    publication, ask us for written permission — we are usually glad to
                    give it.
                  </p>
                </div>
              </section>

              <section id="accounts" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Accounts and acceptable use</h2>
                <div className="editorial mt-4">
                  <p>
                    If you create an account, keep your password to yourself and tell us
                    if you think it has been compromised. You are responsible for orders
                    placed through your account.
                  </p>
                  <p>
                    Please do not attempt to interfere with the site, test its security
                    without permission, scrape it at volume, or use it to send unlawful,
                    abusive or misleading content. We may suspend an account that does.
                  </p>
                </div>
              </section>

              <section id="liability" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Our liability</h2>
                <div className="editorial mt-4">
                  <p>
                    We do not exclude or limit our liability for death or personal injury
                    caused by our negligence, for fraud, or for anything else that cannot
                    lawfully be limited — including your statutory rights under the
                    Consumer Rights Act 2015.
                  </p>
                  <p>
                    Otherwise, our liability for any order is limited to the amount you
                    paid for it, and we are not liable for losses that were not
                    foreseeable or that arise from circumstances beyond our reasonable
                    control, such as postal strikes or supplier failure.
                  </p>
                  <p>
                    Our books are written to teach and to encourage. They are not
                    professional medical, legal, financial or counselling advice, and
                    nothing in them replaces the help of a qualified professional or the
                    care of your own church.
                  </p>
                </div>
              </section>

              <section id="governing-law" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Governing law</h2>
                <div className="editorial mt-4">
                  <p>
                    These terms are governed by the law of England and Wales, and any
                    dispute will be heard by the courts of England and Wales. If you live
                    in Scotland or Northern Ireland you may also bring proceedings in
                    your own courts.
                  </p>
                  <p>
                    If any part of these terms turns out to be unenforceable, the rest
                    continues to apply. Nothing in them gives rights to anyone other
                    than you and us.
                  </p>
                </div>
              </section>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
