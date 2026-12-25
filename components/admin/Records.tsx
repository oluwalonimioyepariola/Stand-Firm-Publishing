import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { period, zone } from "./recordDates";
import { AdminPageHeader } from "./AdminPageHeader";
import { RecordFilters } from "./RecordFilters";
import s from "./Records.module.css";

export type Query = Record<string, string | string[] | undefined>;
export type SearchProps = { searchParams: Promise<Query> };
export async function records(path: string, params: Query) {
  const values = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (typeof value === "string" && value) values.set(key, value);
  const session = await auth();
  if (!session?.user)
    redirect(
      "/auth/signin?callbackUrl=" + encodeURIComponent(path + "?" + values),
    );
  if (!isAdminEmail(session.user.email)) redirect("/");
  const read = (k: string) => values.get(k)?.trim() || "";
  const range = period(read("from"), read("to"), new Date(), read("range"));
  if (Array.isArray(params.from) || Array.isArray(params.to))
    range.invalid = true;
  const q = read("q").slice(0, 160);
  const needle = {
    contains: q.replace(/^#/, "").replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive" as const,
  };
  const status = read("status").toUpperCase();
  const sort = read("sort");
  const direction =
    read("dir") === "asc" ? ("asc" as const) : ("desc" as const);
  const page = Number(read("page"));
  function href(
    target = path,
    changes: Record<string, string> = {},
    keep = target === path,
  ) {
    const next = keep ? new URLSearchParams(values) : new URLSearchParams();
    for (const [key, v] of Object.entries({
      from: range.from,
      to: range.to,
      ...changes,
    }))
      if (v) next.set(key, v);
      else next.delete(key);
    return target + (next.size ? "?" + next : "");
  }
  return {
    range,
    q,
    needle,
    status,
    path,
    sort,
    direction,
    read,
    href,
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}
export type Filters = Awaited<ReturnType<typeof records>>;
export function pagination(f: Filters, total: number) {
  const take = 20,
    pages = Math.max(1, Math.ceil(total / take)),
    page = Math.min(f.page, pages);
  return { take, pages, page, skip: (page - 1) * take };
}

export function Records({
  f,
  title,
  description,
  placeholder,
  controls,
  children,
  back,
}: {
  f: Filters;
  title: string;
  description: React.ReactNode;
  placeholder: string;
  controls?: React.ReactNode;
  children?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <section className={s.records}>
      <AdminPageHeader title={title} meta={description} back={back} />
      <RecordFilters
        key={f.href()}
        path={f.path}
        range={f.range}
        query={f.q}
        placeholder={placeholder}
      >
        {controls}
      </RecordFilters>
      {f.range.invalid ? (
        <p role="alert">
          Choose valid dates with the start on or before the end.
        </p>
      ) : (
        children
      )}
    </section>
  );
}
export function Results({
  f,
  total,
  children,
}: {
  f: Filters;
  total: number;
  children: React.ReactNode;
}) {
  const { page, pages, take, skip } = pagination(f, total);
  return (
    <>
      <div className={s.paging}>
        <span role="status">
          {total
            ? skip + 1 + "–" + Math.min(skip + take, total) + " of " + total
            : "No matching records"}{" "}
          · {zone}
        </span>
        {pages > 1 && (
          <nav aria-label="Results pages">
            {page > 1 && (
              <Link href={f.href(undefined, { page: String(page - 1) })}>
                Previous
              </Link>
            )}{" "}
            {page} / {pages}{" "}
            {page < pages && (
              <Link href={f.href(undefined, { page: String(page + 1) })}>
                Next
              </Link>
            )}
          </nav>
        )}
      </div>
      {total ? (
        <div
          className={s.surface}
          tabIndex={0}
          role="region"
          aria-label="Results"
        >
          {children}
        </div>
      ) : (
        <p>
          Try another search or <Link href={f.path}>clear filters</Link>.
        </p>
      )}
    </>
  );
}
export function Summary({
  items,
}: {
  items: [string, string | number, string?, string?][];
}) {
  return (
    <div className={s.summary}>
      {items.map(([label, value, hint, url]) => {
        const content = (
          <>
            <span>{label}</span>
            <strong>{value}</strong>
            {hint && <small>{hint}</small>}
          </>
        );
        return url ? (
          <Link href={url} key={label}>
            {content}
          </Link>
        ) : (
          <div key={label}>{content}</div>
        );
      })}
    </div>
  );
}
export function Customer({
  f,
  user,
}: {
  f: Filters;
  user: { id: string; name: string | null; email: string };
}) {
  return (
    <Link href={f.href("/admin/users/" + user.id)}>
      {user.name || user.email}
      {user.name && <small>{user.email}</small>}
    </Link>
  );
}
export function Sort({
  f,
  label,
  field,
}: {
  f: Filters;
  label: string;
  field: string;
}) {
  const active = (f.sort || "revenue") === field;
  return (
    <th
      aria-sort={
        active ? (f.direction === "asc" ? "ascending" : "descending") : "none"
      }
    >
      <Link
        href={f.href(undefined, {
          sort: field,
          dir: active
            ? f.direction === "desc"
              ? "asc"
              : "desc"
            : field === "name"
              ? "asc"
              : "desc",
          page: "",
        })}
      >
        {label} {active ? (f.direction === "desc" ? "↓" : "↑") : "↕"}
      </Link>
    </th>
  );
}
