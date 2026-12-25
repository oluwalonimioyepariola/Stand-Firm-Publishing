import { reportPeriod } from "@/lib/report-period";
export const zone =
  process.env.BUSINESS_TIMEZONE ||
  process.env.BUSINESS_TIME_ZONE ||
  "Europe/London";
const display = new Intl.DateTimeFormat("en-GB", {
  timeZone: zone,
  dateStyle: "medium",
});
export function recordDate(value: Date) {
  return display.format(value);
}
export function period(from: string, to: string, now = new Date(), range = "") {
  const result = reportPeriod(
    { from, to, range: from || to ? "custom" : range || "all" },
    now,
    zone,
  );
  const current = result ?? reportPeriod({}, now, zone)!;
  return {
    from: current.from || from,
    to: current.from ? current.to : to,
    presets: current.presets,
    dates: current.createdAt,
    invalid: !result,
  };
}
