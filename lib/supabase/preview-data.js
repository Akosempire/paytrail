// Sample data for local preview mode only (see preview.js).
import { presetFields } from "../tax-presets.js";
import { countryByName } from "../countries.js";
import { encryptSecret } from "../crypto.js";
// PAYTRAIL_PREVIEW_COUNTRY=Canada PAYTRAIL_PREVIEW_REGION=BC → GST 5% + PST 7%
function previewTax() {
  const code = countryByName(process.env.PAYTRAIL_PREVIEW_COUNTRY || "")?.code;
  const p = code && code !== "NG" ? presetFields(code, process.env.PAYTRAIL_PREVIEW_REGION || "") : null;
  return p || {};
}
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const tok = (n) => String(n).padStart(48, "a");

// local preview only: made-up visitors for the sign-up funnel page
function previewFunnel() {
  let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const names = ["adaeze.okafor", "tunde.bello", "kemi.adeyemi", "emeka.nwosu", "aisha.bello", "segun.ade", "ngozi.eze", "femi.olatunji", "zainab.musa", "chidi.obi", "bola.ajayi", "ifeoma.uche"];
  const mails = ["gmail.com", "yahoo.com", "outlook.com"];
  const now = Date.now(), rows = [];
  for (let i = 0; i < 240; i++) {
    const first = now - r() * 7 * 86400_000;
    const src = pick(["ads", "ads", "ads", "social", "social", "search", "direct", "direct", "referral", "email"]);
    let f = 1; const go = (p) => { if (r() < p) { f++; return true; } return false; };
    go(src === "ads" ? 0.42 : 0.55) && go(0.62) && go(0.71) && go(0.86) && go(0.74) && go(0.66) && go(0.58) && go(0.35) && go(0.3);
    const t = (h) => new Date(Math.min(now, first + h * 60_000)).toISOString();
    const steps = { visit: { at: t(0), times: 1 + Math.floor(r() * 4) } };
    const keys = ["signup_view", "signup_submitted", "account_created", "setup_started", "setup_done", "first_document", "first_sent", "first_payment", "upgraded"];
    keys.slice(0, f - 1).forEach((k, j) => { steps[k] = { at: t((j + 1) * (j < 3 ? 2 : 60)) }; });
    if (f === 3 && r() < 0.5) steps.signup_error = { at: t(5), times: 1 + Math.floor(r() * 2), detail: pick(["Use at least 8 characters for your password.", "An account with this email already exists. Sign in instead.", "Enter a valid email address."]) };
    if (f === 3 && r() < 0.4) steps.verify_error = { at: t(7), detail: "Wrong or expired code" };
    const ret = r() < 0.16;
    if (ret) { steps.login_view = { at: t(1) }; steps.login_submitted = { at: t(2) }; if (r() < 0.3) steps.login_failed = { at: t(2), times: 1 + Math.floor(r() * 2), detail: "Wrong email or password" }; if (r() < 0.8) steps.logged_in = { at: t(3) }; }
    rows.push({ visitor_id: `pv${String(i).padStart(4, "0")}aaaaaaaaaaaaaa`, user_id: f >= 4 ? `u${i}` : null, first_seen: t(0), last_seen: t(f * 70),
      source: src, device: r() < 0.72 ? "mobile" : r() < 0.1 ? "tablet" : "desktop", country: r() < 0.82 ? "NG" : pick(["GH", "GB", "KE", "US"]),
      first_path: src === "ads" ? pick(["/", "/", "/pricing"]) : pick(["/", "/", "/pricing", "/community", "/try", "/signup"]), last_path: f >= 2 ? "/signup" : "/", pages: 1 + Math.floor(r() * 6),
      referrer: "", utm_campaign: src === "ads" ? pick(["ng_test_1", "ng_invoice_video", "ng_quote_carousel"]) : null, utm_content: null, furthest: f, steps,
      email: f >= 4 ? `${pick(names)}${i}@${pick(mails)}` : null });
  }
  return rows;
}

