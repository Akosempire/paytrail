"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Bell, ChevronLeft, ChevronRight, Download, Eye, EyeOff, Handshake, Layers, Receipt, Send, Share2, Sparkles, Sun, Trophy, Users, Wallet, X, Zap, ArrowRight } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { CHANNEL_NAMES, MONTHS, formatCompact, humanWait } from "@/lib/year-review-core";

const ICONS = { send: Send, layers: Layers, wallet: Wallet, trophy: Trophy, users: Users, handshake: Handshake, zap: Zap, sun: Sun, eye: Eye, bell: Bell, receipt: Receipt, sparkles: Sparkles };
const HUES = ["#2E6BFF", "#C6F432", "#FF6B4A", "#8B5CF6", "#FFC83D", "#19C3A6"];

// counts up to `to` once shown (straight to the number when motion is reduced)
function CountUp({ to, format = (v) => Math.round(v).toLocaleString("en-NG"), ms = 1500, delay = 250 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setV(to); return; }
    let raf, start;
    const t = setTimeout(() => {
      const step = (now) => {
        start ??= now;
        const p = Math.min(1, (now - start) / ms);
        setV(to * (1 - Math.pow(1 - p, 4)));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); };
  }, [to, ms, delay]);
  return <span className="tabular-nums">{format(v)}</span>;
}

const Rise = ({ d = 0, className = "", children, as: T = "div" }) => <T className={`ys-rise ${className}`} style={{ animationDelay: `${d}ms` }}>{children}</T>;
const Kicker = ({ children, d = 0 }) => <Rise d={d} className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-white/60">{children}</Rise>;

// soft moving colour behind every slide
function Backdrop({ hue, hue2 }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="ys-blob absolute -left-1/3 -top-1/4 size-[120%] rounded-full opacity-45 blur-3xl" style={{ background: `radial-gradient(circle, ${hue} 0%, transparent 60%)` }} />
      <div className="ys-blob2 absolute -bottom-1/3 -right-1/3 size-[110%] rounded-full opacity-35 blur-3xl" style={{ background: `radial-gradient(circle, ${hue2} 0%, transparent 60%)` }} />
      <div className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:18px_18px]" />
    </div>
  );
}

function Confetti({ n = 28 }) {
  const bits = useMemo(() => Array.from({ length: n }, (_, i) => ({ left: (i * 37) % 100, delay: (i * 113) % 1400, dur: 2200 + ((i * 71) % 1600), hue: HUES[i % HUES.length], r: (i * 47) % 360, w: 6 + (i % 3) * 3 })), [n]);
  return (
    <div aria-hidden className="ys-confetti pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((b, i) => <span key={i} className="ys-fall absolute -top-4 block rounded-[2px]" style={{ left: `${b.left}%`, width: b.w, height: b.w * 1.6, background: b.hue, animationDelay: `${b.delay}ms`, animationDuration: `${b.dur}ms`, transform: `rotate(${b.r}deg)` }} />)}
    </div>
  );
}

function Big({ children, d = 150, className = "" }) {
  return <Rise d={d} className={`text-[clamp(44px,14vw,76px)] font-bold leading-[0.95] tracking-[-0.04em] text-white ${className}`}>{children}</Rise>;
}
function Tile({ label, value, d }) {
  return (
    <Rise d={d} className="rounded-2xl bg-white/[0.07] px-4 py-3 ring-1 ring-white/10 backdrop-blur">
      <div className="text-[24px] font-bold tabular-nums tracking-tight text-white">{value}</div>
      <div className="text-[12.5px] text-white/65">{label}</div>
    </Rise>
  );
}

