import { requireAdminSection } from "@/lib/context";
import { funnelCsv } from "@/lib/funnel-pages";

export const dynamic = "force-dynamic";
export async function GET(request) {
  await requireAdminSection("marketing");
  return funnelCsv(request, { showEmail: true });
}
