import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata = { title: "Delivery & Returns" };

export default function DeliveryPage() {
  return (
    <>
      <PageHeader eyebrow="Help" title="Delivery & Returns" />
      <div className="container-page section-tight">
        <div className="editorial max-w-[46rem]">
          <h2>Paperbacks</h2>
          <p>
            Mixam shows postage and delivery options when you order. For
            tracking, returns or a damaged copy, use the order details in your
            Mixam confirmation email.
          </p>
          <h2>Ebooks</h2>
          <p>
            We send your download link to your account email. You can also find
            it in <Link href="/orders">My Orders</Link> once your ebook is
            ready.
          </p>
          <h2>Previous orders</h2>
          <p>
            If you ordered directly from Stand Firm Publishing,{" "}
            <Link href="/contact">contact us</Link> with your order number.
          </p>
        </div>
      </div>
    </>
  );
}