// the slides that have something to show, in order
function buildSlides(s, { business, accent, showAmounts }) {
  const money = (v) => formatMoney(v, s.currency);
  const slides = [];
  const add = (key, hue, hue2, body, ms = 6500) => slides.push({ key, hue, hue2, body, ms });

  add("intro", accent, "#8B5CF6", () => (
    <div className="flex h-full flex-col justify-between">
      <Kicker>Usetally · year in review</Kicker>
      <div>
        <div className="flex text-[clamp(96px,34vw,168px)] font-bold leading-none tracking-[-0.06em] text-white">
          {String(s.year).split("").map((c, i) => <span key={i} className="ys-flip inline-block" style={{ animationDelay: `${200 + i * 140}ms` }}>{c}</span>)}
        </div>
        <Rise d={900} className="mt-4 max-w-[20ch] text-[22px] font-semibold leading-snug text-white">{business}, here&rsquo;s the year you built.</Rise>
      </div>
      <Rise d={1500} className="flex items-center gap-2 text-[13px] text-white/60"><span className="ys-pulse size-2 rounded-full bg-white" />Tap to begin</Rise>
    </div>
  ), 5000);

  if (s.quiet) {
    add("start", "#19C3A6", accent, () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>Your story starts now</Kicker>
        <Big>2027 is yours.</Big>
        <Rise d={500} className="max-w-[28ch] text-[17px] leading-relaxed text-white/75">Send your first quote or invoice and next January this screen fills up with your wins.</Rise>
        <Rise d={800}><Link href="/app/invoices/new" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#0B0D12]">New invoice <ArrowRight className="size-4" /></Link></Rise>
      </div>
    ), 60000);
    return slides;
  }

  if (s.collected > 0 || s.invoiced > 0) {
    const others = Object.entries(s.otherCurrencies || {});
    add("money", "#C6F432", "#19C3A6", () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>{s.collected > 0 ? "Money in" : "Money billed"}</Kicker>
        <Rise d={100} className="text-[22px] font-semibold text-white/80">{s.collected > 0 ? "This year you collected" : "This year you invoiced"}</Rise>
        <Big d={250} className="text-[#C6F432]">{showAmounts ? <CountUp to={s.collected > 0 ? s.collected : s.invoiced} format={(v) => formatCompact(v, s.currency)} /> : "••••••"}</Big>
        <div className="grid grid-cols-2 gap-2.5">
          {s.collected > 0 && <Tile d={900} label={`payment${s.payments === 1 ? "" : "s"} recorded`} value={<CountUp to={s.payments} delay={900} />} />}
          {s.collected > 0 && s.invoiced > 0 && <Tile d={1050} label="invoiced in total" value={showAmounts ? formatCompact(s.invoiced, s.currency) : "••••"} />}
          {s.biggest && <Tile d={1200} label={`biggest invoice, ${s.biggest.number}`} value={showAmounts ? formatCompact(s.biggest.total, s.currency) : "••••"} />}
        </div>
        {others.length > 0 && showAmounts && <Rise d={1400} className="text-[13px] text-white/55">Plus {others.map(([c, v]) => formatCompact(v, c)).join(", ")} in other currencies.</Rise>}
      </div>
    ));
  }

  add("sent", "#2E6BFF", "#8B5CF6", () => (
    <div className="flex h-full flex-col justify-center gap-5">
      <Kicker>Work sent</Kicker>
      <Rise d={100} className="text-[22px] font-semibold text-white/80">You sent</Rise>
      <Big><CountUp to={s.sent} /></Big>
      <Rise d={350} className="text-[22px] font-semibold text-white/80">quotes and invoices.</Rise>
      <div className="grid grid-cols-2 gap-2.5">
        <Tile d={800} label={`quote${s.quotesSent === 1 ? "" : "s"}`} value={<CountUp to={s.quotesSent} delay={800} />} />
        <Tile d={950} label={`invoice${s.invoicesSent === 1 ? "" : "s"}`} value={<CountUp to={s.invoicesSent} delay={950} />} />
        {s.receipts > 0 && <Tile d={1100} label={`receipt${s.receipts === 1 ? "" : "s"} issued`} value={<CountUp to={s.receipts} delay={1100} />} />}
        {s.reminders > 0 && <Tile d={1250} label="reminders sent for you" value={<CountUp to={s.reminders} delay={1250} />} />}
      </div>
    </div>
  ));

  if (s.bestMonth) {
    const byMoney = s.collected > 0;
    const max = Math.max(1, ...s.months.map((m) => (byMoney ? m.collected : m.sent)));
    add("months", "#FFC83D", "#FF6B4A", () => (
      <div className="flex h-full flex-col justify-center gap-6">
        <Kicker>Your best month</Kicker>
        <Big className="text-[#FFC83D]">{s.bestMonth.name}</Big>
        <Rise d={350} className="text-[18px] leading-snug text-white/80">
          {byMoney ? <>was your biggest month{showAmounts ? <>, with <b className="text-white">{money(s.bestMonth.collected)}</b> collected</> : ""}.</> : <>was your busiest month, with <b className="text-white">{s.bestMonth.sent}</b> sent.</>}
        </Rise>
        <div className="flex h-44 items-end gap-1.5" role="img" aria-label={`By month: ${s.months.map((m) => `${m.month} ${byMoney ? formatCompact(m.collected, s.currency) : m.sent}`).join(", ")}`}>
          {s.months.map((m, i) => {
            const v = byMoney ? m.collected : m.sent;
            const top = m.i === s.bestMonth.i;
            return (
              <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <div className="ys-grow w-full rounded-t-md" style={{ height: `${Math.max(3, (v / max) * 100)}%`, background: top ? "#FFC83D" : "rgba(255,255,255,.22)", animationDelay: `${500 + i * 70}ms` }} />
                <span className={`font-mono text-[9px] ${top ? "text-[#FFC83D]" : "text-white/45"}`}>{m.month[0]}</span>
              </div>
            );
          })}
        </div>
      </div>
    ));
  }

  if (s.reached > 0) {
    const ch = Object.entries(s.channels || {}).sort((a, b) => b[1] - a[1]).slice(0, 4);
    add("reach", "#8B5CF6", "#2E6BFF", () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>Your reach</Kicker>
        <Rise d={100} className="text-[22px] font-semibold text-white/80">Your work reached</Rise>
        <Big><CountUp to={s.reached} /></Big>
        <Rise d={350} className="text-[22px] font-semibold text-white/80">customer{s.reached === 1 ? "" : "s"}.</Rise>
        <div className="grid grid-cols-2 gap-2.5">
          {s.opens > 0 && <Tile d={800} label="times customers opened your documents" value={<CountUp to={s.opens} delay={800} />} />}
          {s.newCustomers > 0 && <Tile d={950} label={`new customer${s.newCustomers === 1 ? "" : "s"} added`} value={<CountUp to={s.newCustomers} delay={950} />} />}
        </div>
        {ch.length > 0 && (
          <Rise d={1200} className="flex flex-wrap gap-2">
            {ch.map(([c, n]) => <span key={c} className="rounded-full bg-white/10 px-3 py-1.5 text-[13px] text-white ring-1 ring-white/15">{CHANNEL_NAMES[c] || c} · {n}</span>)}
          </Rise>
        )}
      </div>
    ));
  }

  if (s.topCustomer) {
    add("customer", "#FF6B4A", "#FFC83D", () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>Your top customer</Kicker>
        <Rise d={150} className="ys-pop inline-flex size-20 items-center justify-center rounded-3xl bg-[#FF6B4A] text-[34px] font-bold text-white shadow-[0_20px_60px_-10px_#FF6B4A]">{s.topCustomer.name.slice(0, 1).toUpperCase()}</Rise>
        <Big d={400} className="break-words text-[clamp(36px,11vw,58px)]">{s.topCustomer.name}</Big>
        <Rise d={800} className="text-[17px] leading-relaxed text-white/75">
          {s.topCustomer.paid > 0 && showAmounts ? <>Paid you <b className="text-white">{money(s.topCustomer.paid)}</b>{s.topCustomer.payments > 1 ? <> over {s.topCustomer.payments} payments</> : null}. </> : null}
          {s.topCustomer.docs > 0 ? <>You sent them {s.topCustomer.docs} quote{s.topCustomer.docs === 1 ? "" : "s"} and invoice{s.topCustomer.docs === 1 ? "" : "s"}.</> : null}
        </Rise>
        <Rise d={1100} className="text-[12.5px] text-white/45">Names stay here. They&rsquo;re never on your share card.</Rise>
      </div>
    ));
  }

  if (s.quotesSent >= 2) {
    const C = 2 * Math.PI * 54;
    add("won", "#19C3A6", "#C6F432", () => (
      <div className="flex h-full flex-col justify-center gap-6">
        <Kicker>Quotes won</Kicker>
        <Rise d={100} className="relative mx-auto size-56">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90">
            <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="10" />
            <circle cx="60" cy="60" r="54" fill="none" stroke="#19C3A6" strokeWidth="10" strokeLinecap="round" className="ys-ring" style={{ strokeDasharray: C, "--ys-off": C * (1 - s.winRate / 100), strokeDashoffset: C * (1 - s.winRate / 100) }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-[54px] font-bold tracking-tight text-white"><CountUp to={s.winRate} delay={400} />%</span><span className="text-[13px] text-white/60">won</span></div>
        </Rise>
        <Rise d={700} className="text-center text-[20px] font-semibold leading-snug text-white">You won {s.quotesWon} of {s.quotesSent} quotes</Rise>
        {s.wonValue > 0 && showAmounts && <Rise d={900} className="text-center text-[15px] text-white/70">That&rsquo;s {money(s.wonValue)} of work you said yes to.</Rise>}
      </div>
    ));
  }

  if (s.medianDays != null || s.topDay) {
    add("speed", "#2E6BFF", "#19C3A6", () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>Getting paid</Kicker>
        {s.medianDays != null && <>
          <Rise d={100} className="text-[22px] font-semibold text-white/80">Customers paid you in</Rise>
          <Big><CountUp to={s.medianDays} format={(v) => (s.medianDays < 10 ? v.toFixed(1).replace(/\.0$/, "") : Math.round(v))} /> <span className="text-[0.5em] tracking-tight">day{s.medianDays === 1 ? "" : "s"}</span></Big>
          <Rise d={350} className="text-[15px] text-white/65">on a typical invoice, from sending to paid in full.</Rise>
        </>}
        <div className="mt-2 flex flex-col gap-2.5">
          {s.fastestMinutes != null && <Rise d={800} className="flex items-center gap-3 rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10"><Zap className="size-5 shrink-0 text-[#FFC83D]" /><span className="text-[15px] text-white">Fastest: paid <b>{humanWait(s.fastestMinutes)}</b> after you sent it.</span></Rise>}
          {s.topDay && <Rise d={1000} className="flex items-center gap-3 rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10"><Wallet className="size-5 shrink-0 text-[#C6F432]" /><span className="text-[15px] text-white"><b>{s.topDay}</b> were payday. Most money came in then.</span></Rise>}
        </div>
      </div>
    ));
  }

  if (s.topItems.length) {
    const max = Math.max(1, ...s.topItems.map((t) => t.value));
    add("items", "#FFC83D", "#8B5CF6", () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>Best sellers</Kicker>
        <Rise d={100} className="text-[26px] font-bold leading-tight tracking-tight text-white">What you billed for most</Rise>
        <ol className="flex flex-col gap-3">
          {s.topItems.map((t, i) => (
            <Rise as="li" key={t.name} d={400 + i * 220} className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-[13px] text-[#FFC83D]">0{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-[16px] font-semibold text-white">{t.name}</span>
                {showAmounts && <span className="shrink-0 text-[14px] tabular-nums text-white/80">{formatCompact(t.value, s.currency)}</span>}
              </div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="ys-grow-x h-full rounded-full bg-[#FFC83D]" style={{ width: `${(t.value / max) * 100}%`, animationDelay: `${600 + i * 220}ms` }} /></div>
              <div className="mt-1.5 text-[12px] text-white/50">{Number(t.quantity).toLocaleString("en-NG")} billed on {t.times} invoice{t.times === 1 ? "" : "s"}</div>
            </Rise>
          ))}
        </ol>
      </div>
    ));
  }

  if (s.kept != null && showAmounts) {
    add("kept", "#C6F432", "#2E6BFF", () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>After costs</Kicker>
        <Rise d={100} className="text-[22px] font-semibold text-white/80">On paid jobs with costs, you kept</Rise>
        <Big className="text-[#C6F432]"><CountUp to={s.kept} format={(v) => formatCompact(v, s.currency)} /></Big>
        <Rise d={600} className="text-[14px] text-white/60">Only people who can see costs see this.</Rise>
      </div>
    ));
  }

  const got = s.badges.filter((b) => b.earned);
  if (got.length) {
    add("badges", "#8B5CF6", "#FF6B4A", () => (
      <div className="relative h-full">
        <Confetti n={24} />
        <div className="relative z-10 flex h-full flex-col justify-center gap-5">
        <Kicker>Achievements</Kicker>
        <Rise d={100} className="text-[28px] font-bold leading-tight tracking-tight text-white">You unlocked {got.length} achievement{got.length === 1 ? "" : "s"}</Rise>
        <div className="grid grid-cols-2 gap-2.5">
          {got.slice(0, 8).map((b, i) => {
            const I = ICONS[b.icon] || Trophy;
            return (
              <div key={b.id} className="ys-pop flex flex-col gap-2 rounded-2xl bg-[#1a1530]/80 p-3.5 ring-1 ring-white/12 backdrop-blur" style={{ animationDelay: `${400 + i * 160}ms` }}>
                <span className="flex size-9 items-center justify-center rounded-xl" style={{ background: HUES[i % HUES.length] }}><I className="size-[18px] text-[#0B0D12]" /></span>
                <span className="text-[14px] font-semibold leading-tight text-white">{b.title}</span>
                <span className="text-[11.5px] leading-snug text-white/60">{b.line}</span>
              </div>
            );
          })}
        </div>
        {s.badges.length > got.length && <Rise d={1700} className="text-[13px] text-white/55">{s.badges.length - got.length} more to chase in {s.year + 1}.</Rise>}
        </div>
      </div>
    ), 9000);
  }
  return slides;
}

