import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Delivery & Returns",
  description:
    "How Stand Firm Publishing posts paperbacks in the UK and internationally, delivers ebooks, and handles returns and damaged items.",
};

const LAST_UPDATED = "26 July 2026";

export default function DeliveryPage() {
  return (
    <>
      <PageHeader
        eyebrow="Help"
        title="Delivery & Returns"
        lede="We are a small press posting real parcels. Here is what happens after you order, and what to do if something arrives wrong."
      >
        <p className="text-xs text-fg-subtle">
          Last updated <span className="tnum">{LAST_UPDATED}</span>
        </p>
      </PageHeader>

      <section className="section-tight">
        <div className="container-page">
          <div className="max-w-[46rem]">
            <div className="surface-quiet p-5 md:p-6">
              <p className="font-serif text-[0.9375rem] leading-relaxed text-fg-muted italic">
                Draft policy. These terms are a template prepared for Stand Firm
                Publishing and have not yet been reviewed by the publisher or a
                solicitor. Confirm postage prices, carriers and timings before launch.
              </p>
            </div>

            <div className="mt-12 space-y-12 md:mt-14 md:space-y-14">
              <section>
                <h2 className="display-3">Dispatch</h2>
                <div className="editorial mt-4">
                  <p>
                    Paperbacks are packed and posted by hand from the United Kingdom.
                    Orders placed before 1pm on a working day are usually dispatched
                    the same day; anything after that, or at a weekend or bank holiday,
                    goes out on the next working day.
                  </p>
                  <p>
                    You will receive an order confirmation by email as soon as payment
                    is taken, and a second email when your parcel leaves us.
                  </p>
                </div>
              </section>

              <section className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">UK postage</h2>
                <div className="editorial mt-4">
                  <p>
                    We post with Royal Mail. Standard delivery is Royal Mail 48 and
                    normally arrives within two to four working days of dispatch.
                    Tracked and next-day options are offered at checkout where
                    available, at cost.
                  </p>
                  <p>
                    Postage is calculated at checkout by weight and destination, so a
                    single paperback costs less to send than a box of five. Royal Mail
                    does not guarantee delivery times for standard services, and
                    delivery can take longer during December and in bad weather.
                  </p>
                </div>
              </section>

              <section className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">International postage</h2>
                <div className="editorial mt-4">
                  <p>
                    We post worldwide using Royal Mail International. As a guide,
                    Europe takes three to five working days and the rest of the world
                    five to ten working days after dispatch, though customs handling
                    can add considerably to that.
                  </p>
                  <p>
                    Import duty, customs charges and local taxes are the
                    responsibility of the person receiving the parcel. We cannot
                    predict or refund them, and we will not undervalue a parcel or
                    mark it as a gift.
                  </p>
                </div>
              </section>

              <section className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Ebooks</h2>
                <div className="editorial mt-4">
                  <p>
                    Ebooks are delivered by email, usually within a few minutes of
                    payment, as a download link. The link stays valid for seven days
                    and can be used more than once. If it does not arrive, check your
                    spam folder first, then{" "}
                    <Link
                      href="/contact"
                      className="focus-brass rounded-sm text-brass-300 underline underline-offset-4 hover:text-brass-200"
                    >
                      contact us
                    </Link>{" "}
                    and we will resend it.
                  </p>
                  <p>
                    Because a downloaded file cannot be returned, ebooks are{" "}
                    <strong>not refundable once the download has been used</strong>. If
                    the file is faulty or will not open on a device it should support,
                    tell us and we will fix it or refund you in full.
                  </p>
                </div>
              </section>

              <section className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Returns</h2>
                <div className="editorial mt-4">
                  <p>
                    You may return an unread paperback within{" "}
                    <strong>14 days</strong> of receiving it for a full refund of the
                    price of the book. Tell us before you send it back so we can give
                    you the return address and note it against your order.
                  </p>
                  <p>
                    Return postage is yours to pay unless the book was damaged,
                    defective or not what you ordered. Please use a service that gives
                    you proof of posting; until a parcel reaches us it is still your
                    responsibility. Refunds are made to the original payment method
                    within five working days of the book arriving back with us.
                  </p>
                </div>
              </section>

              <section className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Damaged or missing items</h2>
                <div className="editorial mt-4">
                  <p>
                    Books do occasionally get crushed in the post. If your order
                    arrives damaged, incomplete or misprinted, contact us within 14
                    days with your order number and a photograph of the book and the
                    packaging. We will send a replacement at our cost, or refund you in
                    full if the title is out of stock — your choice.
                  </p>
                  <p>
                    If a UK parcel has not arrived ten working days after dispatch, or
                    an international parcel after twenty-five, get in touch and we will
                    treat it as lost and reship or refund. You do not need to chase
                    Royal Mail yourself.
                  </p>
                </div>
              </section>

              <section className="border-t border-line pt-12 md:pt-14">
                <h2 className="display-3">Your legal rights</h2>
                <div className="editorial mt-4">
                  <p>
                    Nothing here reduces your statutory rights under the Consumer
                    Rights Act 2015 or the Consumer Contracts Regulations 2013,
                    including the 14-day right to cancel a distance purchase. Where our
                    policy is more generous than the law, we will honour our policy.
                  </p>
                  <p>
                    Questions about a specific order are best sent through the{" "}
                    <Link
                      href="/contact"
                      className="focus-brass rounded-sm text-brass-300 underline underline-offset-4 hover:text-brass-200"
                    >
                      contact form
                    </Link>
                    , with your order number in the message.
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
