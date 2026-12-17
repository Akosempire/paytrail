import { reconcilePending } from "@/lib/payments";
import { safeEqual } from "@/lib/crypto";
import { purgeDueBusinesses } from "@/lib/privacy";
import { sendClaimDigests } from "@/lib/claims-digest";
import { runChecks } from "@/lib/monitor";
import { sendVatReminders } from "@/lib/vat-returns";
import { pushPendingStock } from "@/lib/pos";
import { runReminders } from "@/lib/reminders";
import { runSendJobs } from "@/lib/send-queue";

// Vercel Cron calls this daily (see vercel.json); pages also re-check in the
// background when businesses or customers open them. On Vercel Pro you can
// change the schedule to "*/15 * * * *" for faster catch-up.
// The same job permanently removes businesses whose 30-day deletion window
// has passed, emails each team its daily list of bank transfers to confirm, and
// retries TrackOja stock updates that failed.
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(request.headers.get("authorization") || "", `Bearer ${secret}`)) return new Response("Unauthorized", { status: 401 });
  const results = await reconcilePending();
  // TrackOja stock updates for paid invoices that didn't go through yet
  const stock = await pushPendingStock({ limit: 50 });
  const purged = await purgeDueBusinesses();
  const digests = await sendClaimDigests().catch((e) => ({ error: String(e?.message || e) }));
  // invoice reminders to customers (Settings → Reminders)
  const invoiceReminders = await runReminders();
  const vatReminders = await sendVatReminders().catch((e) => ({ error: String(e?.message || e) }));
  // repeating invoices and queued emails the app didn't get to (lib/send-queue.js)
  const sending = await runSendJobs().catch((e) => ({ error: String(e?.message || e) }));
  // a real query on Usetally's and TrackOja's databases, so free projects never pause
  const { keepAlive } = await import("@/lib/keep-alive");
  const awake = await keepAlive().catch((e) => ({ error: String(e?.message || e) }));
  // WhatsApp: blank message text older than 30 days, drop old link codes
  const whatsapp = await (async () => { const { createSupabaseService } = await import("@/lib/supabase/server"); const { error } = await createSupabaseService().rpc("whatsapp_cleanup"); return error ? { skipped: true } : { ok: true }; })().catch(() => ({ skipped: true }));
  // sign-up funnel: forget anonymous visitors after 180 days
  const funnel = await (async () => { const { createSupabaseService } = await import("@/lib/supabase/server"); const { data, error } = await createSupabaseService().rpc("funnel_cleanup"); return error ? { skipped: true } : { removed: data }; })().catch(() => ({ skipped: true }));
  // WhatsApp community: remind people who haven't opened the group link yet
  const community = await (async () => (await import("@/lib/community-run")).runCommunityReminders())().catch((e) => ({ error: String(e?.message || e) }));
  const health = await runChecks().then((h) => h.results.map((r) => `${r.key}:${r.status}`), (e) => ({ error: String(e?.message || e) }));
  return Response.json({ checked: results.length, results, stock, purged, digests, invoiceReminders, vatReminders, sending, awake, whatsapp, community, funnel, health });
}