export function YearStory({ review: s, business, accent = "#2E6BFF" }) {
  const [showAmounts, setShowAmounts] = useState(true);
  const slides = useMemo(() => [...buildSlides(s, { business, accent, showAmounts }), ...(s.quiet ? [] : [{ key: "share", hue: accent, hue2: "#C6F432", ms: 0, share: true }])], [s, business, accent, showAmounts]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0); // restarts the progress bar
  const holdRef = useRef(null);
  const cur = slides[Math.min(i, slides.length - 1)];
  const go = useCallback((n) => { setI((x) => Math.max(0, Math.min(slides.length - 1, typeof n === "function" ? n(x) : n))); setTick((t) => t + 1); }, [slides.length]);

  // auto-advance
  useEffect(() => {
    if (paused || !cur?.ms || i >= slides.length - 1) return;
    const t = setTimeout(() => go((x) => x + 1), cur.ms);
    return () => clearTimeout(t);
  }, [i, paused, cur, slides.length, go, tick]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); go((x) => x + 1); }
      if (e.key === "ArrowLeft") go((x) => x - 1);
    };
    window.addEventListener("keydown", onKey);
    const html = document.documentElement; const prev = html.style.overflow; html.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); html.style.overflow = prev; };
  }, [go]);

  // tap left/right to move, press and hold to pause
  const down = () => { holdRef.current = setTimeout(() => setPaused(true), 220); };
  const up = (e) => {
    clearTimeout(holdRef.current);
    if (paused) { setPaused(false); return; }
    if (e.target.closest("a,button,[data-no-tap]")) return;
    const r = e.currentTarget.getBoundingClientRect();
    go((x) => (e.clientX - r.left < r.width * 0.3 ? x - 1 : x + 1));
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#07080B]" role="dialog" aria-label={`Your ${s.year} on Usetally`}>
      <style>{CSS}</style>
      <div aria-hidden className="absolute inset-0 hidden opacity-60 blur-3xl sm:block" style={{ background: `radial-gradient(40% 50% at 50% 50%, ${cur.hue}55, transparent 70%)`, transition: "background 700ms" }} />
      <section className="relative h-[100dvh] w-full overflow-hidden bg-[#0B0D12] text-white sm:h-[min(92dvh,860px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[32px] sm:shadow-[0_40px_120px_-20px_rgba(0,0,0,.8)] sm:ring-1 sm:ring-white/10"
        onPointerDown={down} onPointerUp={up} onPointerLeave={() => { clearTimeout(holdRef.current); }}>
        <Backdrop key={`bg-${cur.key}`} hue={cur.hue} hue2={cur.hue2} />
        {/* progress */}
        <div className="absolute inset-x-0 top-0 z-20 flex gap-1 px-3 pt-[max(12px,env(safe-area-inset-top))]">
          {slides.map((sl, n) => (
            <div key={sl.key} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/20">
              <div key={n === i ? `on-${tick}` : "off"} className={n < i ? "h-full w-full bg-white" : n === i && sl.ms ? "ys-bar h-full bg-white" : n === i ? "h-full w-full bg-white" : "h-full w-0"}
                style={n === i && sl.ms ? { animationDuration: `${sl.ms}ms`, animationPlayState: paused ? "paused" : "running" } : undefined} />
            </div>
          ))}
        </div>
        <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 pt-[max(26px,calc(env(safe-area-inset-top)+14px))]">
          <span className="truncate text-[13px] font-semibold text-white/85">{business}</span>
          <Link href="/app" data-no-tap aria-label="Close" className="-mr-2 flex size-10 items-center justify-center rounded-full text-white/80 hover:bg-white/10"><X className="size-5" /></Link>
        </div>

        <div key={`${cur.key}-${tick}`} className="relative z-10 h-full px-6 pb-[max(28px,env(safe-area-inset-bottom))] pt-24">
          {cur.share ? <ShareSlide s={s} business={business} accent={accent} showAmounts={showAmounts} setShowAmounts={setShowAmounts} onReplay={() => go(0)} /> : cur.body()}
        </div>
        {paused && <div className="absolute inset-x-0 bottom-6 z-20 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-white/50">Paused</div>}
      </section>
      {/* computers: arrows beside the story */}
      <div className="pointer-events-none absolute inset-0 hidden items-center justify-center sm:flex">
        <div className="flex w-[calc(min(92dvh,860px)*9/16+176px)] justify-between">
          <button type="button" onClick={() => go((x) => x - 1)} disabled={i === 0} aria-label="Back" className="pointer-events-auto flex size-12 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/20 disabled:opacity-0"><ChevronLeft className="size-6" /></button>
          <button type="button" onClick={() => go((x) => x + 1)} disabled={i >= slides.length - 1} aria-label="Next" className="pointer-events-auto flex size-12 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/20 disabled:opacity-0"><ChevronRight className="size-6" /></button>
        </div>
      </div>
    </div>
  );
}

