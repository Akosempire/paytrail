import test from "node:test";
import assert from "node:assert/strict";
const Y = await import("../lib/year-review-core.js");
const { demoYearInput } = await import("../lib/year-review-demo.js");

test("which year to look back on, and when the banner shows", () => {
  assert.equal(Y.reviewYear(new Date("2027-01-01T08:00:00Z")), 2026);
  assert.equal(Y.reviewYear(new Date("2027-03-31T12:00:00Z")), 2026);
  assert.equal(Y.reviewYear(new Date("2027-04-02T12:00:00Z")), 2027);
  // 23:30 UTC on 31 Dec is already 1 January in Lagos
  assert.equal(Y.reviewYear(new Date("2026-12-31T23:30:00Z")), 2026);
  assert.equal(Y.bannerSeason(new Date("2027-02-20T12:00:00Z")), true);
  assert.equal(Y.bannerSeason(new Date("2027-03-02T12:00:00Z")), false);
});

test("short money", () => {
  assert.equal(Y.formatCompact(1240000000, "NGN"), "₦12.4M");
  assert.equal(Y.formatCompact(85000000, "NGN"), "₦850K");
  assert.equal(Y.formatCompact(950000, "NGN"), "₦9,500");
  assert.equal(Y.formatCompact(250000000000, "NGN"), "₦2.5B");
  assert.equal(Y.formatCompact(1500000, "USD"), "$15K");
});

const doc = (o) => ({ id: Math.random().toString(36), kind: "invoice", status: "sent", currency: "NGN", total_minor: 100000, customer_name: "Ada", customer_company: "", items: [], ...o });

test("a busy year: money, reach, best month, speed, top customer and items", () => {
  const input = { year: 2026, currency: "NGN", businessCreatedAt: "2025-06-01T00:00:00Z",
    docs: [
      doc({ sent_at: "2026-03-02T09:00:00Z", paid_at: "2026-03-02T10:30:00Z", total_minor: 500000, customer_id: "a", customer_name: "Ada", items: [{ description: "Logo", quantity: 1, unit_price_minor: 500000 }] }),
      doc({ sent_at: "2026-03-10T09:00:00Z", paid_at: "2026-03-14T09:00:00Z", total_minor: 300000, customer_id: "b", customer_name: "Bayo", items: [{ description: "Flyer", quantity: 3, unit_price_minor: 100000 }] }),
      doc({ sent_at: "2026-07-01T09:00:00Z", customer_id: "a", total_minor: 900000 }),
      doc({ kind: "quote", sent_at: "2026-05-01T09:00:00Z", accepted_at: "2026-05-02T09:00:00Z", total_minor: 200000, customer_id: "c", customer_name: "Chi" }),
      doc({ kind: "quote", sent_at: "2026-05-05T09:00:00Z", customer_id: "c" }),
      doc({ sent_at: "2025-12-30T09:00:00Z" }), // last year: left out
      doc({ sent_at: "2026-08-01T09:00:00Z", status: "void" }), // voided: left out
    ],
    payments: [
      { amount_minor: 500000, currency: "NGN", paid_at: "2026-03-02T10:30:00Z", doc: { customer_id: "a", customer_name: "Ada" } },
      { amount_minor: 300000, currency: "NGN", paid_at: "2026-03-14T09:00:00Z", doc: { customer_id: "b", customer_name: "Bayo" } },
      { amount_minor: 100000, currency: "NGN", paid_at: "2026-09-04T09:00:00Z", doc: { customer_id: "a", customer_name: "Ada" } },
      { amount_minor: 5000, currency: "USD", paid_at: "2026-09-04T09:00:00Z", doc: null },
    ],
    activity: [{ action: "document.viewed" }, { action: "document.viewed" }, { action: "document.sent", detail: { channel: "whatsapp" } }, { action: "document.emailed" }],
    newCustomers: 2, receipts: 3, reminders: 1 };
  const s = Y.yearReview(input);
  assert.equal(s.collected, 900000);
  assert.deepEqual(s.otherCurrencies, { USD: 5000 });
  assert.equal(s.sent, 5); assert.equal(s.invoicesSent, 3); assert.equal(s.quotesSent, 2);
  assert.equal(s.invoiced, 1700000);
  assert.equal(s.quotesWon, 1); assert.equal(s.winRate, 50); assert.equal(s.wonValue, 200000);
  assert.equal(s.reached, 3);
  assert.equal(s.opens, 2); assert.deepEqual(s.channels, { whatsapp: 1, email: 1 });
  assert.equal(s.bestMonth.name, "March");
  assert.equal(s.topCustomer.name, "Ada"); assert.equal(s.topCustomer.paid, 600000);
  assert.equal(s.topItems[0].name, "Logo"); assert.equal(s.topItems[1].quantity, 3);
  assert.equal(s.fastestMinutes, 90); assert.equal(s.sameDay, true);
  assert.equal(s.medianDays, 2);
  assert.equal(s.kept, null); // costs hidden by default
  assert.equal(s.biggest.total, 900000);
  assert.equal(s.quiet, false);
  const ids = Y.earned(s).map((b) => b.id);
  assert.ok(ids.includes("first") && ids.includes("paid") && ids.includes("sameday"));
  assert.ok(!ids.includes("money")); // ₦9,000 is under ₦1M
  assert.ok(!ids.includes("yearone"));
});

