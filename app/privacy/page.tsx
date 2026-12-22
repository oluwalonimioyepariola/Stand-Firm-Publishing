import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description:
    "What Stand Firm Publishing collects, who processes it, how cookies are used, and your rights under UK GDPR.",
};

const LAST_UPDATED = "26 July 2026";

const SECTIONS: { id: string; title: string }[] = [
  { id: "who-we-are", title: "Who we are" },
  { id: "what-we-collect", title: "What we collect" },
  { id: "why-we-hold-it", title: "Why we hold it" },
  { id: "processors", title: "Who processes it for us" },
  { id: "cookies", title: "Cookies" },
  { id: "how-long", title: "How long we keep it" },
  { id: "your-rights", title: "Your rights" },
  { id: "changes", title: "Changes and complaints" },
];

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Privacy Notice"
        lede="We hold as little about you as an order needs, we do not sell it, and we do not track you around the internet."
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
                Draft notice. This is a template prepared for Stand Firm Publishing. The
                publisher should review it — and check the named processors and the ICO
                registration position — before the site goes live.
              </p>
            </div>

            <div className="mt-12 space-y-12 md:mt-14 md:space-y-14">
              <section id="who-we-are">
                <h2 className="display-3">Who we are</h2>
                <div className="editorial mt-4">
                  <p>
                    Stand Firm Publishing is a small independent publisher based in the
                    United Kingdom. For the purposes of UK data protection law we are
                    the data controller for the personal information described here.
                    You can reach us through the{" "}
                    <Link
                      href="/contact"
                      className="focus-brass rounded-sm text-brass-300 underline underline-offset-4 hover:text-brass-200"
                    >
                      contact form
                    </Link>
                    .
                  </p>
                </div>
              </section>

              <section id="what-we-collect" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">What we collect</h2>
                <div className="editorial mt-4">
                  <p>
                    We only ask for what an order or an enquiry needs. In practice that
                    is:
                  </p>
                </div>
                <dl className="mt-6 border-t border-line">
                  {[
                    {
                      term: "Your name",
                      detail:
                        "So we can address a parcel and a reply to the right person.",
                    },
                    {
                      term: "Email address",
                      detail:
                        "Order confirmations, dispatch notices, ebook download links, and newsletter emails if you asked for them.",
                    },
                    {
                      term: "Postal address",
                      detail: "Only for physical orders, and only to post them.",
                    },
                    {
                      term: "Order history",
                      detail:
                        "What you bought and when, so we can handle refunds, reissue a download and keep our accounts.",
                    },
                    {
                      term: "Account details",
                      detail:
                        "If you create an account, a hashed password or your chosen sign-in provider. We never see your password in readable form.",
                    },
                    {
                      term: "Message content",
                      detail:
                        "Anything you write in the contact form, kept with our email so we can follow the thread.",
                    },
                  ].map((row) => (
                    <div
                      key={row.term}
                      className="border-b border-line py-4 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-6"
                    >
                      <dt className="text-[0.9375rem] font-medium text-fg">
                        {row.term}
                      </dt>
                      <dd className="mt-1.5 text-[0.9375rem] leading-relaxed text-fg-muted sm:mt-0">
                        {row.detail}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="editorial mt-6">
                  <p>
                    We do not collect or store your card details. Payment information
                    is entered on Stripe&apos;s systems and never reaches ours; we
                    receive only a confirmation, the last four digits and the card
                    brand.
                  </p>
                </div>
              </section>

              <section id="why-we-hold-it" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Why we hold it</h2>
                <div className="editorial mt-4">
                  <p>
                    To perform the contract you entered into when you bought a book: to
                    take payment, post the order, deliver a download and deal with
                    returns. That is our lawful basis for order data.
                  </p>
                  <p>
                    To meet legal obligations — UK tax and accounting rules require us
                    to keep records of sales.
                  </p>
                  <p>
                    With your consent, to send you occasional emails about new titles.
                    You can withdraw that consent at any time using the unsubscribe
                    link in any email, and we will act on it immediately.
                  </p>
                  <p>
                    We do not use your data for profiling, automated decision-making or
                    advertising, and we never sell or rent it to anyone.
                  </p>
                </div>
              </section>

              <section id="processors" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Who processes it for us</h2>
                <div className="editorial mt-4">
                  <p>
                    We use a small number of service providers who process data on our
                    instructions, under contract:
                  </p>
                </div>
                <dl className="mt-6 border-t border-line">
                  {[
                    {
                      term: "Stripe",
                      detail:
                        "Payment processing. Handles card details directly; we never store them.",
                    },
                    {
                      term: "Resend",
                      detail:
                        "Transactional and newsletter email. Sees your email address and the content of the message.",
                    },
                    {
                      term: "Neon (PostgreSQL)",
                      detail:
                        "Hosted database. Stores accounts, orders and addresses in the EU/UK region.",
                    },
                    {
                      term: "UploadThing",
                      detail:
                        "Image hosting for book covers. Holds no customer data.",
                    },
                  ].map((row) => (
                    <div
                      key={row.term}
                      className="border-b border-line py-4 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-6"
                    >
                      <dt className="text-[0.9375rem] font-medium text-fg">
                        {row.term}
                      </dt>
                      <dd className="mt-1.5 text-[0.9375rem] leading-relaxed text-fg-muted sm:mt-0">
                        {row.detail}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="editorial mt-6">
                  <p>
                    Some of these providers are based outside the UK. Where data is
                    transferred abroad it is covered by the UK International Data
                    Transfer Agreement or the addendum to the EU Standard Contractual
                    Clauses.
                  </p>
                </div>
              </section>

              <section id="cookies" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Cookies</h2>
                <div className="editorial mt-4">
                  <p>
                    We use strictly necessary cookies only. There is a session cookie
                    that keeps you signed in if you have an account, a cookie that keeps
                    your basket between pages, and a security token that protects forms
                    against cross-site request forgery.
                  </p>
                  <p>
                    We run no analytics, advertising or social media cookies, which is
                    why you are not being asked to accept anything. Blocking essential
                    cookies in your browser will stop sign-in and checkout from working.
                  </p>
                </div>
              </section>

              <section id="how-long" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">How long we keep it</h2>
                <div className="editorial mt-4">
                  <p>
                    Order and transaction records are kept for seven years, as UK tax
                    law requires. Account details are kept until you ask us to close the
                    account. Newsletter subscriptions are kept until you unsubscribe.
                    Contact form messages are kept for two years, then deleted.
                  </p>
                </div>
              </section>

              <section id="your-rights" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Your rights</h2>
                <div className="editorial mt-4">
                  <p>
                    Under the UK GDPR you have the right to be told what we hold, to
                    get a copy of it, to have mistakes corrected, to have it deleted
                    where we have no continuing reason to keep it, to restrict or object
                    to our use of it, to receive it in a portable format, and to
                    withdraw consent for marketing at any time.
                  </p>
                  <p>
                    Ask through the contact form and we will respond within one month at
                    the latest, and usually much sooner. There is no charge. The one
                    limit is our legal duty to retain sales records for seven years — we
                    cannot delete those on request.
                  </p>
                </div>
              </section>

              <section id="changes" className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Changes and complaints</h2>
                <div className="editorial mt-4">
                  <p>
                    If this notice changes we will update the date at the top of the
                    page, and email account holders if the change is significant.
                  </p>
                  <p>
                    If you think we have handled your information badly, please tell us
                    first — we would rather fix it. You also have the right to complain
                    to the Information Commissioner&apos;s Office, the UK supervisory
                    authority, at ico.org.uk.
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