function ShareSlide({ s, business, showAmounts, setShowAmounts, onReplay }) {
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const url = `/app/year/${s.year}/card${showAmounts ? "" : "?amounts=0"}`;
  const fileName = `my-${s.year}-on-usetally.png`;
  const getFile = async () => {
    const res = await fetch(url);
    if (!res.ok) throw new Error("card");
    return new File([await res.blob()], fileName, { type: "image/png" });
  };
  const share = async () => {
    setBusy("share"); setNote("");
    try {
      const file = await getFile();
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `My ${s.year} on Usetally. usetally.cc` });
      else { save(file); setNote("Saved the image. Post it from your gallery."); }
    } catch (e) { if (e?.name !== "AbortError") setNote("Couldn't make the image. Try again."); }
    setBusy("");
  };
  const save = (file) => { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = fileName; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const download = async () => { setBusy("save"); setNote(""); try { save(await getFile()); } catch { setNote("Couldn't make the image. Try again."); } setBusy(""); };
  const got = s.badges.filter((b) => b.earned && (showAmounts || b.id !== "money"));
  return (
    <div className="relative flex h-full flex-col justify-center gap-4" data-no-tap>
      <Kicker>Your {s.year}, in one card</Kicker>
      <Rise d={100} className="ys-card relative overflow-hidden rounded-3xl bg-[linear-gradient(160deg,#1A2340,#0F1220_55%,#1B1030)] p-5 ring-1 ring-white/15">
        <div aria-hidden className="absolute -right-10 -top-10 size-48 rounded-full bg-[#2E6BFF] opacity-40 blur-2xl" />
        <div aria-hidden className="absolute -bottom-12 -left-8 size-44 rounded-full bg-[#C6F432] opacity-25 blur-2xl" />
        <div className="relative flex flex-col">
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/55">My {s.year} on Usetally</span>
          <span className="mt-1 truncate text-[20px] font-bold text-white">{business}</span>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {showAmounts && s.collected > 0 && <Stat k="Collected" v={formatCompact(s.collected, s.currency)} hue="#C6F432" />}
            <Stat k="Quotes and invoices" v={s.sent.toLocaleString("en-NG")} hue="#2E6BFF" />
            <Stat k="Customers reached" v={s.reached.toLocaleString("en-NG")} hue="#8B5CF6" />
            {s.quotesSent >= 2 && <Stat k="Quotes won" v={`${s.winRate}%`} hue="#19C3A6" />}
            {(!showAmounts || s.collected === 0) && s.opens > 0 && <Stat k="Times opened" v={s.opens.toLocaleString("en-NG")} hue="#FFC83D" />}
          </div>
          {got.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{got.slice(0, 4).map((b) => <span key={b.id} className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white ring-1 ring-white/15">{b.title}</span>)}</div>}
          <span className="mt-3 text-right font-mono text-[11px] text-white/55">usetally.cc</span>
        </div>
      </Rise>
      <Rise d={400} className="flex flex-col gap-2.5">
        <button type="button" onClick={share} disabled={!!busy} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-semibold text-[#0B0D12] disabled:opacity-60"><Share2 className="size-4" />{busy === "share" ? "Making your card…" : "Share my year"}</button>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={download} disabled={!!busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white/10 text-[14px] font-medium text-white ring-1 ring-white/15 disabled:opacity-60"><Download className="size-4" />{busy === "save" ? "Saving…" : "Save image"}</button>
          <button type="button" onClick={() => setShowAmounts((v) => !v)} aria-pressed={!showAmounts} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white/10 text-[14px] font-medium text-white ring-1 ring-white/15">{showAmounts ? <EyeOff className="size-4" /> : <Eye className="size-4" />}{showAmounts ? "Hide amounts" : "Show amounts"}</button>
        </div>
        {note && <p className="text-center text-[13px] text-white/70" role="status">{note}</p>}
        <div className="flex items-center justify-between pt-1 text-[13px]">
          <button type="button" onClick={onReplay} className="text-white/60 hover:text-white">Watch again</button>
          <Link href="/app/invoices/new" className="inline-flex items-center gap-1.5 font-semibold text-white">Start {s.year + 1} strong <ArrowRight className="size-4" /></Link>
        </div>
      </Rise>
    </div>
  );
}
const Stat = ({ k, v, hue }) => (
  <div className="rounded-2xl bg-white/[0.06] p-3 ring-1 ring-white/10">
    <div className="text-[22px] font-bold tabular-nums tracking-tight" style={{ color: hue }}>{v}</div>
    <div className="text-[11.5px] text-white/60">{k}</div>
  </div>
);

const CSS = `
.ys-rise{opacity:0;animation:ys-rise .8s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes ys-rise{from{opacity:0;transform:translateY(22px);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}
.ys-flip{opacity:0;animation:ys-flip .9s cubic-bezier(.2,.9,.25,1.2) forwards;transform-origin:50% 100%}
@keyframes ys-flip{from{opacity:0;transform:translateY(60%) rotateX(80deg)}to{opacity:1;transform:none}}
.ys-pop{opacity:0;animation:ys-pop .7s cubic-bezier(.3,1.5,.5,1) forwards}
@keyframes ys-pop{from{opacity:0;transform:scale(.5)}to{opacity:1;transform:none}}
.ys-grow{transform:scaleY(0);transform-origin:bottom;animation:ys-grow .9s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes ys-grow{to{transform:scaleY(1)}}
.ys-grow-x{transform:scaleX(0);transform-origin:left;animation:ys-growx 1s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes ys-growx{to{transform:scaleX(1)}}
.ys-ring{animation:ys-ring 1.6s .4s cubic-bezier(.2,.8,.2,1) both}
@keyframes ys-ring{from{stroke-dashoffset:${(2 * Math.PI * 54).toFixed(2)}}to{stroke-dashoffset:var(--ys-off)}}
.ys-bar{width:0;animation:ys-bar linear forwards}
@keyframes ys-bar{to{width:100%}}
.ys-blob{animation:ys-drift 14s ease-in-out infinite alternate}
.ys-blob2{animation:ys-drift 18s ease-in-out infinite alternate-reverse}
@keyframes ys-drift{from{transform:translate(0,0) scale(1)}to{transform:translate(8%,6%) scale(1.12)}}
.ys-fall{animation:ys-fall linear 1 both}
@keyframes ys-fall{from{transform:translateY(-20px) rotate(0)}to{transform:translateY(110vh) rotate(540deg)}}
.ys-pulse{animation:ys-pulse 1.4s ease-in-out infinite}
@keyframes ys-pulse{50%{opacity:.25;transform:scale(.7)}}
@media (prefers-reduced-motion: reduce){.ys-rise,.ys-flip,.ys-pop{animation-duration:1ms;animation-delay:0ms!important}.ys-grow,.ys-grow-x,.ys-ring{animation-duration:1ms}.ys-blob,.ys-blob2,.ys-fall,.ys-pulse{animation:none}.ys-fall{display:none}}
`;
