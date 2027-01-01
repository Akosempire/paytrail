// "Your year on Usetally": the numbers and achievements for one business's
// year, worked out from its own documents, payments and activity. Pure: no
// database or Next.js imports, so it's easy to test.

import { formatMoney } from "@/lib/money";

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];

// the year people look back on: last year until the end of March, then this year
export function reviewYear(now = new Date()) {
  const d = lagos(now);
  return d.getUTCMonth() <= 2 ? d.getUTCFullYear() - 1 : d.getUTCFullYear();
}
// show the "your year" banner from 1 January to the end of February
export const bannerSeason = (now = new Date()) => lagos(now).getUTCMonth() <= 1;

// Lagos time (UTC+1, no daylight saving)
const lagos = (v) => new Date(new Date(v).getTime() + 3600_000);
const inYear = (v, year) => Boolean(v) && lagos(v).getUTCFullYear() === year;

// "₦12.4M", "₦850K", "₦9,500"
export function formatCompact(minor, currency = "NGN") {
  const v = Math.abs(Number(minor || 0)) / 100;
  const sign = Number(minor) < 0 ? "-" : "";
  const sym = formatMoney(0, currency).replace(/0$/, "");
  const cut = (x, unit) => `${sign}${sym}${(x >= 100 ? Math.round(x) : Math.round(x * 10) / 10).toLocaleString("en-NG")}${unit}`;
  if (v >= 1e9) return cut(v / 1e9, "B");
  if (v >= 1e6) return cut(v / 1e6, "M");
  if (v >= 1e4) return cut(v / 1e3, "K");
  return formatMoney(Math.round(Number(minor || 0) / 100) * 100, currency);
}

// money milestones in each currency (major units)
const TIERS = { NGN: [1e6, 1e7, 1e8], GHS: [1e4, 1e5, 1e6], KES: [1e5, 1e6, 1e7], ZAR: [1e4, 1e5, 1e6], XOF: [1e6, 1e7, 1e8], INR: [1e5, 1e6, 1e7] };
const tiersFor = (c) => TIERS[c] || [1e3, 1e4, 1e5];

const customerKey = (d) => d.customer_id || `${String(d.customer_name || "").trim().toLowerCase()}|${String(d.customer_company || "").trim().toLowerCase()}`;
const customerName = (d) => String(d.customer_company || d.customer_name || "").trim() || "A customer";
const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * @param input {
 *   year, currency, businessCreatedAt, canSeeCosts,
 *   docs: documents sent this year [{ id, kind, status, customer_id, customer_name, customer_company, currency, total_minor,
 *          sent_at, accepted_at, paid_at, converted_invoice_id, items: [{ description, quantity, unit_price_minor }], costs_minor }],
 *   payments: this year's payments [{ amount_minor, currency, paid_at, document_id, doc: { customer_id, customer_name, customer_company, sent_at } }],
 *   activity: this year's [{ action, detail }] for document.viewed / sent / shared / emailed,
 *   newCustomers, receipts, reminders: counts for the year
 * }
 */
