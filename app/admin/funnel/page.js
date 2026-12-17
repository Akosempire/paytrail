import { requireAdminSection } from "@/lib/context";
import { funnelRows } from "@/lib/funnel";
import { FUNNEL_SQL } from "@/lib/funnel-sql";
import { FunnelReport, readFilters } from "@/components/funnel-report";

export const metadata = { title: "Sign-up funnel" };
export const dynamic = "force-dynamic";

// admins and managing co-founders (the Marketing section)
export default async function AdminFunnel({ searchParams }) {
  await requireAdminSection("marketing");
  const filters = readFilters(await searchParams);
  const { rows, missing, error } = await funnelRows(filters);
  return <FunnelReport base="/admin/funnel" rows={rows} missing={missing} error={missing ? null : error} filters={filters} showEmail sql={FUNNEL_SQL} />;
}
