// Sign-up funnel: pure helpers shared by the browser beacon, the server and
// the admin/founder pages. No database or Next.js imports here.

// the steps, in order (matches funnel_progress() in the database)
export const STEPS = [
  { n: 1, key: "visit", label: "Visited the site", short: "Visit" },
  { n: 2, key: "signup_view", label: "Opened sign-up", short: "Sign-up page" },
  { n: 3, key: "signup_submitted", label: "Submitted sign-up", short: "Submitted" },
  { n: 4, key: "account_created", label: "Verified email, account made", short: "Account" },
  { n: 5, key: "setup_started", label: "Started setup", short: "Setup" },
  { n: 6, key: "setup_done", label: "Finished setup", short: "Set up" },
  { n: 7, key: "first_document", label: "Made a first quote or invoice", short: "1st doc" },
  { n: 8, key: "first_sent", label: "Sent it to a customer", short: "Sent" },
  { n: 9, key: "first_payment", label: "Got paid by a customer", short: "Got paid" },
  { n: 10, key: "upgraded", label: "Paid for Usetally", short: "Paying" },
];
export const stepByN = (n) => STEPS[Math.max(1, Math.min(STEPS.length, n)) - 1];

// actions recorded besides the steps (errors and the log-in path)
export const EXTRA_STEPS = ["login_view", "login_submitted", "login_failed", "logged_in", "google_clicked", "signup_error", "verify_error", "needs_verify", "onboarding_view"];
export const KNOWN_STEPS = new Set([...STEPS.map((s) => s.key), ...EXTRA_STEPS]);
// steps the browser may send (the rest only come from the server)
export const BROWSER_STEPS = new Set(["visit", "signup_view", "login_view", "onboarding_view"]);

export const PERIODS = { today: "Today", "7d": "Last 7 days", "30d": "Last 30 days", "90d": "Last 90 days" };
export const SOURCES = { ads: "Ads", search: "Search", social: "Social", email: "Email", referral: "Other sites", direct: "Direct" };
export const DEVICES = { mobile: "Phone", tablet: "Tablet", desktop: "Computer" };

// the page views that also count as a step
export function pathSteps(path) {
  const p = String(path || "/").split("?")[0].replace(/\/+$/, "") || "/";
  const out = ["visit"];
  if (p === "/signup") out.push("signup_view");
  if (p === "/login") out.push("login_view");
  if (p === "/onboarding") out.push("onboarding_view");
  return out;
}

// pages never tracked: the app, admin, and a business's own customer pages
const SKIP = ["/app", "/admin", "/founder", "/d/", "/pay", "/r/", "/print", "/consultant", "/offline", "/invite", "/media", "/api", "/auth"];
export const trackablePath = (path) => {
  const p = String(path || "/");
  return !SKIP.some((s) => (s.endsWith("/") ? p.startsWith(s) : p === s || p.startsWith(`${s}/`)));
};

const SEARCH = /(^|\.)(google|bing|yahoo|duckduckgo|yandex|baidu|ecosia|brave)\./i;
const SOCIAL = /(^|\.)(facebook|fb|instagram|t\.co|twitter|x|linkedin|lnkd|tiktok|youtube|whatsapp|wa\.me|threads|pinterest|reddit|snapchat|telegram)\./i;
const SOCIAL_HOSTS = new Set(["t.co", "wa.me", "lnkd.in", "l.facebook.com", "lm.facebook.com", "l.instagram.com", "x.com"]);
const MAIL = /(^|\.)(mail\.google|outlook|mail\.yahoo|mail)\./i;

// where a visitor came from: ad tags first, then the page that linked here
export function sourceOf({ referrer = "", utm = {}, host = "" } = {}) {
  const medium = String(utm.utm_medium || "").toLowerCase();
  const src = String(utm.utm_source || "").toLowerCase();
  if (utm.fbclid || utm.gclid || /cpc|paid|ads?$|ppc|display/.test(medium) || utm.utm_campaign) return "ads";
  if (medium === "email" || src === "email" || src === "newsletter") return "email";
  if (/social/.test(medium) || /^(facebook|instagram|whatsapp|twitter|x|linkedin|tiktok|youtube)$/.test(src)) return "social";
  let rh = "";
  try { rh = new URL(referrer).hostname.toLowerCase(); } catch { rh = ""; }
  if (!rh || (host && (rh === host || rh.endsWith(`.${host}`)))) return src ? "referral" : "direct";
  if (SEARCH.test(rh)) return "search";
  if (SOCIAL_HOSTS.has(rh) || SOCIAL.test(rh)) return "social";
  if (MAIL.test(rh)) return "email";
  return "referral";
}