export function yearReview(input) {
  const { year, currency } = input;
  const docs = (input.docs || []).filter((d) => inYear(d.sent_at, year) && d.status !== "void");
  const pays = (input.payments || []).filter((p) => inYear(p.paid_at, year));
  const here = (x) => x.currency === currency;

  // money
  const collected = pays.filter(here).reduce((t, p) => t + Number(p.amount_minor || 0), 0);
  const other = {};
  for (const p of pays) if (!here(p)) other[p.currency] = (other[p.currency] || 0) + Number(p.amount_minor || 0);
  const invoices = docs.filter((d) => d.kind === "invoice");
  const quotes = docs.filter((d) => d.kind === "quote");
  const invoiced = invoices.filter(here).reduce((t, d) => t + Number(d.total_minor || 0), 0);
  const biggest = invoices.filter(here).sort((a, b) => b.total_minor - a.total_minor)[0] || null;

  // quotes won
  const won = quotes.filter((q) => q.accepted_at || q.converted_invoice_id || ["accepted", "partially_paid", "paid"].includes(q.status));
  const winRate = quotes.length ? Math.round((won.length / quotes.length) * 100) : 0;
  const wonValue = won.filter(here).reduce((t, d) => t + Number(d.total_minor || 0), 0);

  // reach
  const reached = new Set(docs.map(customerKey));
  const act = input.activity || [];
  const opens = act.filter((a) => a.action === "document.viewed").length;
  const channels = {};
  for (const a of act) {
    if (!["document.sent", "document.shared", "document.emailed", "document.approved_and_sent"].includes(a.action)) continue;
    const c = String(a.detail?.channel || (a.action === "document.emailed" ? "email" : "")).toLowerCase();
    if (c) channels[c] = (channels[c] || 0) + 1;
  }

  // by month and weekday (Lagos time)
  const months = MONTHS.map((m, i) => ({ month: m, collected: 0, sent: 0, i }));
  for (const p of pays.filter(here)) months[lagos(p.paid_at).getUTCMonth()].collected += Number(p.amount_minor || 0);
  for (const d of docs) months[lagos(d.sent_at).getUTCMonth()].sent += 1;
  const byMoney = collected > 0;
  const best = [...months].sort((a, b) => (byMoney ? b.collected - a.collected : b.sent - a.sent))[0];
  const bestMonth = best && (byMoney ? best.collected : best.sent) > 0 ? { ...best, name: MONTH_NAMES[best.i] } : null;
  const weekdays = [0, 0, 0, 0, 0, 0, 0];
  for (const p of pays) weekdays[lagos(p.paid_at).getUTCDay()] += 1;
  const topDay = pays.length >= 3 ? weekdays.indexOf(Math.max(...weekdays)) : -1;

  // top customer by money collected (then by documents sent)
  const cust = {};
  for (const p of pays.filter(here)) {
    const k = p.doc ? customerKey(p.doc) : "?";
    (cust[k] ||= { name: p.doc ? customerName(p.doc) : "A customer", paid: 0, docs: 0, payments: 0 }).paid += Number(p.amount_minor || 0);
    cust[k].payments += 1;
  }
  for (const d of docs) (cust[customerKey(d)] ||= { name: customerName(d), paid: 0, docs: 0, payments: 0 }).docs += 1;
  const topCustomer = Object.values(cust).sort((a, b) => b.paid - a.paid || b.docs - a.docs)[0] || null;

  // best sellers: what went on the invoices sent this year
  const items = {};
  for (const d of invoices.filter(here)) for (const it of d.items || []) {
    const name = String(it.description || "").trim();
    if (!name) continue;
    const k = name.toLowerCase();
    const q = Number(it.quantity || 0);
    (items[k] ||= { name, quantity: 0, value: 0, times: 0 }).quantity += q;
    items[k].value += Math.round(q * Number(it.unit_price_minor || 0));
    items[k].times += 1;
  }
  const topItems = Object.values(items).sort((a, b) => b.value - a.value).slice(0, 3);

  // how fast invoices got paid in full (sent → paid)
  const waits = invoices.filter((d) => d.paid_at && inYear(d.paid_at, year) && Date.parse(d.paid_at) >= Date.parse(d.sent_at)).map((d) => (Date.parse(d.paid_at) - Date.parse(d.sent_at)) / 60_000);
  const medianDays = waits.length ? Math.round((median(waits) / 1440) * 10) / 10 : null;
  const fastestMinutes = waits.length ? Math.round(Math.min(...waits)) : null;
  const sameDay = invoices.some((d) => d.paid_at && lagos(d.paid_at).toISOString().slice(0, 10) === lagos(d.sent_at).toISOString().slice(0, 10));

  // profit after costs on invoices paid this year (only for people who may see costs)
  let kept = null;
  if (input.canSeeCosts) {
    const paidInv = invoices.filter((d) => here(d) && d.paid_at && inYear(d.paid_at, year) && Number(d.costs_minor || 0) > 0);
    if (paidInv.length) kept = paidInv.reduce((t, d) => t + Number(d.total_minor || 0) - Number(d.costs_minor || 0), 0);
  }

  const first = [...docs].sort((a, b) => Date.parse(a.sent_at) - Date.parse(b.sent_at))[0] || null;
  const yearOne = inYear(input.businessCreatedAt, year);

  const s = {
    year, currency, yearOne,
    collected, otherCurrencies: other, payments: pays.length, invoiced, biggest: biggest ? { number: biggest.number, total: biggest.total_minor, customer: customerName(biggest) } : null,
    sent: docs.length, invoicesSent: invoices.length, quotesSent: quotes.length, quotesWon: won.length, winRate, wonValue,
    reached: reached.size, newCustomers: Number(input.newCustomers || 0), opens, channels,
    receipts: Number(input.receipts || 0), reminders: Number(input.reminders || 0),
    months, bestMonth, topDay: topDay >= 0 ? WEEKDAYS[topDay] : null, weekdays,
    topCustomer: topCustomer && (topCustomer.paid > 0 || topCustomer.docs > 1) ? topCustomer : null,
    topItems, medianDays, fastestMinutes, sameDay, kept,
    firstSent: first ? { at: first.sent_at, kind: first.kind } : null,
    hours: hoursOf(docs),
  };
  s.badges = badges(s);
  s.quiet = s.sent === 0 && s.payments === 0;
  s.personality = personality(s);
  return s;
}