export function fixtures() {
  const role = process.env.PAYTRAIL_PREVIEW_ROLE || "owner";
  const users = { owner: id(1), manager: id(2), finance: id(3), junior_finance: id(4) };
  const user = { id: users[role], email: { owner: "tolu@adeyemistudio.ng", manager: "kemi@adeyemistudio.ng", finance: "funmi@adeyemistudio.ng", junior_finance: "jide@adeyemistudio.ng" }[role], user_metadata: { full_name: { owner: "Tolu Adeyemi", manager: "Kemi Bello", finance: "Funmi Okafor", junior_finance: "Jide Musa" }[role] } };
  const BIZ = id(100);
  const tiers = [
    ["Free", "To get started", 0, 0, 5, 1, true, ["Quotes, invoices & receipts", "Online payments", "“Powered by Usetally” on documents"]],
    ["Solo", "For freelancers", 300000, 500, 50, 1, false, ["Online payments", "Hidden costs and profit per job", "Your logo and colours"]],
    ["Team", "For small companies", 1000000, 1500, 200, 5, true, ["Approvals for junior staff", "Choose who sees costs", "Online payments"]],
    ["Business", "For growing finance teams", 2000000, 3900, null, 15, true, ["Priority support", "Everything in Team"]],
  ];
  let n = 900;
  const plans = [];
  for (const [cur, idx] of [["NGN", 2], ["USD", 3]]) {
    for (const [i, t] of tiers.entries()) {
      for (const interval of t[idx] === 0 ? ["month"] : ["month", "year"]) {
        const price = interval === "year" ? t[idx] * 10 : t[idx];
        plans.push({ id: id(++n), name: t[0], tagline: interval === "year" ? `${t[1]}, billed yearly` : t[1], price_minor: price, currency: cur, billing_interval: interval,
          document_limit: t[4], seat_limit: t[5], allow_company: t[6], features: interval === "year" ? ["2 months free", ...t[7].slice(0, 2)] : t[7], active: true, sort_order: (cur === "NGN" ? 10 : 50) + i * 10 + (interval === "year" ? 1 : 0) });
      }
    }
  }
  plans.push({ id: id(999), name: "Founding", tagline: "Founding customer: Team features, price locked for life", price_minor: 6000000, currency: "NGN", billing_interval: "year", document_limit: 200, seat_limit: 5, allow_company: true, features: ["Founding customer: price locked for life"], active: false, sort_order: 5, spots: 100 });
  const teamPlan = plans.find((p) => p.name === "Team" && p.currency === "NGN" && p.billing_interval === "month");
  const business = {
    id: BIZ, kind: "company", name: "Adeyemi Studio", legal_name: "Adeyemi Studio Ltd", email: "hello@adeyemistudio.ng", phone: "+234 803 555 0142",
    website: "adeyemistudio.ng", address: "14 Harbour Way", city: "", country: process.env.PAYTRAIL_PREVIEW_COUNTRY || "", postcode: "LA-03-A01-BC-02", postcode_area: "Lagos Island, Lagos", postcode_verified_at: daysAgo(3), tax_id: "23456789-0001",
    document_prefs: process.env.PAYTRAIL_PREVIEW_TEMPLATE
      ? Object.fromEntries(["quote", "invoice", "receipt"].map((k) => [k, { template: process.env.PAYTRAIL_PREVIEW_TEMPLATE, paper: process.env.PAYTRAIL_PREVIEW_PAPER || "a4", layout: {} }]))
      : process.env.PAYTRAIL_PREVIEW_RECEIPT_TEMPLATE ? { receipt: { template: process.env.PAYTRAIL_PREVIEW_RECEIPT_TEMPLATE, paper: "a5", layout: {} } } : {},
    logo_path: process.env.PAYTRAIL_PREVIEW_LOGO || null, signature_path: process.env.PAYTRAIL_PREVIEW_SIGNATURE || null, signatory_name: process.env.PAYTRAIL_PREVIEW_SIGNATURE ? "Tolu Adeyemi" : null, signatory_title: process.env.PAYTRAIL_PREVIEW_SIGNATURE ? "Managing Director" : null, brand_color: "#0E9384", currency: "NGN", tax_label: "VAT", tax_rate: 7.5, region: process.env.PAYTRAIL_PREVIEW_REGION || "", tax2_label: "", tax2_rate: 0, ...previewTax(),
    quote_prefix: "QT", invoice_prefix: "INV", receipt_prefix: "RCT", quote_seq: 18, invoice_seq: 11, receipt_seq: 9,
    quote_validity_days: 14, invoice_due_days: 7, default_terms: "70% deposit to start, balance on delivery. Prices valid for the period stated.",
    footer_note: "Thank you for choosing Adeyemi Studio · RC 1876543", bank_name: "GTBank", bank_account_name: "Adeyemi Studio Ltd", bank_account_number: "0123456789",
    reminders_enabled: true, email_template_invoice: "",
    require_approval: true, plan_id: teamPlan.id, subscription_status: process.env.PAYTRAIL_PREVIEW_TRIAL ? "trialing" : "active", trial_documents_used: 1, trial_ends_at: null,
    current_period_end: day(19), onboarded_at: process.env.PAYTRAIL_PREVIEW_ONBOARDING === "1" ? null : daysAgo(60), created_at: daysAgo(60), plans: teamPlan,
  };
  const members = [
    { business_id: BIZ, user_id: users.owner, role: "owner", can_view_costs: true, full_name: "Tolu Adeyemi", email: "tolu@adeyemistudio.ng", created_at: daysAgo(60), businesses: business },
    { business_id: BIZ, user_id: users.manager, role: "manager", can_view_costs: true, full_name: "Kemi Bello", email: "kemi@adeyemistudio.ng", created_at: daysAgo(50), businesses: business },
    { business_id: BIZ, user_id: users.finance, role: "finance", can_view_costs: true, full_name: "Funmi Okafor", email: "funmi@adeyemistudio.ng", created_at: daysAgo(40), businesses: business },
    { business_id: BIZ, user_id: users.junior_finance, role: "junior_finance", can_view_costs: false, full_name: "Jide Musa", email: "jide@adeyemistudio.ng", created_at: daysAgo(20), businesses: business },
  ];
  const customers = [
    { id: id(201), business_id: BIZ, name: "Chioma Obi", company: "Obi Foods Ltd", email: "chioma@obifoods.ng", phone: "+234 802 111 2233", address: "5 Awolowo Rd, Ikoyi", postcode: "LA-04-B22-KT-05", postcode_area: "Ikoyi, Lagos", postcode_verified_at: daysAgo(5), notes: "Prefers WhatsApp", archived_at: null, created_at: daysAgo(55) },
    { id: id(202), business_id: BIZ, name: "Emeka Nwosu", company: "Kora Logistics", email: "emeka@koralogistics.com", phone: "+234 805 444 9087", address: "Plot 9, Trans-Amadi, Port Harcourt", notes: "", archived_at: null, created_at: daysAgo(45) },
    { id: id(203), business_id: BIZ, name: "Aisha Bello", company: "Bloom Skincare", email: "aisha@bloomskin.co", phone: "+234 809 222 1010", address: "Wuse 2, Abuja", notes: "", archived_at: null, created_at: daysAgo(30) },
    { id: id(204), business_id: BIZ, name: "Segun Ade", company: "", email: "segun.ade@gmail.com", phone: "+234 701 333 4545", address: "", notes: "", archived_at: null, created_at: daysAgo(12) },
  ];
  const base = { business_id: BIZ, currency: "NGN", tax_label: "VAT", tax_rate: 7.5, tax2_label: "", tax2_rate: 0, tax2_minor: 0, discount_minor: 0, notes: "", terms: business.default_terms, source_quote_id: null, converted_invoice_id: null, accepted_at: null, accepted_name: "", declined_at: null, decline_reason: "", viewed_at: null, paid_at: null, voided_at: null, approved_by: null, submitted_by: null };
  const mk = (n, o) => {
    const sub = o.items.reduce((s, i) => s + i[1] * i[2], 0);
    const disc = o.discount_minor || 0;
    const tax = Math.round((sub - disc) * 0.075);
    const c = customers.find((x) => x.id === o.customer_id);
    return { customer_tax_id: base.customer_company ? "21876543-0001" : "", ...base, id: id(n), access_token: tok(n), subtotal_minor: sub, tax_minor: tax, total_minor: sub - disc + tax, amount_paid_minor: 0,
      customer_name: c.name, customer_company: c.company, customer_email: c.email, customer_phone: c.phone, customer_address: c.address, created_by: users.owner, ...o };
  };
  const docs = [
    mk(301, { kind: "quote", number: "QT-0018", title: "Brand refresh & website for Bloom", customer_id: id(203), status: "sent", issue_date: day(-2), valid_until: day(12), sent_at: daysAgo(2), created_at: daysAgo(3),
      items: [["Brand identity refresh (logo, colours, type)", 1, 45000000], ["Website design & build, 6 pages", 1, 85000000], ["Product photography, 20 SKUs", 20, 1500000]], discount_minor: 5000000, notes: "Timeline: 4 weeks from deposit." }),
    mk(302, { kind: "quote", number: "QT-0017", title: "Fleet tracking dashboard", customer_id: id(202), status: "accepted", issue_date: day(-9), valid_until: day(5), sent_at: daysAgo(9), viewed_at: daysAgo(8), accepted_at: daysAgo(6), accepted_name: "Emeka Nwosu", created_at: daysAgo(10),
      items: [["Dashboard UX & UI design", 1, 60000000], ["Front-end build", 1, 90000000]] }),
    mk(303, { kind: "quote", number: "QT-0016", title: "Social media kit", customer_id: id(204), status: "pending_approval", issue_date: day(0), valid_until: day(14), created_at: daysAgo(0), created_by: users.junior_finance, submitted_by: users.junior_finance,
      items: [["Instagram templates, 12", 12, 1250000], ["Story highlight covers", 1, 3500000]] }),
    mk(304, { kind: "quote", number: "QT-0015", title: "Menu redesign", customer_id: id(201), status: "declined", issue_date: day(-20), valid_until: day(-6), sent_at: daysAgo(20), declined_at: daysAgo(15), decline_reason: "Over budget this quarter", created_at: daysAgo(21),
      items: [["Menu design, 3 versions", 3, 7500000]] }),
    mk(311, { customer_postcode: "LA-04-B22-KT-05", delivery_address: "Obi Foods warehouse, 12 Creek Rd, Apapa", delivery_postcode: "LA-07-C11-AP-09", delivery_postcode_area: "Apapa, Lagos", delivery_contact: "Emeka · 0803 555 0199", kind: "invoice", number: "INV-0011", title: "Packaging design: phase 2", customer_id: id(201), status: "partially_paid", issue_date: day(-5), due_date: day(2), sent_at: daysAgo(5), viewed_at: daysAgo(4), amount_paid_minor: 25000000, created_at: daysAgo(5),
      items: [["Packaging artwork, 4 SKUs", 4, 9500000], ["Print-ready files & proofs", 1, 15000000]] }),
    mk(312, { kind: "invoice", number: "INV-0010", title: "Website maintenance, Q3", customer_id: id(202), status: "viewed", issue_date: day(-21), due_date: day(-14), sent_at: daysAgo(21), viewed_at: daysAgo(19), created_at: daysAgo(21),
      items: [["Monthly maintenance retainer", 3, 12000000]] }),
    mk(313, { kind: "invoice", number: "INV-0009", title: "Logo design", customer_id: id(204), status: "paid", issue_date: day(-12), due_date: day(-5), sent_at: daysAgo(12), paid_at: daysAgo(10), created_at: daysAgo(12),
      items: [["Logo design, 3 concepts", 1, 18000000]] }),
    mk(314, { kind: "invoice", number: "INV-0008", title: "Fleet dashboard: deposit", customer_id: id(202), status: "draft", created_via: "ChatGPT", issue_date: day(0), due_date: day(7), created_at: daysAgo(0),
      items: [["70% deposit: fleet tracking dashboard", 1, 105000000]] }),
  ];
  docs[6].amount_paid_minor = docs[6].total_minor;
  const items = docs.flatMap((d) => d.items.map(([description, quantity, unit_price_minor], i) => ({ id: `${d.id}-i${i}`, document_id: d.id, business_id: BIZ, description, details: i === 0 && d.kind === "quote" ? "Includes two rounds of revisions." : "", quantity, unit_price_minor, sort_order: i })));
  const cost = (doc, label, category, amount, i) => ({ id: `${id(doc)}-c${i}`, document_id: id(doc), business_id: BIZ, label, category, amount_minor: amount, note: "", sort_order: i });
  const costs = [
    cost(301, "Freelance photographer (2 days)", "labour", 12000000, 0), cost(301, "Data: MTN 200GB", "data", 3000000, 1), cost(301, "Generator diesel", "electricity", 4500000, 2), cost(301, "Adobe & Figma seats", "subscription", 2500000, 3), cost(301, "Studio transport", "transport", 1500000, 4),
    cost(302, "Contract front-end developer", "labour", 40000000, 0), cost(302, "Data & hosting", "data", 2500000, 1),
    cost(311, "Print proofs", "materials", 3500000, 0), cost(311, "Dispatch rider", "transport", 600000, 1),
    cost(313, "Font licence", "subscription", 2200000, 0), cost(313, "Data", "data", 800000, 1),
  ];
  const payments = [
    { id: id(401), business_id: BIZ, document_id: id(313), method: "flutterwave", reference: "FLW-MOCK-88213", amount_minor: docs[6].total_minor, currency: "NGN", paid_at: daysAgo(10), note: "", attempt_id: null, recorded_by: null },
    { id: id(402), business_id: BIZ, document_id: id(311), method: "bank_transfer", reference: "GTB/TRF/55021", amount_minor: 25000000, currency: "NGN", paid_at: daysAgo(3), note: "Deposit", recorded_by: users.finance, wht_minor: 1250000, documents: { number: "INV-0011", customer_name: "Chioma Obi", customer_company: "Obi Foods Ltd" } },
    { id: id(403), business_id: BIZ, document_id: id(900), method: "bachs", reference: "ch_82hd73", amount_minor: 32250000, currency: "NGN", paid_at: daysAgo(40), note: "" },
    { id: id(404), business_id: BIZ, document_id: id(901), method: "bank_transfer", reference: "", amount_minor: 54000000, currency: "NGN", paid_at: daysAgo(70), note: "" },
  ];
  const receipts = [
    { id: id(501), business_id: BIZ, document_id: id(313), payment_id: id(401), number: "RCT-0009", amount_minor: docs[6].total_minor, currency: "NGN", balance_after_minor: 0, access_token: tok(7), issued_at: daysAgo(10), template: "signature", paper: "a5" },
    { id: id(502), business_id: BIZ, document_id: id(311), payment_id: id(402), number: "RCT-0010", amount_minor: 25000000, currency: "NGN", balance_after_minor: docs[4].total_minor - 25000000, access_token: tok(8), issued_at: daysAgo(3), wht_minor: 1250000 },
  ];
  for (const p of payments) {
    p.documents = docs.find((d) => d.id === p.document_id) || { id: p.document_id, number: "INV-0005", customer_name: "Obi Foods Ltd", customer_company: "Obi Foods Ltd", kind: "invoice" };
    p.receipts = receipts.filter((r) => r.payment_id === p.id);
  }
  const act = (n, docId, actor, action, ago, detail = {}) => ({ id: n, business_id: BIZ, document_id: docId, actor_label: actor, action, created_at: new Date(Date.now() - ago * 60000).toISOString(), detail, documents: ((d) => d ? { number: d.number, kind: d.kind, customer_name: d.customer_name, customer_company: d.customer_company, total_minor: d.total_minor, currency: d.currency } : null)(docs.find((d) => d.id === docId)) });
  const activity = [
    act(1, id(303), "Jide Musa", "document.submitted", 25), act(2, id(303), "Jide Musa", "document.created", 40),
    act(3, id(311), "Funmi Okafor", "payment.recorded", 60 * 70, { amount_minor: 25000000 }), act(4, id(301), "Aisha Bello", "document.viewed", 60 * 30),
    act(5, id(301), "Tolu Adeyemi", "document.sent", 60 * 48), act(6, id(302), "Emeka Nwosu", "quote.accepted", 60 * 24 * 6),
    act(7, id(313), "Flutterwave", "payment.recorded", 60 * 24 * 10, { amount_minor: docs[6].total_minor }), act(8, id(301), "Tolu Adeyemi", "document.created", 60 * 72),
    // INV-0010: a full send-sheet story (created → sent by email → emailed → opened → reminder)
    act(9, id(312), "Tolu Adeyemi", "document.created", 60 * 24 * 21 + 30), act(10, id(312), "Tolu Adeyemi", "document.sent", 60 * 24 * 21, { channel: "email" }),
    act(11, id(312), "Tolu Adeyemi", "document.emailed", 60 * 24 * 21 - 1, { channel: "email", to: "emeka@koralogistics.com", cc: ["accounts@koralogistics.com"] }),
    act(12, id(312), "Emeka Nwosu", "document.viewed", 60 * 24 * 19), act(13, id(312), "Tolu Adeyemi", "document.shared", 60 * 24 * 15, { channel: "whatsapp" }),
    act(14, id(312), "Usetally", "document.reminder_sent", 60 * 24 * 7),
  ];
  const connections = [
    { business_id: BIZ, provider: "flutterwave", mode: "test", key_hint: "4f2X", enabled: true, payment_confirmed_at: daysAgo(30), webhook_confirmed_at: daysAgo(30), last_test_reference: "PTTEST-1", last_error: "", last_event_at: daysAgo(10), updated_at: daysAgo(30) },
    { business_id: BIZ, provider: "bachs", mode: "test", key_hint: "a91c", enabled: true, payment_confirmed_at: daysAgo(1), webhook_confirmed_at: null, last_test_reference: "PTTEST-2", last_error: "", last_event_at: null, updated_at: daysAgo(1) },
  ];
  const tables = {
    profiles: [{ user_id: user.id, full_name: user.user_metadata.full_name, active_business_id: BIZ, tour_done_at: process.env.PAYTRAIL_PREVIEW_TOUR === "1" ? null : "2026-10-01T00:00:00Z" }],
    memberships: members,
    platform_admins: role === "owner" && process.env.PAYTRAIL_PREVIEW_COFOUNDER !== "1" ? [{ user_id: users.owner }] : [],
    businesses: [business, { ...business, id: id(101), name: "Kunle Okoro Photography", kind: "freelancer", subscription_status: "trialing", plan_id: null, plans: null, created_at: daysAgo(2), email: "kunle@okoro.photo" }, { ...business, id: id(102), name: "Greenfield Consulting", subscription_status: "past_due", plans: plans.find((p) => p.name === "Business"), plan_id: plans.find((p) => p.name === "Business").id, created_at: daysAgo(90), email: "accounts@greenfield.ng" }],
    customers, documents: process.env.PAYTRAIL_PREVIEW_EMPTY === "1" ? [] : docs, document_items: items, document_costs: costs,
    cost_presets: [{ id: id(601), business_id: BIZ, label: "Data: MTN 200GB monthly", category: "data", amount_minor: 3000000 }, { id: id(602), business_id: BIZ, label: "Generator diesel (per week)", category: "electricity", amount_minor: 4500000 }, { id: id(603), business_id: BIZ, label: "Adobe CC + Figma", category: "subscription", amount_minor: 2500000 }],
    payments, receipts: process.env.PAYTRAIL_PREVIEW_EMPTY === "1" ? [] : receipts, activity, payment_connections: process.env.PAYTRAIL_PREVIEW_NO_GATEWAY === "1" ? [] : connections, plans,
    // AI assistants: ChatGPT registered, Claude connected (Settings → AI & MCP, /oauth/authorize)
    announcements: [{ id: id(961), title: "Usetally now works inside ChatGPT (beta)", body: "You can now create quotes and invoices, send them, record payments and check what you're owed just by chatting with ChatGPT. It works with Claude and Grok too.\n\nIt's in beta.", link_href: "/app/settings/ai", link_label: "Set it up", active: true, published_at: daysAgo(0), emailed_at: null, email_sent: 0, created_at: daysAgo(0) }],
    oauth_clients: [{ id: "preview-chatgpt", kind: "dcr", name: "ChatGPT", redirect_uris: ["https://chatgpt.com/connector_platform_oauth_redirect"], fetched_at: null }],
    ai_connections: [
      { id: id(951), business_id: BIZ, user_id: users.owner, client_id: "preview-claude", app_name: "Claude", app_host: "claude.ai", scope: "read write", created_at: daysAgo(3), last_used_at: daysAgo(0), revoked_at: null },
      { id: id(952), business_id: BIZ, user_id: users.finance, client_id: "preview-chatgpt", app_name: "ChatGPT", app_host: "chatgpt.com", scope: "read", created_at: daysAgo(9), last_used_at: null, revoked_at: null },
    ],
    products: [
      ["Logo design, 3 concepts", "Three directions, two rounds of changes", "job", 18000000, "standard"],
      ["Website page (design & build)", "", "page", 15000000, "standard"],
      ["Product photography", "Studio shot on white, edited", "SKU", 1500000, "standard"],
      ["Monthly maintenance retainer", "Updates, backups and fixes", "month", 12000000, "standard"],
      ["Printed brochures (A5)", "", "100 copies", 4500000, "zero"],
    ].map(([name, description, unit, price, vat], i) => ({ id: id(1101 + i), business_id: BIZ, name, description, unit, unit_price_minor: price, vat_category: vat, archived_at: null, created_at: daysAgo(30 - i), updated_at: daysAgo(10 - i) })),
    reminder_rules: [
      [-3, "Reminder: invoice {number} is due on {due_date}", "Hi {client},\n\nA friendly reminder that invoice {number} for {amount} is due on {due_date}. You can view and pay it here: {link}\n\nThank you."],
      [0, "Invoice {number} is due today", "Hi {client},\n\nInvoice {number} for {amount} is due today. You can view and pay it here: {link}\n\nThank you."],
      [7, "Invoice {number} is now overdue", "Hi {client},\n\nInvoice {number} for {amount} was due on {due_date} and is still unpaid. Please pay it here: {link}\n\nIf you have already paid, thank you, and please ignore this message."],
    ].map(([offset_days, subject, message], i) => ({ id: id(1201 + i), business_id: BIZ, offset_days, enabled: true, subject, message })),
    reminder_log: [{ document_id: id(1), rule_id: id(1203), business_id: BIZ, sent_at: daysAgo(2), status: "sent", detail: "" }],
    invitations: [{ id: id(701), business_id: BIZ, email: "ngozi@adeyemistudio.ng", role: "finance", can_view_costs: true, expires_at: day(5), created_at: daysAgo(2), accepted_at: null, revoked_at: null }],
    subscription_payments: [...(process.env.PAYTRAIL_PREVIEW_GIFT === "1" ? [{ id: id(802), business_id: BIZ, plan_id: teamPlan.id, method: "free_access", reference: "community", amount_minor: 0, currency: "NGN", period_start: new Date().toISOString(), period_end: new Date(Date.now() + 365 * 86400_000).toISOString(), created_at: new Date().toISOString(), plans: teamPlan }] : []), ...(process.env.PAYTRAIL_PREVIEW_TRIAL ? [] : [{ id: id(801), business_id: BIZ, plan_id: teamPlan.id, method: "bachs", reference: "PTSUB-1", amount_minor: 1500000, currency: "NGN", period_start: daysAgo(11), period_end: day(19), created_at: daysAgo(11), plans: teamPlan }])],
    document_files: [
      { id: id(901), business_id: BIZ, document_id: id(301), name: "Signed contract - Bello Interiors.pdf", content_type: "application/pdf", size_bytes: 842000, shared: true, uploaded_by: users.owner, uploaded_by_name: "Tolu Adeyemi", created_at: daysAgo(2), storage_key: "x" },
      { id: id(902), business_id: BIZ, document_id: id(301), name: "Delivery note 0412.jpg", content_type: "image/jpeg", size_bytes: 1630000, shared: false, uploaded_by: users.owner, uploaded_by_name: "Funmi Okafor", created_at: daysAgo(1), storage_key: "y" },
    ],
    // a customer who pressed "I've sent it" on INV-0011
    payment_claims: process.env.PAYTRAIL_PREVIEW_EMPTY === "1" ? [] : [{ id: id(951), business_id: BIZ, document_id: id(311), amount_minor: 15000000, currency: "NGN", payer_name: "Chioma Obi", paid_on: daysAgo(0).slice(0, 10), note: "Paid from GTBank", file_id: id(952), status: "pending", reply: "", created_at: daysAgo(0), documents: { number: "INV-0011" } }],
    // VAT returns and a consultant, so "File & pay for me" can be seen
    tax_consultants: [{ id: id(971), name: "Tolu Bello", firm: "Bello & Co Tax", email: "tolu@bellotax.ng", phone: "+234 803 000 1111", citn_number: "CITN/12345", active: true, access_token: "c".repeat(48), created_at: daysAgo(30) }],
    vat_returns: [
      { id: id(972), business_id: BIZ, period: new Date(Date.now() - 32 * 86400000).toISOString().slice(0, 7), currency: "NGN", vat_minor: 3225000, sales_minor: 43000000, status: "requested", mode: "assisted", consultant_id: id(971), requested_at: daysAgo(1), requested_by_name: "Tolu Adeyemi", request_note: "We had one refund this month", amount_due_minor: null, payment_reference: "", filing_reference: "" },
      { id: id(973), business_id: BIZ, period: new Date(Date.now() - 62 * 86400000).toISOString().slice(0, 7), currency: "NGN", vat_minor: 2810000, sales_minor: 37466700, status: "done", mode: "assisted", consultant_id: id(971), requested_at: daysAgo(35), requested_by_name: "Tolu Adeyemi", filed_at: daysAgo(33), filed_by_name: "Tolu Bello (tax consultant)", amount_due_minor: 2810000, payment_reference: "RRR-2201-8841", filing_reference: "VAT/2026/0917", done_at: daysAgo(32) },
    ],
    vat_return_files: [{ id: id(974), return_id: id(973), business_id: BIZ, kind: "acknowledgement", name: "ack.pdf", content_type: "application/pdf", size_bytes: 1000, storage_key: "k", uploaded_by_name: "Tolu Bello", created_at: daysAgo(33) }],
    // health checks and log, so the admin Health page can be seen
    monitor_state: [
      { check_key: "auth", status: "ok", detail: "Supabase Auth is answering.", changed_at: daysAgo(3), checked_at: daysAgo(0) },
      { check_key: "database", status: "ok", detail: "Answering in 84 ms.", changed_at: daysAgo(3), checked_at: daysAgo(0) },
      { check_key: "email", status: "ok", detail: "Sendbyte is answering · sending as hello@usetally.cc.", changed_at: daysAgo(0), checked_at: daysAgo(0) },
      { check_key: "email_dns", status: "down", detail: "Fix in your DNS (e.g. Namecheap → Advanced DNS): sb._domainkey.usetally.cc doesn't hold Sendbyte's DKIM key (it holds \"v=DMARC1; p=none; rua=mailto:d…\").", changed_at: daysAgo(0), checked_at: daysAgo(0) },
      { check_key: "storage", status: "ok", detail: "Cloudflare R2 is answering.", changed_at: daysAgo(5), checked_at: daysAgo(0) },
      { check_key: "live:email", status: "down", detail: "Couldn't reach Sendhiiv: it took too long to answer.", changed_at: daysAgo(0), checked_at: daysAgo(0), alerted_at: daysAgo(0) },
    ],
    monitor_events: [
      { id: id(961), kind: "check:email_dns", detail: "Broken: sb._domainkey.usetally.cc doesn't hold Sendbyte's DKIM key.", created_at: daysAgo(0) },
      { id: id(962), kind: "email", detail: "Couldn't reach Sendhiiv: it took too long to answer. (to 1 recipient: \"••• ••• is your Usetally sign-up code\")", created_at: daysAgo(0) },
      { id: id(963), kind: "payments", detail: "A customer couldn't start a Flutterwave payment: timeout", created_at: daysAgo(1) },
    ],
    platform_viewers: [{ email: "chima@usetally.cc", note: "Co-founder, growth", can_manage: true, created_at: "2026-11-08T00:00:00Z" }],
    platform_settings: [{ id: true, trial_mode: "days", trial_documents: 2, trial_days: 14, billing_provider: "bachs", billing_key_hint: "9d1e", support_email: "billing@paytrail.app", community_enabled: true, community_link: "https://chat.whatsapp.com/PreviewExampleLink", community_batches: ["Batch 1", "Batch 2"], community_rules: "Be respectful. No spam or unsolicited adverts. Keep posts about business.",
      ...(process.env.PAYTRAIL_PREVIEW_WA === "off" ? {} : {
        wa_enabled: process.env.PAYTRAIL_PREVIEW_WA !== "connected", wa_account_sid: "AC" + "0".repeat(32), wa_auth_token_enc: encryptSecret("0".repeat(32)), wa_token_hint: "0000", wa_from: "+14155238886", wa_account_name: "Usetally", wa_checked_at: daysAgo(1),
        wa_tpl_invoice: "HX" + "1".repeat(32), wa_tpl_quote: "HX" + "2".repeat(32), wa_tpl_receipt: "", wa_ai_provider: "gemini", wa_ai_key_enc: encryptSecret("AIzaPreviewKey000000000000000000"), wa_ai_key_hint: "view", wa_ai_model: "", wa_ai_checked_at: daysAgo(1),
      }) }],
    community_signups: [
      { id: id(1201), name: "Chiamaka Eze", email: "chiamaka@example.com", phone: "0803 555 0101", batch: "Batch 2", business_name: "Eze Bakes", stage: "Growing (1–3 years)", token: "preview-token-aaaaaaaaaaaaaaaa1", created_at: daysAgo(2), emailed_at: daysAgo(2), reminders: 1, clicked_at: null, stopped_at: null },
      { id: id(1202), name: "Tunde Bello", email: "tunde@example.com", phone: "0805 555 0102", batch: "Batch 2", business_name: "Bello Logistics", stage: "Just started (under 1 year)", token: "preview-token-aaaaaaaaaaaaaaaa2", created_at: daysAgo(1), emailed_at: daysAgo(1), reminders: 0, clicked_at: daysAgo(1), stopped_at: null },
      { id: id(1203), name: "Amina Yusuf", email: "amina@example.com", phone: "0807 555 0103", batch: "Batch 1", business_name: "Amina Couture", stage: "Established (3+ years)", token: "preview-token-aaaaaaaaaaaaaaaa3", created_at: daysAgo(0), emailed_at: daysAgo(0), reminders: 0, clicked_at: null, stopped_at: null },
    ],
    whatsapp_links: [{ id: id(971), phone: "2348035550142", user_id: users.owner, business_id: BIZ, linked_at: daysAgo(4), last_seen_at: daysAgo(0), businesses: { name: "Adeyemi Studio" } }],
    whatsapp_messages: [
      ...Array.from({ length: 23 }, (_, i) => ({ id: id(1000 + i), phone: "2348035550142", direction: "in", business_id: BIZ, created_at: daysAgo(i % 6) })),
      ...Array.from({ length: 6 }, (_, i) => ({ id: id(1100 + i), phone: "2348011112222", direction: "customer", business_id: BIZ, created_at: daysAgo(i) })),
    ],
  };
  const paidMonth = docs.filter((d) => d.kind === "invoice" && d.status === "paid");
  const rpc = (name, args) => {
    if (name === "app_context") {
      const mems = tables.memberships.filter((m) => m.user_id === user.id).map(({ business_id, role, can_view_costs, full_name, email, businesses: b }) =>
        ({ business_id, role, can_view_costs, full_name, email, businesses: { id: b.id, name: b.name, kind: b.kind, logo_path: b.logo_path, brand_color: b.brand_color } }));
      const profile = tables.profiles.find((p) => p.user_id === user.id) || null;
      const active = mems.find((m) => m.business_id === profile?.active_business_id) || mems[0];
      const biz = active ? tables.businesses.find((b) => b.id === active.business_id) : null;
      return { profile, memberships: mems, is_admin: tables.platform_admins.some((a) => a.user_id === user.id), business: biz, allowance: biz ? rpc("business_allowance", { target: biz.id }) : null };
    }
    if (name === "funnel_progress") return previewFunnel();
    if (name === "plan_spots_left") return 87;
    // paid features: none on the Free preview, everything otherwise
    if (name === "business_features") return process.env.PAYTRAIL_PREVIEW_FREE === "1" ? [] : ["ai_full", "auto_reminders", "scheduled_sending", "premium_templates", "whatsapp"];
    if (name === "business_allowance" && process.env.PAYTRAIL_PREVIEW_FREE === "1") return { allowed: true, reason: "free", used: 3, limit: 5, free: true, ended: "trial_used" };
    if (name === "business_allowance") return business.subscription_status === "trialing" ? { allowed: true, reason: "trial", used: 1, limit: 2, mode: "documents" } : { allowed: true, reason: "plan", used: 37, limit: 150 };
    if (name === "business_summary") return {
      outstanding_minor: docs[4].total_minor - 25000000 + docs[5].total_minor, overdue_minor: docs[5].total_minor, overdue_count: 1,
      collected_month_minor: docs[6].total_minor + 25000000, collected_last_month_minor: 32250000, open_quotes_minor: docs[0].total_minor, open_quotes_count: 1,
      awaiting_approval: 1, paid_month_revenue_minor: paidMonth.reduce((s, d) => s + d.subtotal_minor, 0), paid_month_costs_minor: role === "junior_finance" ? null : 3000000,
      monthly: ["May", "Jun", "Jul", "Aug", "Sep", "Oct"].map((m, i) => ({ month: m, collected_minor: [42000000, 61000000, 38000000, 54000000, 32250000, docs[6].total_minor + 25000000][i] })),
    };
    // local preview only: sample totals so the home page section can be seen
    if (name === "feedback_mark_read" || name === "usage_add") return true;
    if (name === "public_stats") return { users: 1284, businesses: 412, ngn_minor: 18645000000, usd_minor: 3482500, payments: 2310 };
    if (name === "is_platform_viewer") return true;
    if (name === "is_platform_manager") return true;
    if (name === "plan_usage") return [];
    if (name === "delete_plan") return null;
    if (name === "founder_customers") {
      const all = [
        { id: "c1", name: "Adaeze Studio", kind: "freelancer", owner_name: "Adaeze Okafor", owner_email: "adaeze@gmail.com", email: "hello@adaezestudio.ng", phone: "0803 555 0142", country: "Nigeria", plan: "Pro", status: "active", joined: "2026-10-02T10:00:00Z", documents_sent: 46 },
        { id: "c2", name: "Kola Logistics Ltd", kind: "company", owner_name: "Kola Adeyemi", owner_email: "kola@kolalogistics.com", email: "kola@kolalogistics.com", phone: "+234 802 111 2233", country: "Nigeria", plan: "Team", status: "active", joined: "2026-10-11T10:00:00Z", documents_sent: 212 },
        { id: "c3", name: "Brightside Prints", kind: "freelancer", owner_name: "Tunde Bello", owner_email: "tunde.bello@yahoo.com", email: "", phone: "0812 000 4455", country: "Nigeria", plan: null, status: "trialing", joined: "2026-11-09T10:00:00Z", documents_sent: 3 },
        { id: "c4", name: "Mara Creative", kind: "freelancer", owner_name: "Mara Jensen", owner_email: "mara@maracreative.co", email: "studio@maracreative.co", phone: "", country: "Ghana", plan: null, status: "canceled", joined: "2026-09-20T10:00:00Z", documents_sent: 18 },
      ];
      const q = String(args?.p_search || "").toLowerCase();
      const rows = all.filter((r) => !q || [r.name, r.owner_email, r.email, r.phone, r.owner_name].join(" ").toLowerCase().includes(q));
      return { total: rows.length, rows };
    }
    if (name === "founder_sent_counts") return { quotes: { month: 312, last_month: 286, all: 2410 }, invoices: { month: 1828, last_month: 1699, all: 13205 }, receipts: { month: 1204, last_month: 1131, all: 8870 }, pos_sales: { month: 640, last_month: 0, all: 640 } };
    if (name === "founder_summary") {
      const months = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
      const rev = [41500000, 56000000, 68500000, 79000000, 101000000, 118500000], sign = [14, 19, 23, 21, 30, 17];
      return {
        businesses: 128, companies: 41, trialing: 37, paying: 79, lapsed: 12, signups_month: 17, signups_last_month: 30, documents_month: 2140, documents_last_month: 1985,
        revenue_month: { NGN: 118500000 }, revenue_last_month: { NGN: 101000000 }, revenue_all: { NGN: 464500000, USD: 12000 },
        months: months.map((month, i) => ({ month, signups: sign[i], payments: Math.round(rev[i] / 750000), revenue: { NGN: rev[i] } })),
        plans: [{ name: "Pro", businesses: 46 }, { name: "Team", businesses: 21 }, { name: "Starter", businesses: 12 }],
        gateway: { provider: "bachs", connected: true, mode: "live" },
        checkouts_month: { started: 31, paid: 24, unfinished: 5, open: 2 },
        recent_payments: [
          { business: "Adaeze Studio", plan: "Pro", amount_minor: 500000, currency: "NGN", method: "bachs", at: "2026-11-07T15:20:00Z" },
          { business: "Kola Logistics", plan: "Team", amount_minor: 750000, currency: "NGN", method: "bachs", at: "2026-11-06T10:02:00Z" },
          { business: "Brightside Prints", plan: "Pro", amount_minor: 500000, currency: "NGN", method: "bank_transfer", at: "2026-11-05T09:41:00Z" },
        ],
        unpaid: [{ business: "Tunde Bakes", plan: "Pro", amount_minor: 500000, currency: "NGN", at: "2026-11-02T18:10:00Z", reason: "Checkout expired" }],
      };
    }
    if (name === "platform_summary") return { businesses: 128, companies: 41, trialing: 37, active: 79, past_due: 12, documents_month: 2140, subscription_revenue_month: { NGN: 118500000 } };
    return null;
  };
  // Ideas & help and Admin → Usage: sample conversations and time (preview only)
  {
    const t1 = id(950), t2 = id(951), t3 = id(952);
    const biz = { id: BIZ, name: business.name };
    tables.feedback_threads = [
      { id: t1, business_id: BIZ, user_id: user.id, author_name: user.user_metadata.full_name, author_email: user.email, kind: "feature", subject: "Send invoices straight to WhatsApp", status: "planned", page: "/app/invoices/:id", unread_admin: false, unread_user: true, created_at: daysAgo(3), last_message_at: daysAgo(0.2), businesses: biz },
      { id: t2, business_id: BIZ, user_id: user.id, author_name: user.user_metadata.full_name, author_email: user.email, kind: "problem", subject: "Logo looks blurry on 58 mm receipts", status: "open", page: "/app/receipts/:id", unread_admin: true, unread_user: false, created_at: daysAgo(1), last_message_at: daysAgo(1), businesses: biz },
      { id: t3, business_id: BIZ, user_id: id(3), author_name: "Funmi Okafor", author_email: "funmi@adeyemistudio.ng", kind: "question", subject: "Can I add two bank accounts?", status: "done", page: "/app/settings", unread_admin: false, unread_user: false, created_at: daysAgo(9), last_message_at: daysAgo(8), businesses: biz },
    ];
    tables.feedback_messages = [
      { id: id(960), thread_id: t1, from_team: false, body: "Most of my clients live on WhatsApp. A button that sends the invoice link there with a short message would save me a lot of copying and pasting.", created_at: daysAgo(3) },
      { id: id(961), thread_id: t1, from_team: true, body: "Thanks Tolu, great idea. We're building it now and it should be ready in about two weeks. We'll let you know here.", created_at: daysAgo(0.2) },
      { id: id(962), thread_id: t2, from_team: false, body: "When I print on my 58 mm printer the logo comes out fuzzy. Text is fine.", created_at: daysAgo(1) },
      { id: id(963), thread_id: t3, from_team: false, body: "We use GTBank and Opay. Can both show on invoices?", created_at: daysAgo(9) },
      { id: id(964), thread_id: t3, from_team: true, body: "Yes: add the second one under Settings → Business & branding → Bank details.", created_at: daysAgo(8) },
    ];
    const AREAS = [["/app", 420], ["/app/invoices", 300], ["/app/invoices/new", 520], ["/app/invoices/:id", 260], ["/app/customers", 140], ["/app/payments", 180], ["/app/tax", 90], ["/app/settings", 60]];
    tables.usage_daily = [];
    const people = [[user.id, BIZ], [id(2), BIZ], [id(3), BIZ], [id(910), id(900)], [id(911), id(901)]];
    for (let k = 0; k < 30; k++) for (const [n, [u, b]] of people.entries()) {
      if ((k + n) % 4 === 3) continue;
      for (const [area, base] of AREAS) tables.usage_daily.push({ user_id: u, business_id: b, day: new Date(Date.now() - k * 86400000).toISOString().slice(0, 10), area, seconds: Math.round(base * (0.5 + ((k * 3 + n * 5 + area.length) % 9) / 8)) });
    }
  }
  // PAYTRAIL_PREVIEW_MARKETING=1: sample ads for Admin → Marketing (made-up, preview only)
  if (process.env.PAYTRAIL_PREVIEW_MARKETING === "1") {
    const today = new Date(); const d = (k) => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - k)).toISOString().slice(0, 10);
    const ADS = [
      { ad_id: "a1", ad_name: "Real profit", utm_content: "real_profit", utm_campaign: "ng_test_1", country: "NG", spend: 900, lpv: 40 },
      { ad_id: "a2", ad_name: "WhatsApp to invoice", utm_content: "whatsapp", utm_campaign: "ng_test_1", country: "NG", spend: 750, lpv: 28 },
      { ad_id: "a3", ad_name: "VAT sorted", utm_content: "vat", utm_campaign: "ng_test_1", country: "NG", spend: 650, lpv: 9 },
      { ad_id: "a4", ad_name: "Tally poster", utm_content: "tally", utm_campaign: "uk_test_1", country: "UK", spend: 1100, lpv: 22 },
    ];
    tables.marketing_settings = [{ id: true, kill_spend_no_signup: 3000, max_cost_per_signup: 1500, scale_min_signups: 3, ngn_per_usd: 1500, report_email: "tolu@usetally.cc", reports_enabled: true,
      meta_ad_account_id: "2167224513581774", meta_pixel_id: "1234567890123456", meta_access_token_hint: "…f3a9", last_sync_at: new Date(Date.now() - 40 * 60000).toISOString() }];
    tables.ad_insights = [];
    for (let k = 0; k < 14; k++) for (const a of ADS) tables.ad_insights.push({ date: d(k), ad_id: a.ad_id, ad_name: a.ad_name, adset_name: "", campaign_name: a.utm_campaign, utm_content: a.utm_content, utm_campaign: a.utm_campaign, country: a.country,
      spend: Math.round(a.spend * (0.7 + ((k * 7 + a.ad_id.charCodeAt(1)) % 6) / 10)), currency: "NGN", impressions: 4000, clicks: 120, link_clicks: 60 + k, landing_page_views: a.lpv, meta_registrations: 1, synced_at: new Date().toISOString() });
    const signups = { real_profit: 9, whatsapp: 4, vat: 0, tally: 2 };
    const extra = [];
    let n = 900;
    for (const [content, count] of Object.entries(signups)) for (let i = 0; i < count; i++) {
      const ad = ADS.find((a) => a.utm_content === content);
      extra.push({ id: id(n++), name: `Sample ${n}`, created_at: daysAgo((i * 1.3) % 6), utm_content: content, utm_campaign: ad.utm_campaign, trial_ends_at: day(10), subscription_status: "trialing" });
    }
    extra.push({ id: id(n++), name: "From X", created_at: daysAgo(2), utm_content: null, utm_campaign: null, trial_ends_at: day(10), subscription_status: "trialing" });
    tables.businesses = [...(tables.businesses || []), ...extra];
    tables.subscription_payments = [...(tables.subscription_payments || []),
      { id: id(870), business_id: extra[0].id, amount_minor: 1000000, currency: "NGN", method: "paystack", created_at: daysAgo(1), businesses: { utm_content: "real_profit", utm_campaign: "ng_test_1" } },
      { id: id(871), business_id: extra[1].id, amount_minor: 1000000, currency: "NGN", method: "paystack", created_at: daysAgo(3), businesses: { utm_content: "real_profit", utm_campaign: "ng_test_1" } }];
    tables.marketing_reports = [{ id: 1, sent_at: new Date(Date.now() - 40 * 60000).toISOString(), status: "sent", period: "6h", summary: { trigger: "cron", periods: { "6h": { signups: 3 } } } },
      { id: 2, sent_at: new Date(Date.now() - 6.7 * 3600000).toISOString(), status: "error", period: "6h", summary: { trigger: "cron", error: "Meta: Error validating access token (sample)" } }];
  }
  return { user, tables, rpc };
}
