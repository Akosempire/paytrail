import "server-only";
import { yearReview } from "@/lib/year-review-core";
import { previewEnabled } from "@/lib/supabase/preview";
import { demoYearInput } from "@/lib/year-review-demo";

// everything the year review needs, read with the signed-in member's own
// access (so it shows only what they may see)
export async function loadYearReview({ supabase, business, year, canSeeCosts }) {
  if (previewEnabled() && process.env.PAYTRAIL_PREVIEW_EMPTY !== "1") return yearReview({ year, currency: business.currency, canSeeCosts, ...demoYearInput(year) });
  const from = new Date(Date.UTC(year, 0, 1) - 3600_000).toISOString(); // Lagos midnight
  const to = new Date(Date.UTC(year + 1, 0, 1) - 3600_000).toISOString();
  const all = async (build, max = 20000) => {
    const out = [];
    for (let i = 0; i < max; i += 1000) {
      const { data, error } = await build().range(i, i + 999);
      if (error || !data?.length) break;
      out.push(...data);
      if (data.length < 1000) break;
    }
    return out;
  };
  const count = async (q) => { const { count: n } = await q; return n || 0; };
  const [docs, payments, activity, newCustomers, receipts, reminders] = await Promise.all([
    all(() => supabase.from("documents")
      .select(`id, kind, number, status, customer_id, customer_name, customer_company, currency, total_minor, sent_at, accepted_at, paid_at, converted_invoice_id, document_items(description, quantity, unit_price_minor)${canSeeCosts ? ", document_costs(amount_minor)" : ""}`)
      .eq("business_id", business.id).gte("sent_at", from).lt("sent_at", to).order("sent_at")),
    all(() => supabase.from("payments").select("amount_minor, currency, paid_at, document_id, documents(customer_id, customer_name, customer_company, sent_at)")
      .eq("business_id", business.id).gte("paid_at", from).lt("paid_at", to).order("paid_at")),
    all(() => supabase.from("activity").select("action, detail")
      .eq("business_id", business.id).in("action", ["document.viewed", "document.sent", "document.shared", "document.emailed", "document.approved_and_sent"])
      .gte("created_at", from).lt("created_at", to).order("id")),
    count(supabase.from("customers").select("id", { count: "exact", head: true }).eq("business_id", business.id).gte("created_at", from).lt("created_at", to)),
    count(supabase.from("receipts").select("id", { count: "exact", head: true }).eq("business_id", business.id).gte("issued_at", from).lt("issued_at", to)),
    count(supabase.from("reminder_log").select("document_id", { count: "exact", head: true }).eq("business_id", business.id).eq("status", "sent").gte("sent_at", from).lt("sent_at", to)),
  ]);
  return yearReview({
    year, currency: business.currency, businessCreatedAt: business.created_at, canSeeCosts,
    docs: docs.map((d) => ({ ...d, items: d.document_items || [], costs_minor: (d.document_costs || []).reduce((t, c) => t + Number(c.amount_minor || 0), 0) })),
    payments: payments.map((p) => ({ ...p, doc: p.documents || null })),
    activity, newCustomers, receipts, reminders,
  });
}