// achievements: every one a business can earn, with whether it did
export function badges(s) {
  const t = tiersFor(s.currency);
  const major = s.collected / 100;
  const tier = major >= t[2] ? 2 : major >= t[1] ? 1 : major >= t[0] ? 0 : -1;
  const money = (v) => formatCompact(v * 100, s.currency);
  const all = [
    { id: "first", icon: "send", title: "Off the mark", line: "Sent your first quote or invoice", earned: s.sent >= 1 },
    { id: "ten", icon: "layers", title: "Ten sent", line: "10 quotes and invoices out the door", earned: s.sent >= 10 && s.sent < 100 },
    { id: "hundred", icon: "layers", title: "The 100 club", line: `${s.sent.toLocaleString("en-NG")} quotes and invoices sent`, earned: s.sent >= 100 },
    { id: "paid", icon: "wallet", title: "First money in", line: "Recorded your first payment", earned: s.payments >= 1 },
    { id: "money", icon: "trophy", title: tier >= 0 ? `${money(t[tier])} club` : `${money(t[0])} club`, line: tier >= 0 ? `Collected over ${money(t[tier])} this year` : `Collect ${money(t[0])} in a year`, earned: tier >= 0, level: tier + 1 },
    { id: "reach", icon: "users", title: s.reached >= 50 ? "Crowd favourite" : "Customer magnet", line: `Worked with ${s.reached >= 50 ? "50+" : "10+"} customers`, earned: s.reached >= 10 },
    { id: "closer", icon: "handshake", title: "Deal closer", line: `Won ${s.winRate}% of your quotes`, earned: s.quotesSent >= 5 && s.winRate >= 50 },
    { id: "quick", icon: "zap", title: "Quick collector", line: "Paid in 3 days or less, on average", earned: s.medianDays != null && s.medianDays <= 3 && s.invoicesSent >= 3 },
    { id: "sameday", icon: "sun", title: "Same-day pay", line: "An invoice paid the day you sent it", earned: s.sameDay },
    { id: "seen", icon: "eye", title: "Seen and known", line: "Customers opened your documents 50+ times", earned: s.opens >= 50 },
    { id: "chaser", icon: "bell", title: "Never forgets", line: "10+ reminders sent for you", earned: s.reminders >= 10 },
    { id: "receipts", icon: "receipt", title: "Paper trail", line: "Issued 10+ receipts", earned: s.receipts >= 10 },
    { id: "yearone", icon: "sparkles", title: "Year one", line: "Your first year on Usetally", earned: s.yearOne },
  ];
  return all;
}

export const earned = (s) => s.badges.filter((b) => b.earned);

