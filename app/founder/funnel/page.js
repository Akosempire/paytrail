import { canManagePlatform, requireFounderView } from "@/lib/context";
import { funnelRows } from "@/lib/funnel";
import { FUNNEL_SQL } from "@/lib/funnel-sql";
import { FunnelReport, readFilters } from "@/components/funnel-report";

export const metadata = { title: "Sign-up funnel" };
export const dynamic = "force-dynamic";

// every founder sees the funnel; emails only for those who may see customers
export default async function FounderFunnel({ searchParams }) {
  const ctx = await requireFounderView();
  const showEmail = await canManagePlatform(ctx);
  const filters = readFilters(await searchParams);
  const { rows, missing, error } = await funnelRows(filters);
  return <FunnelReport base="/founder/funnel" rows={rows} missing={missing} error={missing ? null : error} filters={filters} showEmail={showEmail} sql={FUNNEL_SQL} />;
}
