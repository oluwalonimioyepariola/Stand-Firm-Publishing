import { analyticsAccess, getBookPerformance } from "@/lib/analytics";
import { reportPeriod } from "@/lib/report-period";

export async function GET(request: Request) {
  const status = await analyticsAccess();
  if (status !== 200) return new Response(null, { status });
  const params = new URL(request.url).searchParams;
  const id = params.get("bookId");
  const range = reportPeriod(Object.fromEntries(params));
  if (
    !id ||
    id.length > 200 ||
    !range ||
    ["bookId", "from", "to"].some((key) => params.getAll(key).length > 1)
  )
    return new Response(null, { status: 400 });
  try {
    const data = await getBookPerformance(id, range);
    if (!data) return new Response(null, { status: 404 });
    return Response.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