// "2 hours", "3 days"
export function humanWait(minutes) {
  if (minutes == null) return "";
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))} minute${Math.round(minutes) === 1 ? "" : "s"}`;
  if (minutes < 1440) { const h = Math.round(minutes / 60); return `${h} hour${h === 1 ? "" : "s"}`; }
  const d = Math.round(minutes / 1440); return `${d} day${d === 1 ? "" : "s"}`;
}

export const CHANNEL_NAMES = { email: "Email", whatsapp: "WhatsApp", link: "Link", qr: "QR code", sms: "SMS", copy: "Link" };

// when documents went out, by hour (Lagos)
function hoursOf(docs) {
  const h = Array(24).fill(0);
  for (const d of docs) h[lagos(d.sent_at).getUTCHours()] += 1;
  const total = docs.length;
  const top = total ? h.indexOf(Math.max(...h)) : null;
  const share = (from, to) => (total ? h.filter((_, i) => (from <= to ? i >= from && i < to : i >= from || i < to)).reduce((a, b) => a + b, 0) / total : 0);
  return { byHour: h, top, night: share(21, 4), early: share(5, 8), total };
}

// ---- the fun part: plain-English jokes for each number ----

// "11pm", "9am", "12 noon"
export function clockHour(h) {
  if (h === 0) return "midnight";
  if (h === 12) return "noon";
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}

// what the money would buy, at a stated everyday price (so it's clearly a joke, not advice)
const TREATS = {
  NGN: [{ one: "plate of jollof", many: "plates of jollof", price: 5000 }, { one: "brand-new keke", many: "brand-new kekes", price: 3500000 }],
  GHS: [{ one: "plate of waakye", many: "plates of waakye", price: 60 }, { one: "trotro fare", many: "trotro fares", price: 8 }],
  KES: [{ one: "plate of nyama choma", many: "plates of nyama choma", price: 900 }, { one: "boda boda ride", many: "boda boda rides", price: 200 }],
  ZAR: [{ one: "bunny chow", many: "bunny chows", price: 90 }],
  USD: [{ one: "fancy coffee", many: "fancy coffees", price: 6 }],
  GBP: [{ one: "meal deal", many: "meal deals", price: 4 }],
  EUR: [{ one: "croissant", many: "croissants", price: 2 }],
};
export function treats(minor, currency) {
  const list = TREATS[currency] || [{ one: "cup of coffee", many: "cups of coffee", price: 5 }];
  const major = Number(minor || 0) / 100;
  return list.map((t) => ({ ...t, count: Math.floor(major / t.price) })).filter((t) => t.count >= 1).slice(0, 2)
    .map((t) => ({ ...t, label: t.count === 1 ? t.one : t.many, priceText: formatMoney(t.price * 100, currency) }));
}

// how big a crowd N customers makes
export function crowd(n) {
  if (n <= 1) return { line: "One loyal customer. Quality over quantity.", seats: 1 };
  if (n <= 4) return { line: "Enough for a group chat that actually replies.", seats: n };
  if (n <= 18) return { line: "That's a full danfo. Conductor, we don full.", seats: 18 };
  if (n <= 60) return { line: "That's a full BRT bus. Standing room only.", seats: 60 };
  if (n <= 300) return { line: "That's a whole owambe. Someone bring the small chops.", seats: 60 };
  return { line: "That's a stadium section. Take a bow.", seats: 60 };
}

export function opensLine(n) {
  if (n >= 100) return "Someone was definitely refreshing.";
  if (n >= 20) return "They read your work. Twice, some of them.";
  return "Every open is a customer thinking of you.";
}

export function winLine(rate) {
  if (rate >= 70) return "Professional closer. Teach a class.";
  if (rate >= 50) return "More yes than no. We love to see it.";
  if (rate >= 30) return "Every no is a yes in training.";
  return "Fortune favours the persistent. Keep sending.";
}

export function speedLine(days) {
  if (days == null) return "";
  if (days < 1) return "Same day. Are you a magician?";
  if (days <= 3) return "Before the ink even dried.";
  if (days <= 7) return "Within a week. Respect.";
  if (days <= 14) return "Two weeks, give or take a \u201cpls I forgot\u201d.";
  return "Patience: you have plenty. Reminders can help.";
}

export function hourLine(h) {
  if (h == null) return "";
  if (h >= 21 || h < 4) return "Rest is also a business strategy.";
  if (h < 8) return "Up before the generator. Respect.";
  if (h < 12) return "Morning person. Coffee, then invoices.";
  if (h < 17) return "Right in the middle of the hustle.";
  return "Close of business? Not for you.";
}

export function paceLine(sent) {
  if (!sent) return "";
  const days = 365 / sent;
  if (days < 1) return `That's about ${Math.round(sent / 365)} a day. Who hurt you?`;
  if (days < 1.5) return "That's about one a day. Like clockwork.";
  return `That's one every ${Math.round(days)} days. Your customers know your name by now.`;
}

// the "business personality" card at the end
export const PERSONALITIES = {
  closer: { name: "The Closer", line: "People hear your price and say yes. It's a gift.", hue: "#19C3A6" },
  speed: { name: "The Speed Collector", line: "Invoice out, money in. Before the tea gets cold.", hue: "#2E6BFF" },
  magnet: { name: "The People Magnet", line: "Everybody knows somebody who works with you.", hue: "#FF6B4A" },
  machine: { name: "The Machine", line: "Quotes, invoices, receipts. You don't stop.", hue: "#8B5CF6" },
  night: { name: "The Night Shift", line: "The city sleeps. Your invoices don't.", hue: "#5B5BD6" },
  early: { name: "The Early Bird", line: "Sent before most people found their slippers.", hue: "#FFC83D" },
  bigticket: { name: "The Big Ticket", line: "Fewer jobs, bigger cheques. Smart.", hue: "#C6F432" },
  builder: { name: "The Steady Builder", line: "Brick by brick, invoice by invoice.", hue: "#FFC83D" },
};
export function personality(s) {
  let k = "builder";
  if (s.quotesSent >= 5 && s.winRate >= 60) k = "closer";
  else if (s.medianDays != null && s.medianDays <= 3 && s.invoicesSent >= 3) k = "speed";
  else if (s.reached >= 25) k = "magnet";
  else if (s.sent >= 100) k = "machine";
  else if (s.hours?.total >= 5 && s.hours.night >= 0.35) k = "night";
  else if (s.hours?.total >= 5 && s.hours.early >= 0.3) k = "early";
  else if (s.biggest && s.invoiced > 0 && s.biggest.total >= s.invoiced * 0.3 && s.invoicesSent >= 2) k = "bigticket";
  return { key: k, ...PERSONALITIES[k] };
}
