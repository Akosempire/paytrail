import Link from "next/link";
import { AlertTriangle, Download, Filter, Globe, KeyRound, LogIn, MousePointerClick, Smartphone, UserPlus, Users, Wallet, CheckCircle2 } from "lucide-react";
import { Badge, Callout, Card, CardHeader, EmptyState, PageHeader, StatCard, cx } from "@/components/ui";
import { ACTION_LABELS, DEVICES, PERIODS, SOURCES, STEPS, journey, summarize } from "@/lib/funnel-core";
import { CopySql } from "@/components/funnel-copy";

const LAGOS = "Africa/Lagos";
const when = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const m = Math.round((Date.now() - d.getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: LAGOS });
};
const time = (iso) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: LAGOS });
const n = (v) => Number(v || 0).toLocaleString("en-GB");

export function readFilters(sp = {}) {
  return {
    period: PERIODS[sp.period] ? sp.period : "7d",
    source: SOURCES[sp.source] ? sp.source : null,
    device: DEVICES[sp.device] ? sp.device : null,
  };
}

function Pills({ base, f, name, options, allLabel }) {
  const href = (v) => {
    const q = new URLSearchParams();
    const next = { ...f, [name]: v };
    if (next.period && next.period !== "7d") q.set("period", next.period);
    if (next.source) q.set("source", next.source);
    if (next.device) q.set("device", next.device);
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  const items = [...(allLabel ? [[null, allLabel]] : []), ...Object.entries(options)];
  return (
    <div className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-tray p-1 [scrollbar-width:none]">
      {items.map(([k, label]) => {
        const on = (f[name] || null) === k || (name === "period" && f.period === k);
        return <Link key={k || "all"} href={href(k)} scroll={false} aria-current={on ? "true" : undefined}
          className={cx("inline-flex h-8 shrink-0 items-center rounded-md px-3 text-[13px] font-medium", on ? "bg-surface text-ink shadow-[var(--shadow-xs)] ring-1 ring-line" : "text-ink-3 hover:text-ink")}>{label}</Link>;
      })}
    </div>
  );
}

function FunnelBars({ s }) {
  const max = Math.max(1, s.steps[0].value);
  return (
    <ol className="flex flex-col">
      {s.steps.map((st, i) => {
        const worst = s.worst && s.worst.n === st.n;
        return (
          <li key={st.key}>
            {i > 0 && (
              <div className={cx("ml-3 flex items-center gap-2 border-l-2 py-1.5 pl-4 text-[12px]", worst ? "border-danger text-danger-ink" : "border-line text-ink-3")}>
                {st.lost > 0 ? <span className="tabular-nums">−{n(st.lost)} dropped here · {Math.round(100 - st.fromPrev)}% of the step before</span> : <span>no drop</span>}
                {worst && <Badge tone="danger" size="sm">Biggest drop</Badge>}
              </div>
            )}
            <div className="flex items-center gap-3">
              <span className={cx("flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums", st.value ? "bg-brand text-white" : "bg-tray text-ink-3")}>{st.n}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                  <span className="truncate font-medium text-ink">{st.label}</span>
                  <span className="shrink-0 tabular-nums text-ink-2"><b className="text-ink">{n(st.value)}</b><span className="ml-2 text-[12px] text-ink-3">{st.ofStart}%</span></span>
                </div>
                <div className="mt-1.5 h-2.5 rounded-full bg-tray"><div className={cx("h-full rounded-full", worst ? "bg-danger" : "bg-brand")} style={{ width: `${st.value ? Math.max(1.5, (st.value / max) * 100) : 0}%` }} /></div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function DayChart({ days }) {
  const W = 640, H = 180, P = 26, bw = (W - P * 2) / Math.max(1, days.length);
  const maxV = Math.max(1, ...days.map((d) => d.visits));
  const y = (v) => H - P - (v / maxV) * (H - P * 2);
  const every = Math.ceil(days.length / 10);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Visits and new accounts per day">
        <line x1={P} x2={W - P} y1={H - P} y2={H - P} stroke="currentColor" className="text-line" />
        {days.map((d, i) => (
          <g key={d.date}>
            <rect x={P + i * bw + bw * 0.15} y={y(d.visits)} width={bw * 0.7} height={Math.max(0, H - P - y(d.visits))} rx="3" className="fill-brand/25"><title>{`${d.date}: ${d.visits} visits, ${d.accounts} new accounts`}</title></rect>
            {d.accounts > 0 && <rect x={P + i * bw + bw * 0.15} y={y(d.accounts)} width={bw * 0.7} height={Math.max(0, H - P - y(d.accounts))} rx="3" className="fill-brand"><title>{`${d.date}: ${d.accounts} new accounts`}</title></rect>}
            {i % every === 0 && <text x={P + i * bw + bw / 2} y={H - 8} textAnchor="middle" className="fill-ink-3 text-[10px]">{d.date.slice(5).replace("-", "/")}</text>}
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 flex gap-4 text-[12px] text-ink-3"><span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-brand/25" />Visits</span><span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-brand" />New accounts</span></figcaption>
    </figure>
  );
}

function GroupTable({ rows, first }) {
  if (!rows.length) return <p className="px-5 pb-5 text-[13px] text-ink-3">No visitors yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px]">
        <thead><tr className="text-left text-[12px] text-ink-3"><th className="px-5 py-2 font-medium">{first}</th><th className="px-3 py-2 text-right font-medium">Visitors</th><th className="px-3 py-2 text-right font-medium">Accounts</th><th className="px-3 py-2 text-right font-medium">Sign-up rate</th><th className="px-5 py-2 text-right font-medium">Paying</th></tr></thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.key || r.path}><td className="max-w-[220px] truncate px-5 py-2.5 font-medium text-ink">{r.label || r.path}</td><td className="px-3 py-2.5 text-right tabular-nums">{n(r.visitors)}</td><td className="px-3 py-2.5 text-right tabular-nums">{n(r.accounts)}</td><td className="px-3 py-2.5 text-right tabular-nums">{r.rate}%</td><td className="px-5 py-2.5 text-right tabular-nums">{r.paying != null ? n(r.paying) : "—"}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Dots({ furthest }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`Reached step ${furthest} of ${STEPS.length}`}>
      {STEPS.map((s) => <span key={s.n} title={s.label} className={cx("h-1.5 w-3 rounded-full", s.n <= furthest ? (s.n >= 10 ? "bg-success" : "bg-brand") : "bg-line-strong/50")} />)}
    </span>
  );
}

function Journeys({ rows, showEmail }) {
  const list = [...rows].sort((a, b) => Date.parse(b.last_seen) - Date.parse(a.last_seen)).slice(0, 80).map((r) => journey(r, { showEmail }));
  if (!list.length) return <div className="p-5 pt-0"><EmptyState compact icon={Users} title="No visitors in this period" description="Visitors show here as soon as they open the site." /></div>;
  return (
    <ul className="divide-y divide-line">
      {list.map((j) => (
        <li key={j.id}>
          <details className="group">
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3 hover:bg-tray/60 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium text-ink">{j.who || `Visitor ${j.id.slice(0, 5)}`}</span>
                <span className="block truncate text-[12px] text-ink-3">{SOURCES[j.source] || j.source}{j.campaign ? ` · ${j.campaign}` : ""} · {DEVICES[j.device] || j.device}{j.country ? ` · ${j.country}` : ""} · {n(j.pages)} page{j.pages === 1 ? "" : "s"}</span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <Dots furthest={j.furthest} />
                <span className={cx("text-[12px]", j.problem ? "text-danger-ink" : "text-ink-2")}>{j.problem ? `Stuck: ${j.problem}` : j.stage.label}</span>
              </span>
              <span className="w-20 text-right text-[12px] text-ink-3">{when(j.lastSeen)}</span>
            </summary>
            <div className="border-t border-line bg-tray/40 px-5 py-3">
              <p className="mb-2 text-[12px] text-ink-3">Landed on <span className="font-mono text-ink-2">{j.firstPath || "/"}</span>{j.lastPath && j.lastPath !== j.firstPath ? <> · last page <span className="font-mono text-ink-2">{j.lastPath}</span></> : null}</p>
              <ol className="flex flex-col gap-1.5">
                {j.events.map((e) => (
                  <li key={e.key} className="flex flex-wrap items-baseline gap-x-3 text-[13px]">
                    <span className="w-28 shrink-0 tabular-nums text-ink-3">{time(e.at)}</span>
                    <span className={cx("font-medium", /error|failed/.test(e.key) ? "text-danger-ink" : "text-ink")}>{ACTION_LABELS[e.key] || e.key}{e.times > 1 ? ` ×${e.times}` : ""}</span>
                    {e.detail && <span className="text-ink-3">{e.detail}</span>}
                  </li>
                ))}
              </ol>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

const PROBLEM_TITLES = { signup_error: "Sign-up form errors", verify_error: "Email code problems", login_failed: "Failed log-ins" };

export function FunnelReport({ base, rows, missing, error, filters, showEmail, sql }) {
  const f = filters;
  if (missing) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Sign-up funnel" description="Every visitor's path from first visit to paying, and where they drop off." />
        <Callout tone="warn" title="One step left">Open Supabase → SQL Editor, paste this and press Run. Then refresh this page. It's safe to run more than once.</Callout>
        <CopySql sql={sql} name="RUN_NEW_2026-12-17a.sql" />
      </div>
    );
  }
  const s = summarize(rows, { period: f.period });
  const q = new URLSearchParams(Object.entries({ period: f.period, source: f.source, device: f.device }).filter(([, v]) => v)).toString();
  const reached = (k) => s.steps.find((x) => x.key === k)?.value || 0;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Sign-up funnel" description="Every visitor's path from first visit to paying, and where they drop off. Counts people who first came in this period."
        actions={<a href={`${base}/export${q ? `?${q}` : ""}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink ring-1 ring-line-strong hover:bg-tray"><Download className="size-4" />Export CSV</a>} />
      {error && <Callout tone="warn" title="Couldn't load the funnel">{error}</Callout>}
      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
        <Pills base={base} f={f} name="period" options={PERIODS} />
        <Pills base={base} f={f} name="source" options={SOURCES} allLabel="All sources" />
        <Pills base={base} f={f} name="device" options={DEVICES} allLabel="All devices" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Visitors" value={n(s.total)} hint={PERIODS[f.period]} icon={MousePointerClick} tone="brand" />
        <StatCard label="New accounts" value={n(reached("account_created"))} hint={`${s.signupRate}% of visitors`} icon={UserPlus} />
        <StatCard label="Finished setup" value={n(reached("setup_done"))} icon={CheckCircle2} />
        <StatCard label="Paying" value={n(reached("upgraded"))} hint={`${s.payingRate}% of new accounts`} icon={Wallet} tone="violet" />
        <StatCard label="Log-in success" value={s.login.tried || s.login.viewed ? `${s.login.success}%` : "—"} hint={`${n(s.login.in)} logged in`} icon={LogIn} className="col-span-2 lg:col-span-1" />
      </div>

      {s.worst && (
        <Callout tone="danger" icon={AlertTriangle} title={`Biggest drop: ${s.worst.from.label} → ${s.worst.label}`}>
          {n(s.worst.lost)} of {n(s.worst.from.value)} people ({Math.round(100 - s.worst.fromPrev)}%) stopped here.
        </Callout>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
        <Card><CardHeader icon={Filter} title="From first visit to paying" description="How many got at least this far." /><div className="p-5"><FunnelBars s={s} /></div></Card>
        <div className="flex flex-col gap-6">
          <Card><CardHeader title="Visits and new accounts" description="Per day, Lagos time." /><div className="p-5 pt-3"><DayChart days={s.days} /></div></Card>
          <Card>
            <CardHeader icon={KeyRound} title="Log-in" description="Returning people this period." />
            <dl className="grid grid-cols-3 gap-px bg-line">
              {[["Opened log-in", s.login.viewed], ["Tried", s.login.tried], ["Logged in", s.login.in], ["Failed tries", s.login.failedTimes], ["People who failed", s.login.failedPeople], ["Had to verify email", s.login.needsVerify]].map(([k, v]) => (
                <div key={k} className="bg-surface px-4 py-3"><dt className="text-[12px] text-ink-3">{k}</dt><dd className="mt-0.5 text-[18px] font-semibold tabular-nums text-ink">{n(v)}</dd></div>
              ))}
            </dl>
          </Card>
        </div>
      </div>

      {Object.keys(s.problems).length > 0 && (
        <Card>
          <CardHeader icon={AlertTriangle} iconTone="danger" title="What stopped people" description="Errors people hit on the way, most common first." />
          <div className="grid gap-px bg-line sm:grid-cols-3">
            {Object.entries(s.problems).map(([k, p]) => (
              <div key={k} className="bg-surface p-5">
                <p className="text-[13.5px] font-medium text-ink">{PROBLEM_TITLES[k]}</p>
                <p className="text-[12px] text-ink-3">{n(p.people)} people · {n(p.times)} times</p>
                <ul className="mt-3 flex flex-col gap-1.5 text-[13px]">{p.top.map((t) => <li key={t.detail} className="flex justify-between gap-3"><span className="text-ink-2">{t.detail}</span><span className="tabular-nums text-ink-3">{t.n}</span></li>)}</ul>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card><CardHeader icon={Globe} title="Where they came from" /><GroupTable rows={s.sources} first="Source" /></Card>
        <Card><CardHeader icon={Smartphone} title="Device" /><GroupTable rows={s.devices} first="Device" /></Card>
      </div>
      <Card><CardHeader title="Landing pages" description="The first page people opened." /><GroupTable rows={s.pages} first="Page" /></Card>

      <Card>
        <CardHeader icon={Users} title="People" description={`Latest ${Math.min(80, rows.length)} visitors. Tap one to see each step and when.${showEmail ? "" : " Emails are hidden on this view."}`} />
        <Journeys rows={rows} showEmail={showEmail} />
      </Card>
    </div>
  );
}
