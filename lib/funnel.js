import "server-only";
import { cookies, headers } from "next/headers";
import { createSupabaseService } from "@/lib/supabase/server";
import { previewEnabled } from "@/lib/supabase/preview";
import { KNOWN_STEPS, periodRange, validVisitorId } from "@/lib/funnel-core";

export const VID_COOKIE = "ut_vid";

// Records a step for this browser's visitor (the ut_vid cookie the site sets
// when cookies are allowed). Best effort: never throws, never slows a sign-in.
export async function trackStep(step, { user = null, detail = "" } = {}) {
  try {
    if (!KNOWN_STEPS.has(step) || previewEnabled()) return;
    const vid = (await cookies()).get(VID_COOKIE)?.value;
    if (!validVisitorId(vid)) return;
    const ua = (await headers()).get("user-agent") || "";
    if (!ua) return;
    const { error } = await createSupabaseService().rpc("funnel_track", { p_vid: vid, p_step: step, p_meta: {}, p_user: user || null, p_detail: String(detail || "").slice(0, 200) });
    if (error && !/funnel_track/.test(error.message)) console.error("funnel", step, error.message);
  } catch {}
}

// rows for the funnel pages; { missing: true } until the SQL has been run
export async function funnelRows({ period = "7d", source = null, device = null } = {}) {
  const { from, to } = periodRange(period);
  const { data, error } = await createSupabaseService().rpc("funnel_progress", { p_from: from.toISOString(), p_to: to.toISOString(), p_source: source, p_device: device });
  if (error) return { rows: [], missing: /funnel_progress|does not exist|schema cache|no rpc/i.test(error.message), error: error.message };
  return { rows: data || [] };
}
