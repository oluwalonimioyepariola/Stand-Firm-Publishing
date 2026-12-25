import Link from "next/link";
import { redirect } from "next/navigation";
import { CreditCard, Users, Package, Download } from "lucide-react";
import { analyticsAccess, getAdminAnalytics, orderRef } from "@/lib/analytics";
import {
  reportPeriod,
  calendarDate,
  dateLabel,
  type ReportParams,
} from "@/lib/report-period";
import { formatPrice, ORDER_STATUS_LABELS } from "@/lib/utils";
import {
  RangePicker,
  Ranking,
  Trend,
} from "@/components/admin/OverviewControls";
import s from "@/components/admin/Overview.module.css";

export const metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

export default async function Overview({
  searchParams,
}: {
  searchParams: Promise<ReportParams>;
}) {
  const period = reportPeriod(await searchParams);
  const status = await analyticsAccess();
  if (status === 401)
    redirect(
      "/auth/signin?callbackUrl=" +
        encodeURIComponent("/admin?" + (period?.query ?? "")),
    );
  if (status !== 200) redirect("/");
  if (!period)
    return (
      <p role="alert">
        Choose valid dates in order, ending no later than today.{" "}
        <Link href="/admin">Reset to All Time</Link>
      </p>
    );
  const a = await getAdminAnalytics(period).catch(() => null);
  if (!a)
    return (
      <p role="alert">
        Couldn’t load publishing activity.{" "}
        <a href={"/admin?" + period.query}>Retry</a>
      </p>
    );
  const href = (page: string, extra = "") =>
    "/admin/" + page + "?" + [period.query, extra].filter(Boolean).join("&");
  const count = a.paid + a.free;
  const metrics = [
    ["Revenue", formatPrice(a.revenue), CreditCard, href("payments")],
    ["Orders", count, Package, href("orders")],
    ["Customers", a.customers, Users, href("users", "status=BUYERS")],
    [
      "Downloads",
      a.activity.downloads ?? "Unavailable",
      Download,
      "#downloads",
    ],
  ] as const;
  const units = a.formats.DIGITAL + a.formats.PHYSICAL;
  return (
    <div className={s.stack}>
      <header className={s.row}>
        <div>
          <h1 className="display-3">Overview</h1>
          <p>Your publishing performance at a glance.</p>
        </div>
        <RangePicker key={period.query} period={period} />
      </header>
      <small>
        {period.label} · {period.zone}
      </small>
      <div className={s.metrics}>
        {metrics.map(([name, value, Icon, url]) => (
          <Link key={name} href={url} className={s.panel}>
            <span className={s.row}>
              {name}
              <Icon size={19} />
            </span>
            <strong>{value}</strong>
          </Link>
        ))}
      </div>
      <div className={s.two}>
        <section className={s.panel}>
          <h2>Revenue &amp; orders</h2>
          <p>Orders in blue · Revenue in gold</p>
          {count ? (
            <Trend series={a.series} />
          ) : (
            <p className={s.empty}>No qualifying orders in this range.</p>
          )}
        </section>
        <section className={s.panel}>
          <h2>Units by format</h2>
          <p>
            {a.paid} paid orders ·{" "}
            <Link href={href("orders", "free=1")}>{a.free} free orders</Link>
          </p>
          {(["DIGITAL", "PHYSICAL"] as const).map((key) => (
            <Link
              className={s.format}
              key={key}
              href={href("orders", "format=" + key)}
            >
              <span className={s.row}>
                {key === "DIGITAL" ? "E-book" : "Print · edition unknown"}
                <b>{a.formats[key]}</b>
              </span>
              <span className={s.track}>
                <span
                  style={{ width: (100 * a.formats[key]) / (units || 1) + "%" }}
                />
              </span>
            </Link>
          ))}
          <small>
            Counts paid and free orders by order date. Cancelled, failed, unpaid
            and refunded sales are excluded. Customers are distinct ordering
            accounts.
          </small>
        </section>
        <section className={s.panel}>
          <h2>Most ordered books</h2>
          <Ranking books={a.ranking} />
          {a.categories.length > 0 && (
            <details>
              <summary>Revenue by current category</summary>
              {a.categories.map(([category, pence]) => (
                <div key={category} className={s.row}>
                  {category}
                  <b>{formatPrice(pence / 100)}</b>
                </div>
              ))}
              <small>
                Uses historical line prices, excluding any delivery fees.
              </small>
            </details>
          )}
        </section>
        <section className={s.panel}>
          <div className={s.row}>
            <h2>Catalogue today</h2>
            <Link href={href("books")}>Books ↗</Link>
          </div>
          {(
            [
              ["Total books", a.total, ""],
              ["Published", a.published, "status=published"],
              ["Featured", a.featured, "promotion=featured"],
              ["New releases", a.releases, "promotion=new"],
            ] as const
          ).map(([label, value, filter]) => (
            <Link key={label} className={s.row} href={href("books", filter)}>
              {label}
              <b>{value}</b>
            </Link>
          ))}
          <Link className={s.row} href="/admin/orders?status=PENDING">
            Pending orders · all time <b>{a.pending}</b>
          </Link>
        </section>
      </div>
      <section className={s.panel}>
        <header className={s.row}>
          <h2>Recent orders</h2>
          <Link href={href("orders")}>All orders ↗</Link>
        </header>
        {a.recent.length ? (
          <div
            tabIndex={0}
            role="region"
            aria-label="Recent orders"
            className={s.scroll}
          >
            <table>
              <thead>
                <tr>
                  {[
                    "Order",
                    "Customer",
                    "Book",
                    "Format",
                    "Total",
                    "Status",
                    "Date",
                  ].map((label) => (
                    <th key={label}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {a.recent.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={href("orders/" + o.id)}>
                        #{orderRef(o.id)}
                      </Link>
                    </td>
                    <td>
                      <Link href={href("users/" + o.user.id)}>
                        {o.user.name || o.user.email}
                      </Link>
                    </td>
                    <td>{o.items.map((i) => i.book.title).join(", ")}</td>
                    <td>{o.format === "DIGITAL" ? "E-book" : "Print"}</td>
                    <td>{formatPrice(o.totalAmount)}</td>
                    <td>{ORDER_STATUS_LABELS[o.status].label}</td>
                    <td>{dateLabel(calendarDate(o.createdAt, period.zone))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No orders in this range.</p>
        )}
      </section>
      <div id="downloads">
        <small>
          Downloads count authorised EPUB responses.{" "}
          {a.activity.downloadStart
            ? "First site record " +
              dateLabel(a.activity.downloadStart) +
              ". Earlier history is unavailable."
            : "No tracking history available for this period."}{" "}
          <Link href={href("payments")}>Recent payments ↗</Link>
        </small>
      </div>
    </div>
  );
}
