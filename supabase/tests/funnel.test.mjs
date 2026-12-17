// Sign-up funnel (20261217000100_signup_funnel.sql): server-only tables, first
// time per step kept, and how far each visitor got, from first visit to paying.
import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";

const pool = new pg.Pool();
const one = async (sql, params = []) => (await pool.query(sql, params)).rows[0];
async function as(userId, sql, params = []) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("set local role authenticated");
    await client.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
    const r = await client.query(sql, params);
    await client.query("commit");
    return r;
  } catch (e) { await client.query("rollback"); throw e; } finally { client.release(); }
}
const stamp = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
const vid = (t) => `${t}${stamp}`.padEnd(20, "x").slice(0, 40);
const track = (v, step, meta = {}, user = null, detail = "") => pool.query("select public.funnel_track($1, $2, $3::jsonb, $4, $5)", [v, step, JSON.stringify(meta), user, detail]);
const progress = async () => (await pool.query("select * from public.funnel_progress(now() - interval '1 hour', now() + interval '1 hour')")).rows;

let owner;
test.before(async () => { owner = (await one("insert into auth.users(email, email_confirmed_at) values ($1, now()) returning id", [`fun${stamp}@f.test`])).id; });
test.after(() => pool.end());

test("signed-in users can't read or write the funnel", async () => {
  await track(vid("a"), "visit", { path: "/" });
  for (const t of ["funnel_visitors", "funnel_events"]) await assert.rejects(as(owner, `select * from public.${t}`), /permission denied/, t);
  await assert.rejects(as(owner, "select public.funnel_track('zzzzzzzzzzzzzzzzzzzz', 'visit')"), /permission denied/);
  await assert.rejects(as(owner, "select * from public.funnel_progress(now() - interval '1 day', now())"), /permission denied/);
});

test("first visit is kept; pages count; bad ids are ignored", async () => {
  const v = vid("b");
  await track(v, "visit", { path: "/", source: "ads", device: "mobile", utm_campaign: "ng_test_1", country: "NG" });
  await track(v, "visit", { path: "/pricing", source: "direct", device: "desktop" });
  const row = await one("select * from public.funnel_visitors where id = $1", [v]);
  assert.equal(row.source, "ads"); assert.equal(row.device, "mobile"); assert.equal(row.first_path, "/"); assert.equal(row.last_path, "/pricing"); assert.equal(row.pages, 2);
  const ev = await one("select times from public.funnel_events where visitor_id = $1 and step = 'visit'", [v]);
  assert.equal(ev.times, 2);
  await track("bad id!", "visit"); await track(vid("c"), "Bad-Step");
  assert.equal((await one("select count(*)::int n from public.funnel_visitors where id = 'bad id!'")).n, 0);
});

test("how far each visitor got, through setup, documents and paying", async () => {
  const a = vid("d"), b = vid("e"), c = vid("f");
  await track(a, "visit", { path: "/" }); await track(a, "signup_view", { path: "/signup" });
  await track(b, "visit", { path: "/" }); await track(b, "signup_view"); await track(b, "signup_submitted"); await track(b, "signup_error", {}, null, "Use at least 8 characters");
  await track(c, "visit"); await track(c, "signup_view"); await track(c, "signup_submitted"); await track(c, "account_created", {}, owner);
  let rows = Object.fromEntries((await progress()).map((r) => [r.visitor_id, r]));
  assert.equal(rows[a].furthest, 2); assert.equal(rows[b].furthest, 3); assert.equal(rows[c].furthest, 4);
  assert.equal(rows[b].steps.signup_error.detail, "Use at least 8 characters");
  const biz = (await one("insert into public.businesses(name, kind, currency, created_by) values ('Funnel Ltd', 'company', 'NGN', $1) returning id", [owner])).id;
  rows = Object.fromEntries((await progress()).map((r) => [r.visitor_id, r]));
  assert.equal(rows[c].furthest, 5);
  await pool.query("update public.businesses set onboarded_at = now() where id = $1", [biz]);
  const doc = (await one("insert into public.documents(business_id, kind, number, customer_name, status, sent_at, currency) values ($1, 'invoice', 'F-1', 'Ada', 'sent', now(), 'NGN') returning id", [biz])).id;
  rows = Object.fromEntries((await progress()).map((r) => [r.visitor_id, r]));
  assert.equal(rows[c].furthest, 8);
  await pool.query("insert into public.payments(business_id, document_id, method, amount_minor, currency) values ($1, $2, 'bank_transfer', 5000, 'NGN')", [biz, doc]);
  await pool.query("insert into public.subscription_payments(business_id, method, amount_minor, currency, period_start, period_end) values ($1, 'manual', 1000000, 'NGN', now(), now() + interval '30 days')", [biz]);
  rows = Object.fromEntries((await progress()).map((r) => [r.visitor_id, r]));
  assert.equal(rows[c].furthest, 10);
  assert.ok(rows[c].steps.upgraded && rows[c].steps.first_sent);
});

test("a returning user who only logs in is not counted as a new account", async () => {
  const v = vid("g");
  await track(v, "visit"); await track(v, "login_view"); await track(v, "logged_in", {}, owner);
  const r = (await progress()).find((x) => x.visitor_id === v);
  // their business exists, so they show as far as their account got
  assert.ok(r.furthest >= 5);
  const v2 = vid("h"); const other = (await one("insert into auth.users(email) values ($1) returning id", [`ret${stamp}@f.test`])).id;
  await track(v2, "visit"); await track(v2, "logged_in", {}, other);
  assert.equal((await progress()).find((x) => x.visitor_id === v2).furthest, 1);
});
