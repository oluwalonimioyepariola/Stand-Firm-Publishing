import type { Metadata } from "next";
import Link from "next/link";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CategoryChart } from "@/components/admin/charts/CategoryChart";
import { FormatSplitChart } from "@/components/admin/charts/FormatSplitChart";
import { NewCustomersChart } from "@/components/admin/charts/NewCustomersChart";
import { OrdersByStatusChart } from "@/components/admin/charts/OrdersByStatusChart";
import { RevenueTrendCard } from "@/components/admin/charts/RevenueTrendCard";
import {
  DEFAULT_RANGE,
  formatCount,
  isDashboardEmpty,
  MAX_RANGE,
  mediumDate,
  NEW_CUSTOMER_WEEKS,
} from "@/components/admin/metrics";
import { NeedsAttentionPanel } from "@/components/admin/NeedsAttentionPanel";
import { RecentOrdersTable } from "@/components/admin/RecentOrdersTable";
import { SectionCard } from "@/components/admin/SectionCard";
import { PaymentStatusBadge } from "@/components/admin/StatusBadge";
import { TopTitlesTable } from "@/components/admin/TopTitlesTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAdminAnalytics } from "@/lib/analytics";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  // One read for the whole screen. 90 days plus the 90 before it, so the range
  // switch can move between 7/30/90 in the browser without another round trip.
  const analytics = await getAdminAnalytics({ days: MAX_RANGE });
  const empty = isDashboardEmpty(analytics);

  return (
    <>
      <AdminPageHeader
        eyebrow="Administration"
        title="Overview"
        meta={
          <span className="tnum">
            {mediumDate(analytics.windowStart)} — {mediumDate(analytics.windowEnd)} ·{" "}
            {formatCount(analytics.catalogue.titles)} titles ·{" "}
            {formatCount(analytics.catalogue.allTimeOrders)} orders all time
          </span>
        }
        action={
          <>
            {analytics.isPreview && <Badge variant="outline">Preview data</Badge>}
            <Button variant="brass" asChild>
              <Link href="/admin/books/new">Add a book</Link>
            </Button>
          </>
        }
      />

      {empty ? (
        <EmptyDashboard titles={analytics.catalogue.titles} />
      ) : (
        <div className="flex flex-col gap-6">
          <RevenueTrendCard
            series={analytics.series}
            previousSeries={analytics.previousSeries}
            repeatCustomers={analytics.repeatCustomers}
            needsAttention={analytics.needsAttention}
            defaultRange={DEFAULT_RANGE}
          />

          <div className="grid gap-6 xl:grid-cols-3">
            <SectionCard
              title="Orders by status"
              description={`Last ${analytics.windowDays} days`}
            >
              <OrdersByStatusChart
                data={analytics.ordersByStatus}
                windowDays={analytics.windowDays}
              />
            </SectionCard>

            <SectionCard
              title="Physical vs digital"
              description={`Last ${analytics.windowDays} days`}
            >
              <FormatSplitChart
                data={analytics.formatSplit}
                windowDays={analytics.windowDays}
              />
            </SectionCard>

            <SectionCard
              title="New customers per week"
              description={`Accounts created, last ${NEW_CUSTOMER_WEEKS} weeks`}
            >
              <NewCustomersChart data={analytics.newCustomersByWeek} />
            </SectionCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            <SectionCard
              title="Top titles"
              description={`By revenue, last ${analytics.windowDays} days`}
              link={{ href: "/admin/books", label: "All books" }}
              bodyClassName="p-0 pb-4"
            >
              <TopTitlesTable
                titles={analytics.topTitlesByRevenue}
                windowDays={analytics.windowDays}
              />
            </SectionCard>

            <SectionCard
              title="Category performance"
              description={`Revenue by category, last ${analytics.windowDays} days`}
            >
              <CategoryChart
                data={analytics.categories}
                windowDays={analytics.windowDays}
              />
            </SectionCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            <SectionCard
              title="Recent orders"
              description="The last eight, newest first"
              link={{ href: "/admin/orders", label: "All orders" }}
              bodyClassName="p-0 pb-4"
            >
              <RecentOrdersTable orders={analytics.recentOrders} />
            </SectionCard>

            <SectionCard title="Needs attention" description="Work waiting on you">
              <NeedsAttentionPanel fulfilment={analytics.fulfilment} />
            </SectionCard>
          </div>

          <SectionCard
            title="Recent payments"
            description="The last six Stripe records"
            link={{ href: "/admin/payments", label: "All payments" }}
          >
            {analytics.recentPayments.length === 0 ? (
              <p className="py-10 text-center text-[0.875rem] text-fg-subtle">
                No payments recorded yet.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {analytics.recentPayments.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/admin/orders/${payment.orderId}`}
                        className="focus-brass block truncate rounded-sm text-[0.875rem] text-fg transition-colors hover:text-brass-200"
                      >
                        {payment.customerName ?? payment.customerEmail}
                      </Link>
                      <p className="tnum mt-0.5 text-[0.75rem] text-fg-subtle">
                        {mediumDate(payment.createdAt)} · #
                        {payment.orderId.slice(-6).toUpperCase()}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span className="tnum text-[0.875rem] font-medium text-fg">
                        {formatPrice(payment.amount)}
                      </span>
                      <PaymentStatusBadge status={payment.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      )}
    </>
  );
}

/**
 * Zero state. A grid of £0.00 cards reads as a broken dashboard, so before any
 * trading has happened the screen says so plainly and points at the one thing
 * worth doing next.
 */
function EmptyDashboard({ titles }: { titles: number }) {
  return (
    <div className="surface-quiet px-6 py-14 text-center sm:px-10">
      <p className="eyebrow-muted">No data yet</p>

      <h2 className="mt-4 font-serif text-[1.5rem] leading-snug font-medium text-[#f4f5f8]">
        Nothing has been ordered yet
      </h2>

      <p className="mx-auto mt-3 max-w-md text-[0.9375rem] leading-relaxed text-fg-muted">
        {titles === 0
          ? "The catalogue is empty. Add your first title and this dashboard will start filling in — revenue, orders, best sellers and stock — from the first checkout."
          : `${titles} ${titles === 1 ? "title is" : "titles are"} published and the storefront is live. Revenue, orders, best sellers and stock will appear here from the first checkout.`}
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button variant="brass" asChild>
          <Link href="/admin/books/new">Add a book</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/books">View the storefront</Link>
        </Button>
      </div>
    </div>
  );
}