export function deviceOf(ua = "") {
  const s = String(ua);
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(s)) return "tablet";
  if (/Mobi|iPhone|iPod|Android|Opera Mini|IEMobile|BlackBerry/i.test(s)) return "mobile";
  return "desktop";
}

export const isBot = (ua = "") => !ua || /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|go-http/i.test(ua);

// a random visitor id for the ut_vid cookie
export function newVisitorId(rand = () => Math.random()) {
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let s = "";
  for (let i = 0; i < 22; i++) s += abc[Math.floor(rand() * abc.length)];
  return s;
}
export const validVisitorId = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{16,40}$/.test(v);

export function periodRange(period, now = Date.now()) {
  const day = 86400_000;
  if (period === "today") {
    // Lagos midnight (UTC+1)
    const t = new Date(now + 3600_000); t.setUTCHours(0, 0, 0, 0);
    return { from: new Date(t.getTime() - 3600_000), to: new Date(now + 60_000) };
  }
  const days = { "7d": 7, "30d": 30, "90d": 90 }[period] || 7;
  return { from: new Date(now - days * day), to: new Date(now + 60_000) };
}

const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);

// rows from funnel_progress() → everything the page shows
export function summarize(rows = [], { period = "7d", now = Date.now() } = {}) {
  const total = rows.length;
  const reached = STEPS.map((s) => rows.filter((r) => r.furthest >= s.n).length);
  const steps = STEPS.map((s, i) => {
    const value = reached[i], prev = i ? reached[i - 1] : value;
    return { ...s, value, ofStart: pct(value, total), fromPrev: i ? pct(value, prev) : 100, lost: i ? prev - value : 0 };
  });
  // the biggest leak between two steps (by people lost, at least 1)
  let worst = null;
  for (const s of steps.slice(1)) if (s.lost > 0 && (!worst || s.lost > worst.lost)) worst = s;
  const worstFrom = worst ? steps[worst.n - 2] : null;

  const has = (r, k) => Boolean(r.steps && r.steps[k]);
  const times = (k) => rows.reduce((t, r) => t + (r.steps?.[k] ? r.steps[k].times || 1 : 0), 0);
  const login = {
    viewed: rows.filter((r) => has(r, "login_view")).length,
    tried: rows.filter((r) => has(r, "login_submitted")).length,
    in: rows.filter((r) => has(r, "logged_in")).length,
    failedPeople: rows.filter((r) => has(r, "login_failed")).length,
    failedTimes: times("login_failed"),
    needsVerify: rows.filter((r) => has(r, "needs_verify")).length,
  };
  login.success = pct(login.in, login.tried || login.viewed);

  // what went wrong on the way (latest message per kind)
  const problems = {};
  for (const k of ["signup_error", "verify_error", "login_failed"]) {
    const list = rows.filter((r) => has(r, k));
    if (!list.length) continue;
    const by = {};
    for (const r of list) { const d = r.steps[k].detail || "No detail"; by[d] = (by[d] || 0) + 1; }
    problems[k] = { people: list.length, times: times(k), top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([detail, n]) => ({ detail, n })) };
  }

  const group = (key, names) => Object.keys(names).map((k) => {
    const g = rows.filter((r) => r[key] === k);
    return { key: k, label: names[k], visitors: g.length, accounts: g.filter((r) => r.furthest >= 4).length, setup: g.filter((r) => r.furthest >= 6).length, paying: g.filter((r) => r.furthest >= 10).length };
  }).filter((g) => g.visitors).map((g) => ({ ...g, rate: pct(g.accounts, g.visitors) })).sort((a, b) => b.visitors - a.visitors);

  // visits and new accounts per day (Lagos dates)
  const { from } = periodRange(period, now);
  const nDays = period === "today" ? 1 : Math.min(90, Math.max(1, Math.ceil((now - from.getTime()) / 86400_000)));
  const key = (iso) => new Date(Date.parse(iso) + 3600_000).toISOString().slice(0, 10);
  const days = [];
  for (let i = nDays - 1; i >= 0; i--) days.push({ date: key(new Date(now - i * 86400_000).toISOString()), visits: 0, accounts: 0 });
  const idx = Object.fromEntries(days.map((d, i) => [d.date, i]));
  for (const r of rows) {
    const d = idx[key(r.first_seen)]; if (d != null) days[d].visits++;
    const a = r.steps?.account_created?.at; if (a && idx[key(a)] != null) days[idx[key(a)]].accounts++;
  }

  // the landing pages people arrive on
  const landing = {};
  for (const r of rows) { const p = (r.first_path || "/").split("?")[0]; (landing[p] ||= { path: p, visitors: 0, accounts: 0 }).visitors++; if (r.furthest >= 4) landing[p].accounts++; }
  const pages = Object.values(landing).sort((a, b) => b.visitors - a.visitors).slice(0, 8).map((p) => ({ ...p, rate: pct(p.accounts, p.visitors) }));

  return {
    total, steps, worst: worst ? { ...worst, from: worstFrom } : null,
    signupRate: pct(reached[3], total), payingRate: pct(reached[9], reached[3]),
    login, problems, sources: group("source", SOURCES), devices: group("device", DEVICES), days, pages,
  };
}