test("a quiet year", () => {
  const s = Y.yearReview({ year: 2026, currency: "NGN", docs: [], payments: [], activity: [] });
  assert.equal(s.quiet, true); assert.equal(s.bestMonth, null); assert.equal(s.topCustomer, null);
  assert.equal(Y.earned(s).length, 0);
});

test("money milestones by currency, and costs only when allowed", () => {
  const input = { year: 2026, currency: "NGN", canSeeCosts: true, businessCreatedAt: "2026-02-01T00:00:00Z", ...demoYearInput(2026) };
  const s = Y.yearReview(input);
  const money = s.badges.find((b) => b.id === "money");
  assert.equal(money.earned, true); assert.match(money.title, /^₦\d+(\.\d)?[MB] club$/);
  assert.ok(s.kept > 0 && s.kept < s.collected);
  assert.ok(Y.earned(s).some((b) => b.id === "yearone"));
  const usd = Y.badges({ ...s, currency: "USD", collected: 1500000 }).find((b) => b.id === "money");
  assert.equal(usd.title, "$10K club");
});

test("waits read like people talk", () => {
  assert.equal(Y.humanWait(1), "1 minute"); assert.equal(Y.humanWait(95), "2 hours"); assert.equal(Y.humanWait(3 * 1440), "3 days");
});

test("the jokes: treats, crowds, lines and personality", () => {
  const t = Y.treats(3490000000, "NGN");
  assert.equal(t[0].count, 6980); assert.equal(t[0].label, "plates of jollof"); assert.equal(t[0].priceText, "₦5,000");
  assert.equal(t[1].count, 9); assert.equal(t[1].label, "brand-new kekes");
  assert.equal(Y.treats(400000, "NGN").length, 0);
  assert.equal(Y.treats(1000, "JPY")[0].label, "cups of coffee");
  assert.match(Y.crowd(12).line, /danfo/); assert.equal(Y.crowd(12).seats, 18);
  assert.match(Y.crowd(40).line, /BRT/); assert.match(Y.crowd(500).line, /stadium/);
  assert.match(Y.winLine(70), /closer/); assert.match(Y.speedLine(0.5), /magician/);
  assert.equal(Y.clockHour(23), "11pm"); assert.equal(Y.clockHour(0), "midnight"); assert.equal(Y.clockHour(9), "9am");
  assert.match(Y.paceLine(116), /every 3 days/);
  const s = Y.yearReview({ year: 2026, currency: "NGN", canSeeCosts: false, ...demoYearInput(2026) });
  assert.equal(s.personality.key, "closer");
  assert.equal(s.hours.total, s.sent);
  assert.equal(Y.personality({ ...s, quotesSent: 0, medianDays: null, reached: 3, sent: 20, hours: { total: 20, night: 0.5, early: 0 } }).key, "night");
  assert.equal(Y.personality({ sent: 2, quotesSent: 0, reached: 1, invoicesSent: 1, hours: { total: 2 } }).key, "builder");
});
