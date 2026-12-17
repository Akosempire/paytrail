import "server-only";
import { funnelRows } from "@/lib/funnel";
import { toCsv } from "@/lib/funnel-core";
import { readFilters } from "@/components/funnel-report";

export async function funnelCsv(request, { showEmail }) {
  const sp = Object.fromEntries(new URL(request.url).searchParams);
  const f = readFilters(sp);
  const { rows } = await funnelRows(f);
  const day = new Date().toISOString().slice(0, 10);
  return new Response(toCsv(rows, { showEmail }), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="usetally-signup-funnel-${f.period}-${day}.csv"`, "cache-control": "no-store" } });
}
