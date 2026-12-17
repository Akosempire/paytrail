import { cookies, headers } from "next/headers";
import { createSupabaseService } from "@/lib/supabase/server";
import { previewEnabled } from "@/lib/supabase/preview";
import { BROWSER_STEPS, deviceOf, isBot, pathSteps, sourceOf, trackablePath, validVisitorId } from "@/lib/funnel-core";
import { VID_COOKIE } from "@/lib/funnel";
import { visitorCountry } from "@/lib/geo";
import { clientIp, limits } from "@/lib/guard";

export const dynamic = "force-dynamic";

// for checking a deploy went out
export function GET() { return Response.json({ ok: true, funnel: 1 }); }

// a page view from the site (sendBeacon). Body: { path, referrer, utm }
export async function POST(request) {
  const done = new Response(null, { status: 204 });
  try {
    if (previewEnabled()) return done;
    const h = await headers();
    const ua = h.get("user-agent") || "";
    if (isBot(ua)) return done;
    const vid = (await cookies()).get(VID_COOKIE)?.value;
    if (!validVisitorId(vid)) return done;
    const body = await request.json().catch(() => null);
    const path = typeof body?.path === "string" ? body.path.slice(0, 300) : "";
    if (!path.startsWith("/") || !trackablePath(path)) return done;
    const lim = await limits([["funnel-ip", await clientIp(), 60, 120], ["funnel-vid", vid, 60, 40]]);
    if (!lim.ok) return done;
    const utm = {};
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "fbclid", "gclid"]) {
      const v = body?.utm?.[k]; if (typeof v === "string" && v.trim()) utm[k] = v.trim().slice(0, 120);
    }
    const referrer = typeof body?.referrer === "string" ? body.referrer.slice(0, 300) : "";
    const host = (h.get("host") || "").split(":")[0].replace(/^www\./, "");
    const meta = { path, referrer, source: sourceOf({ referrer, utm, host }), device: deviceOf(ua), country: await visitorCountry(), ...utm };
    const service = createSupabaseService();
    for (const step of pathSteps(path)) {
      if (!BROWSER_STEPS.has(step)) continue;
      const { error } = await service.rpc("funnel_track", { p_vid: vid, p_step: step, p_meta: meta, p_user: null, p_detail: "" });
      if (error) break;
    }
  } catch {}
  return done;
}
