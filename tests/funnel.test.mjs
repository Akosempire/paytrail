import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const F = await import("../lib/funnel-core.js");
const { FUNNEL_SQL } = await import("../lib/funnel-sql.js");

test("the Copy SQL on the page is the same as the RUN file and the migration", () => {
  const run = readFileSync(new URL("../supabase/RUN_NEW_2026-12-17a.sql", import.meta.url), "utf8");
  const mig = readFileSync(new URL("../supabase/migrations/20261217000100_signup_funnel.sql", import.meta.url), "utf8");
  assert.equal(FUNNEL_SQL, run); assert.equal(run, mig);
});

test("where visitors came from", () => {
  assert.equal(F.sourceOf({ utm: { utm_campaign: "ng_test_1" } }), "ads");
  assert.equal(F.sourceOf({ utm: { fbclid: "x" } }), "ads");
  assert.equal(F.sourceOf({ referrer: "https://www.google.com/" }), "search");
  assert.equal(F.sourceOf({ referrer: "https://l.instagram.com/?u=x" }), "social");
  assert.equal(F.sourceOf({ referrer: "https://t.co/abc" }), "social");
  assert.equal(F.sourceOf({ referrer: "https://chat.whatsapp.com/x" }), "social");
  assert.equal(F.sourceOf({ utm: { utm_medium: "email", utm_source: "brevo" } }), "email");
  assert.equal(F.sourceOf({ referrer: "https://techcabal.com/post" }), "referral");
  assert.equal(F.sourceOf({ referrer: "https://usetally.cc/pricing", host: "usetally.cc" }), "direct");
  assert.equal(F.sourceOf({}), "direct");
});

test("devices, bots, ids and which pages count", () => {
  assert.equal(F.deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148"), "mobile");
  assert.equal(F.deviceOf("Mozilla/5.0 (Linux; Android 14; SM-A145F) Mobile Safari"), "mobile");
  assert.equal(F.deviceOf("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)"), "tablet");
  assert.equal(F.deviceOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131"), "desktop");
  assert.equal(F.isBot("Googlebot/2.1"), true); assert.equal(F.isBot(""), true); assert.equal(F.isBot("Mozilla/5.0 (Windows NT 10.0) Chrome/131"), false);
  const id = F.newVisitorId(); assert.equal(F.validVisitorId(id), true); assert.equal(F.validVisitorId("x;drop"), false);
  assert.deepEqual(F.pathSteps("/signup"), ["visit", "signup_view"]);
  assert.deepEqual(F.pathSteps("/login/"), ["visit", "login_view"]);
  assert.deepEqual(F.pathSteps("/pricing"), ["visit"]);
  for (const p of ["/app", "/app/invoices", "/admin/funnel", "/founder", "/d/abc", "/r/abc", "/pay/x", "/api/funnel"]) assert.equal(F.trackablePath(p), false, p);
  for (const p of ["/", "/pricing", "/signup", "/login", "/onboarding", "/community", "/try", "/apple"]) assert.equal(F.trackablePath(p), true, p);
});

const now = Date.parse("2026-12-17T12:00:00Z");
const at = (h) => new Date(now - h * 3600_000).toISOString();
const row = (id, furthest, extra = {}) => ({ visitor_id: id.padEnd(20, "x"), first_seen: at(30), last_seen: at(1), source: "direct", device: "mobile", first_path: "/", pages: 2, furthest, steps: {}, ...extra });

test("the funnel: monotonic counts, drop-offs and the biggest leak", () => {
  const rows = [
    ...Array.from({ length: 50 }, (_, i) => row(`v${i}`, 1)),
    ...Array.from({ length: 30 }, (_, i) => row(`s${i}`, 2, { source: "ads" })),
    ...Array.from({ length: 10 }, (_, i) => row(`a${i}`, 4, { steps: { account_created: { at: at(20) } } })),
    ...Array.from({ length: 5 }, (_, i) => row(`p${i}`, 10, { device: "desktop", steps: { account_created: { at: at(20) } } })),
  ];
  const s = F.summarize(rows, { period: "7d", now });
  assert.equal(s.total, 95);
  assert.deepEqual(s.steps.map((x) => x.value), [95, 45, 15, 15, 5, 5, 5, 5, 5, 5]);
  assert.equal(s.steps[1].lost, 50);
  assert.equal(s.worst.key, "signup_view"); assert.equal(s.worst.from.key, "visit");
  assert.equal(s.signupRate, 15.8);
  assert.equal(s.payingRate, 33.3);
  assert.equal(s.sources.find((g) => g.key === "ads").visitors, 30);
  assert.equal(s.devices.find((g) => g.key === "desktop").paying, 5);
  assert.equal(s.days.length, 7);
  assert.equal(s.days.reduce((t, d) => t + d.visits, 0), 95);
  assert.equal(s.days.reduce((t, d) => t + d.accounts, 0), 15);
});

test("log-in numbers and what stopped people", () => {
  const rows = [
    row("l1", 5, { steps: { login_view: { at: at(2) }, login_submitted: { at: at(2), times: 3 }, login_failed: { at: at(2), times: 2, detail: "Wrong email or password" }, logged_in: { at: at(2) } } }),
    row("l2", 1, { steps: { login_view: { at: at(2) }, login_submitted: { at: at(2) }, login_failed: { at: at(2), detail: "Wrong email or password" } } }),
    row("l3", 3, { steps: { signup_error: { at: at(3), detail: "Use at least 8 characters for your password." } } }),
  ];
  const s = F.summarize(rows, { now });
  assert.deepEqual([s.login.viewed, s.login.tried, s.login.in, s.login.failedPeople, s.login.failedTimes], [2, 2, 1, 2, 3]);
  assert.equal(s.login.success, 50);
  assert.equal(s.problems.login_failed.top[0].detail, "Wrong email or password");
  assert.equal(s.problems.signup_error.people, 1);
});

test("journeys hide emails unless allowed; CSV escapes", () => {
  const r = row("j1", 4, { email: "adaeze@gmail.com", steps: { account_created: { at: at(5) }, signup_view: { at: at(6) } } });
  assert.equal(F.journey(r).who, "ad••••@gmail.com");
  assert.equal(F.journey(r, { showEmail: true }).who, "adaeze@gmail.com");
  assert.deepEqual(F.journey(r).events.map((e) => e.key), ["signup_view", "account_created"]);
  const csv = F.toCsv([{ ...r, first_path: '/a,"b"' }]);
  assert.match(csv, /"\/a,""b"""/);
  assert.doesNotMatch(csv, /adaeze@gmail/);
});

test("an error only shows as 'stuck' if they never got past it", () => {
  const err = { signup_error: { at: at(5), detail: "Use at least 8 characters for your password." } };
  assert.equal(F.journey(row("k1", 3, { steps: err })).problem, "Use at least 8 characters for your password.");
  assert.equal(F.journey(row("k2", 6, { steps: err })).problem, null);
  assert.equal(F.journey(row("k3", 1, { steps: { login_failed: { at: at(1), detail: "Wrong email or password" }, logged_in: { at: at(1) } } })).problem, null);
});