// one visitor's path, for the journeys list
export function journey(r, { showEmail = false } = {}) {
  const st = r.steps || {};
  const events = [];
  for (const [k, v] of Object.entries(st)) if (v?.at) events.push({ key: k, at: v.at, times: v.times || 1, detail: v.detail || "" });
  events.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const who = r.email ? (showEmail ? r.email : maskEmail(r.email)) : null;
  return { id: r.visitor_id, who, furthest: r.furthest, stage: stepByN(r.furthest), source: r.source, device: r.device, country: r.country,
    firstSeen: r.first_seen, lastSeen: r.last_seen, pages: r.pages, firstPath: r.first_path, lastPath: r.last_path, campaign: r.utm_campaign || null, events,
    // an error only counts as where they're stuck if they never got past it
    problem: (r.furthest < 4 && (st.verify_error?.detail || st.signup_error?.detail)) || (!st.logged_in && r.furthest < 4 && st.login_failed?.detail) || null };
}
export function maskEmail(e) {
  const [u, d] = String(e).split("@");
  if (!d) return "Account";
  return `${u.slice(0, 2)}${"•".repeat(Math.max(1, Math.min(6, u.length - 2)))}@${d}`;
}

// names for the actions in a journey
export const ACTION_LABELS = {
  visit: "Visited", signup_view: "Opened sign-up", signup_submitted: "Submitted sign-up", google_clicked: "Clicked Google",
  signup_error: "Sign-up error", needs_verify: "Asked to verify email", verify_error: "Wrong or expired code", account_created: "Account made",
  login_view: "Opened log-in", login_submitted: "Tried to log in", login_failed: "Log-in failed", logged_in: "Logged in",
  onboarding_view: "Opened setup", setup_started: "Started setup", setup_done: "Finished setup", first_document: "First quote/invoice",
  first_sent: "Sent first document", first_payment: "First customer payment", upgraded: "Paid for Usetally",
};

export function toCsv(rows, { showEmail = false } = {}) {
  const head = ["visitor", "account", "first_seen", "last_seen", "source", "campaign", "device", "country", "landing_page", "pages", "furthest_step", ...STEPS.map((s) => s.key), "problem"];
  const q = (v) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = [head.join(",")];
  for (const r of rows) {
    const j = journey(r, { showEmail });
    lines.push([r.visitor_id, j.who || "", r.first_seen, r.last_seen, r.source, r.utm_campaign || "", r.device, r.country || "", r.first_path, r.pages, j.stage.label,
      ...STEPS.map((s) => (s.n === 1 ? r.first_seen : r.steps?.[s.key]?.at || "")), j.problem || ""].map(q).join(","));
  }
  return lines.join("\n");
}
