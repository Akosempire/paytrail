import { canManagePlatform, requireFounderView } from "@/lib/context";
import { funnelCsv } from "@/lib/funnel-pages";

export const dynamic = "force-dynamic";
export async function GET(request) {
  const ctx = await requireFounderView();
  return funnelCsv(request, { showEmail: await canManagePlatform(ctx) });
}
