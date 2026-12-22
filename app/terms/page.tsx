import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "The terms on which Stand Firm Publishing sells paperbacks and ebooks: orders, pricing, delivery, cancellation, copyright and liability.",
};

const LAST_UPDATED = "26 July 2026";

const SECTIONS: { id: string; title: string }[] = [
  { id: "these-terms", title: "These terms" },
  { id: "orders", title: "Orders" },
  { id: "pricing", title: "Prices and payment" },
  { id: "delivery", title: "Delivery" },
  { id: "cancellation", title: "Cancellation and refunds" },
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
        lede="The agreement between you and Stand Firm Publishing when you buy a book from this site. Written to be read, not to be got past."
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
                    whenever you place an order through this site. By ordering you
                    accept them, so please read them first.
                  </p>
                  <p>
                    We may update these terms; the version that applies to your order is
                    the one published when you placed it. If anything here is unclear,
                    ask us through the{" "}
                    <Link
                      href="/contact"
                      className="focus-brass rounded-sm text-brass-300 underline underline-offset-4 hover:text-brass-200"
                    >
                      contact form
                    </Link>{" "}
                    before you buy.
                  </p>
                </div>
              </section>

              <section id="orders" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Orders</h2>
                <div className="editorial mt-4">
                  <p>
                    Placing an order is an offer to buy. The contract between us begins
                    when we send you an order confirmation by email, not when you
                    complete checkout.
                  </p>
                  <p>
                    We may decline an order if the title is out of stock, if a price or
                    description was listed in error, if we cannot post to your address,
                    or if we reasonably suspect fraud. If we decline after payment has
                    been taken, we refund you in full and tell you why.
                  </p>
                  <p>
                    Please check your delivery address before submitting. We cannot
                    change an address once a parcel has been dispatched.
                  </p>
                </div>
              </section>

              <section id="pricing" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Prices and payment</h2>
                <div className="editorial mt-4">
                  <p>
                    All prices are in pounds sterling (GBP) and include VAT where it
                    applies. Books are currently zero-rated for UK VAT; ebooks are also
                    zero-rated. Postage is shown separately at checkout before you pay.
                  </p>
                  <p>
                    Payment is taken at checkout by Stripe, which handles your card
                    details directly. We accept the cards and wallets Stripe supports.
                    Your order is not dispatched until payment clears.
                  </p>
                  <p>
                    Prices can change, but never for an order already confirmed. If a
                    price was obviously wrong we will contact you before dispatch and
                    you may either confirm at the correct price or cancel for a full
                    refund. Customers outside the UK may owe import duty or local tax,
                    which is not included in our prices.
                  </p>
                </div>
              </section>

              <section id="delivery" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Delivery</h2>
                <div className="editorial mt-4">
                  <p>
                    Paperbacks are posted from the UK with Royal Mail; ebooks are
                    delivered by email as a download link. Timings, postage costs and
                    the process for damaged or lost parcels are set out in{" "}
                    <Link
                      href="/delivery"
                      className="focus-brass rounded-sm text-brass-300 underline underline-offset-4 hover:text-brass-200"
                    >
                      delivery &amp; returns
                    </Link>
                    , which forms part of these terms.
                  </p>
                  <p>
                    Delivery estimates are estimates. Risk in a physical book passes to
                    you when it is delivered to the address you gave us. Unless we agreed
                    otherwise, we will deliver within 30 days of the contract starting.
                  </p>
                </div>
              </section>

              <section id="cancellation" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Cancellation and refunds</h2>
                <div className="editorial mt-4">
                  <p>
                    Under the Consumer Contracts Regulations 2013 you may cancel a
                    physical order within 14 days of receiving it and return the book
                    unread for a full refund of its price. Tell us first; return postage
                    is yours to pay unless the book was faulty or wrongly sent.
                  </p>
                  <p>
                    Ebooks are digital content supplied immediately. By completing an
                    ebook purchase you agree to immediate supply and accept that the
                    14-day right to cancel is lost once the download begins. This does
                    not affect your right to a refund if the file is faulty.
                  </p>
                  <p>
                    Refunds are made to the original payment method, normally within
                    five working days of the return reaching us or of us agreeing a
                    refund.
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
                    Buying an ebook gives you a personal, non-transferable licence to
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
