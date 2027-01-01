"use client";

// "Your year on Usetally": a tap-through story. Each slide is a bold colour
// field with one big number, one joke and one small moving drawing.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Download, Eye, EyeOff, Share2, X } from "lucide-react";
import { formatMoney } from "@/lib/money";
import {
  CHANNEL_NAMES, clockHour, crowd, formatCompact, hourLine, humanWait, opensLine, paceLine, speedLine, treats, winLine,
} from "@/lib/year-review-core";

const INK = "#0B0D12";
const C = { lime: "#C6F432", blue: "#2E6BFF", coral: "#FF6B4A", lilac: "#B9A3FF", yellow: "#FFC83D", mint: "#2ED3B7", cream: "#F4EFE6", ink: INK };
const DARK_HUES = new Set([C.blue, "#5B5BD6", "#8B5CF6"]);

// ---------- little helpers ----------

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => { setR(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false); }, []);
  return r;
}

function CountUp({ to, format = (v) => Math.round(v).toLocaleString("en-NG"), ms = 1600, delay = 300 }) {
  const reduced = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (reduced) { setV(to); return; }
    let raf, start;
    const t = setTimeout(() => {
      const step = (now) => { start ??= now; const p = Math.min(1, (now - start) / ms); setV(to * (1 - Math.pow(1 - p, 4))); if (p < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); };
  }, [to, ms, delay, reduced]);
  return <span className="tabular-nums">{format(v)}</span>;
}

const Rise = ({ d = 0, className = "", style, children, as: T = "div" }) => <T className={`ys-rise ${className}`} style={{ animationDelay: `${d}ms`, ...style }}>{children}</T>;
const Kicker = ({ children, d = 0 }) => <Rise d={d} className="font-mono text-[11px] font-semibold uppercase tracking-[0.24em] opacity-70">{children}</Rise>;
const Huge = ({ children, d = 200, className = "" }) => <Rise d={d} className={`text-[clamp(54px,17vw,92px)] font-black leading-[0.9] tracking-[-0.055em] ${className}`}>{children}</Rise>;
const Joke = ({ children, d = 900, className = "" }) => <Rise d={d} className={`max-w-[26ch] text-[19px] font-semibold leading-snug ${className}`}>{children}</Rise>;
const Pill = ({ children, d, dark }) => <Rise d={d} as="span" className={`inline-flex items-center rounded-full px-3 py-1.5 text-[13px] font-semibold ${dark ? "bg-black/85 text-white" : "bg-white/90 text-[#0B0D12]"}`}>{children}</Rise>;

// tally marks: groups of four strokes and a slash, drawn one by one
function Tally({ groups = 4, color = INK, d = 200, size = 64 }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-3" aria-hidden>
      {Array.from({ length: groups }).map((_, g) => (
        <svg key={g} width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round">
          {[10, 22, 34, 46].map((x, k) => <path key={k} d={`M${x} 8 L${x + 1} 56`} className="ys-draw" style={{ animationDelay: `${d + (g * 5 + k) * 110}ms` }} pathLength="1" />)}
          <path d="M2 44 L60 18" className="ys-draw" style={{ animationDelay: `${d + (g * 5 + 4) * 110}ms` }} pathLength="1" />
        </svg>
      ))}
    </div>
  );
}

// paper planes crossing the screen
function Planes({ n = 6 }) {
  const ps = useMemo(() => Array.from({ length: n }, (_, i) => ({ top: 8 + ((i * 37) % 70), delay: i * 420, dur: 3200 + ((i * 53) % 1400), s: 26 + ((i * 17) % 22) })), [n]);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {ps.map((p, i) => (
        <svg key={i} className="ys-fly absolute -left-16" style={{ top: `${p.top}%`, width: p.s, height: p.s, animationDelay: `${p.delay}ms`, animationDuration: `${p.dur}ms` }} viewBox="0 0 24 24" fill="#fff" opacity=".9">
          <path d="M2 11 22 3l-6 18-4-7-10-3Z" /><path d="m12 14 10-11" stroke="#2E6BFF" strokeWidth="1.2" />
        </svg>
      ))}
    </div>
  );
}

function Crown({ d = 1400 }) {
  return (
    <svg className="ys-drop" style={{ animationDelay: `${d}ms` }} width="34" height="26" viewBox="0 0 34 26" aria-hidden>
      <path d="M2 24h30l-2-16-7 7-6-12-6 12-7-7-2 16Z" fill={INK} /><circle cx="3" cy="7" r="2.5" fill={INK} /><circle cx="17" cy="2.5" r="2.5" fill={INK} /><circle cx="31" cy="7" r="2.5" fill={INK} />
    </svg>
  );
}

// seats filling up (a danfo, a BRT bus…)
function Seats({ filled, seats }) {
  const show = Math.min(seats, 60);
  const on = Math.min(filled, show);
  return (
    <div className="grid grid-cols-10 gap-1.5" aria-hidden>
      {Array.from({ length: show }).map((_, i) => (
        <span key={i} className="ys-pop flex aspect-square items-end justify-center rounded-t-full rounded-b-md" style={{ background: i < on ? INK : "rgba(11,13,18,.15)", animationDelay: `${500 + i * (900 / show)}ms` }}>
          {i < on && <span className="mb-[22%] size-[34%] rounded-full bg-[#FF6B4A]" />}
        </span>
      ))}
    </div>
  );
}

function Stamp({ children, d = 500, rotate = -12, color = INK, className = "" }) {
  return <div className={`ys-slam inline-block rounded-xl border-[5px] px-4 py-1.5 font-black uppercase tracking-[0.08em] ${className}`} style={{ color, borderColor: color, "--r": `${rotate}deg`, animationDelay: `${d}ms` }}>{children}</div>;
}

function Vinyl({ label = "#FFC83D" }) {
  return (
    <div className="ys-rise relative mx-auto size-40" style={{ animationDelay: "150ms" }} aria-hidden>
      <div className="ys-spin relative size-full rounded-full" style={{ background: `radial-gradient(circle, ${label} 0 21%, #111 21.5% 24%, #1b1b1f 24.5% 100%)`, boxShadow: "0 20px 50px -15px rgba(0,0,0,.6)" }}>
        {[30, 36, 42].map((r) => <div key={r} className="absolute rounded-full border border-white/[0.07]" style={{ inset: `${50 - r}%` }} />)}
        <div className="absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black" />
        <div className="absolute left-[60%] top-[22%] h-6 w-1.5 rotate-45 rounded bg-white/25" />
      </div>
    </div>
  );
}

function Stopwatch({ d = 300 }) {
  return (
    <svg width="96" height="106" viewBox="0 0 120 132" className="ys-rise" style={{ animationDelay: `${d}ms` }} aria-hidden>
      <rect x="50" y="0" width="20" height="12" rx="3" fill={C.lime} />
      <circle cx="60" cy="74" r="52" fill="none" stroke={C.lime} strokeWidth="8" />
      {Array.from({ length: 12 }).map((_, i) => <line key={i} x1="60" y1="30" x2="60" y2="37" stroke="rgba(255,255,255,.5)" strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 30} 60 74)`} />)}
      <line x1="60" y1="74" x2="60" y2="36" stroke="#fff" strokeWidth="5" strokeLinecap="round" className="ys-hand" />
      <circle cx="60" cy="74" r="6" fill={C.lime} />
    </svg>
  );
}

function SunMoon({ night }) {
  return (
    <div className="ys-rise relative size-24" style={{ animationDelay: "200ms" }} aria-hidden>
      {night ? (
        <>
          <div className="absolute inset-0 rounded-full bg-[#FFC83D]" />
          <div className="absolute -right-3 -top-3 size-20 rounded-full bg-[#1E1B4B]" />
          {[[-30, 60], [110, 8], [104, 84]].map(([x, y], i) => <span key={i} className="ys-twinkle absolute size-1.5 rounded-full bg-white" style={{ left: x, top: y, animationDelay: `${i * 400}ms` }} />)}
        </>
      ) : (
        <>
          <div className="ys-spin-slow absolute inset-0">{Array.from({ length: 10 }).map((_, i) => <span key={i} className="absolute left-1/2 top-0 h-4 w-1.5 -translate-x-1/2 rounded-full bg-[#FF6B4A]" style={{ transform: `rotate(${i * 36}deg)`, transformOrigin: "50% 48px" }} />)}</div>
          <div className="absolute inset-[16px] rounded-full bg-[#FF6B4A]" />
        </>
      )}
    </div>
  );
}

// stickers slapped onto a sheet
const STICKER_HUES = [C.lime, C.coral, C.blue, C.yellow, C.mint, C.lilac];
function Stickers({ badges }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {badges.slice(0, 8).map((b, i) => {
        const hue = STICKER_HUES[i % STICKER_HUES.length];
        return (
          <div key={b.id} className="ys-slap rounded-[18px] border-[3px] border-white p-3 shadow-[0_10px_24px_-12px_rgba(0,0,0,.45)]" style={{ background: hue, color: DARK_HUES.has(hue) ? "#fff" : INK, "--r": `${[-4, 3, 2, -3, 4, -2, -3, 3][i]}deg`, animationDelay: `${350 + i * 170}ms` }}>
            <div className="text-[15px] font-black leading-tight tracking-tight">{b.title}</div>
            <div className="mt-1 text-[11.5px] font-medium leading-snug opacity-75">{b.line}</div>
          </div>
        );
      })}
    </div>
  );
}

// steady "random" places for the Yes/No stamps
const spotsFor = (n) => Array.from({ length: n }, (_, i) => ({ x: 2 + ((i * 41) % 68), y: 4 + ((i * 29) % 44), r: ((i * 53) % 40) - 20 }));

// ---------- the slides ----------

function buildSlides(s, { business, showAmounts }) {
  const money = (v) => formatMoney(v, s.currency);
  const out = [];
  const add = (key, bg, fg, body, ms = 7000) => out.push({ key, bg, fg, body, ms });

  add("intro", C.lime, INK, () => (
    <div className="flex h-full flex-col justify-between">
      <Kicker>Usetally presents</Kicker>
      <div className="flex flex-col gap-6">
        <Tally groups={4} d={250} size={58} />
        <Huge d={1900}>Oya.<br />Let&rsquo;s tally your {s.year}.</Huge>
        <Rise d={2400} className="text-[17px] font-semibold">Starring {business}.</Rise>
      </div>
      <Rise d={2800} className="flex items-center gap-2 text-[13px] font-semibold opacity-70"><span className="ys-pulse size-2 rounded-full bg-current" />Tap to start. Hold to pause.</Rise>
    </div>
  ), 6200);

  if (s.quiet) {
    add("quiet", C.cream, INK, () => (
      <div className="flex h-full flex-col justify-center gap-6">
        <Kicker>Plot twist</Kicker>
        <Huge>Your story starts now.</Huge>
        <Joke d={600}>{s.year} was the trailer. Send your first quote or invoice and next January this whole screen is about you.</Joke>
        <Rise d={900}><Link href="/app/invoices/new" className="inline-flex h-12 items-center gap-2 rounded-full bg-[#0B0D12] px-6 text-[15px] font-bold text-white">New invoice <ArrowRight className="size-4" /></Link></Rise>
      </div>
    ), 0);
    return out;
  }

  if (s.collected > 0 || s.invoiced > 0) {
    const amount = s.collected > 0 ? s.collected : s.invoiced;
    const t = treats(amount, s.currency);
    add("money", INK, "#fff", () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>{s.collected > 0 ? "Money in" : "Money billed"}</Kicker>
        <Rise d={100} className="text-[22px] font-bold">{s.collected > 0 ? "You collected" : "You invoiced"}</Rise>
        <Huge d={250} className="text-[#C6F432]">{showAmounts ? <CountUp to={amount} format={(v) => formatCompact(v, s.currency)} /> : "A lot."}</Huge>
        {showAmounts && t.length > 0 && (
          <div className="mt-2 flex flex-col gap-2.5">
            {t.map((x, i) => (
              <Rise key={x.label} d={1300 + i * 450} className="rounded-2xl bg-white/[0.08] p-4 ring-1 ring-white/10">
                <div className="text-[13px] font-semibold text-white/60">{i === 0 ? "That's roughly" : "Or, if you prefer"}</div>
                <div className="text-[22px] font-black tracking-tight"><span className="text-[#C6F432]">{x.count.toLocaleString("en-NG")}</span> {x.label}</div>
                <div className="text-[12px] text-white/45">at {x.priceText} each</div>
              </Rise>
            ))}
          </div>
        )}
        {s.payments > 0 && <Rise d={2300} className="text-[14px] text-white/65">From {s.payments.toLocaleString("en-NG")} payment{s.payments === 1 ? "" : "s"}.{showAmounts && s.biggest ? ` Biggest invoice: ${formatCompact(s.biggest.total, s.currency)}.` : ""}</Rise>}
      </div>
    ), 8000);
  }

  add("sent", C.blue, "#fff", () => (
    <div className="relative flex h-full flex-col justify-center gap-5">
      <Planes n={7} />
      <div className="relative flex flex-col gap-4">
        <Kicker>Sent and delivered</Kicker>
        <Huge><CountUp to={s.sent} /></Huge>
        <Rise d={400} className="text-[24px] font-bold leading-tight">quotes and invoices flew out the door.</Rise>
        <Joke d={1100} className="text-white/85">{paceLine(s.sent)}</Joke>
        <div className="flex flex-wrap gap-2">
          <Pill d={1500}>{s.quotesSent} quotes</Pill><Pill d={1650}>{s.invoicesSent} invoices</Pill>{s.receipts > 0 && <Pill d={1800}>{s.receipts} receipts</Pill>}
        </div>
      </div>
    </div>
  ));

  if (s.bestMonth) {
    const byMoney = s.collected > 0;
    const max = Math.max(1, ...s.months.map((m) => (byMoney ? m.collected : m.sent)));
    add("month", C.yellow, INK, () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>Month of the year</Kicker>
        <Huge>{s.bestMonth.name}</Huge>
        <Joke d={500}>carried the whole team.</Joke>
        <div className="mt-2 flex h-48 items-end gap-1.5" role="img" aria-label={`Best month: ${s.bestMonth.name}`}>
          {s.months.map((m, i) => {
            const v = byMoney ? m.collected : m.sent, top = m.i === s.bestMonth.i;
            return (
              <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                {top && <Crown d={600 + 12 * 80} />}
                <div className="ys-grow w-full rounded-t-lg" style={{ height: `${Math.max(4, (v / max) * 82)}%`, background: top ? INK : "rgba(11,13,18,.22)", animationDelay: `${600 + i * 80}ms` }} />
                <span className="font-mono text-[10px] font-bold opacity-70">{m.month[0]}</span>
              </div>
            );
          })}
        </div>
        <Rise d={1900} className="text-[14px] font-semibold opacity-75">{byMoney ? (showAmounts ? `${money(s.bestMonth.collected)} came in.` : "The money was flowing.") : `${s.bestMonth.sent} sent.`} The other months are fine. Don&rsquo;t tell them.</Rise>
      </div>
    ));
  }

  if (s.reached > 0) {
    const cr = crowd(s.reached);
    const ch = Object.entries(s.channels || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
    add("reach", C.coral, INK, () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>Your people</Kicker>
        <Huge><CountUp to={s.reached} /> <span className="text-[0.42em] tracking-tight">customer{s.reached === 1 ? "" : "s"}</span></Huge>
        <Joke d={500}>{cr.line}</Joke>
        <Seats filled={s.reached} seats={cr.seats} />
        {s.opens > 0 && <Rise d={1700} className="rounded-2xl bg-[#0B0D12] p-4 text-white"><div className="text-[22px] font-black"><CountUp to={s.opens} delay={1700} /> opens</div><div className="text-[13.5px] text-white/70">{opensLine(s.opens)}</div></Rise>}
        {ch.length > 0 && <div className="flex flex-wrap gap-2">{ch.map(([c, n], i) => <Pill key={c} d={2100 + i * 120} dark>{CHANNEL_NAMES[c] || c} · {n}</Pill>)}</div>}
      </div>
    ), 8000);
  }

  if (s.topCustomer) {
    add("vip", C.lilac, INK, () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>Ride or die</Kicker>
        <Rise d={100} className="text-[22px] font-bold">Your number one customer</Rise>
        <div><Stamp d={1000} rotate={-8} className="text-[24px]">VIP</Stamp></div>
        <Huge d={300} className="break-words text-[clamp(40px,12vw,64px)]">{s.topCustomer.name}</Huge>
        <Joke d={1400}>
          {s.topCustomer.paid > 0 && showAmounts ? <>Paid you {money(s.topCustomer.paid)}{s.topCustomer.payments > 1 ? ` over ${s.topCustomer.payments} payments` : ""}. </> : null}
          A hamper would not be out of place.
        </Joke>
        <Rise d={1900} className="text-[12.5px] font-semibold opacity-60">Names stay here. They&rsquo;re never on your share card.</Rise>
      </div>
    ));
  }

  if (s.quotesSent >= 2) {
    const yes = Math.min(s.quotesWon, 12), no = Math.min(s.quotesSent - s.quotesWon, 6);
    const spots = spotsFor(yes + no);
    add("won", C.mint, INK, () => (
      <div className="relative flex h-full flex-col overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[55%]">
          {spots.map((p, i) => <div key={i} className="absolute" style={{ left: `${p.x}%`, top: `${p.y * 1.6}%` }}><Stamp d={300 + i * 110} rotate={p.r} color={i < yes ? INK : "rgba(11,13,18,.3)"} className="!border-[3px] !px-2 !py-0.5 text-[15px]">{i < yes ? "Yes" : "No"}</Stamp></div>)}
        </div>
        <div className="relative mt-auto">
          <Kicker d={1800}>Quotes won</Kicker>
          <Huge d={2000}><CountUp to={s.winRate} delay={2000} />%</Huge>
          <Rise d={2300} className="mt-2 text-[20px] font-bold">{s.quotesWon} yes from {s.quotesSent} quotes.</Rise>
          <Joke d={2700} className="mt-1">{winLine(s.winRate)}</Joke>
        </div>
      </div>
    ), 8500);
  }

  if (s.medianDays != null) {
    add("speed", INK, "#fff", () => (
      <div className="flex h-full flex-col justify-center gap-4">
        <Kicker>Getting paid</Kicker>
        <Stopwatch />
        <Rise d={400} className="text-[20px] font-bold text-white/80">Customers paid you in about</Rise>
        <Huge d={500} className="text-[#C6F432]"><CountUp to={s.medianDays} delay={500} format={(v) => (s.medianDays < 10 ? v.toFixed(1).replace(/\.0$/, "") : Math.round(v))} /> day{s.medianDays === 1 ? "" : "s"}</Huge>
        <Joke d={1200}>{speedLine(s.medianDays)}</Joke>
        {s.fastestMinutes != null && <Rise d={1700} className="rounded-2xl bg-white/[0.08] p-4 text-[15px] ring-1 ring-white/10">Fastest ever: paid <b className="text-[#C6F432]">{humanWait(s.fastestMinutes)}</b> after you sent it. Frame that customer.</Rise>}
        {s.topDay && <Rise d={2100} className="text-[14px] text-white/70">{s.topDay} were payday. Midweek money hits different.</Rise>}
      </div>
    ));
  }

  if (s.hours?.total >= 5 && s.hours.top != null) {
    const h = s.hours.top, night = h >= 19 || h < 6;
    add("hour", night ? "#1E1B4B" : C.cream, night ? "#fff" : INK, () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>Office hours</Kicker>
        <SunMoon night={night} />
        <Rise d={400} className="text-[20px] font-bold opacity-80">Your favourite time to send was</Rise>
        <Huge d={550}>{clockHour(h)}</Huge>
        <Joke d={1100}>{hourLine(h)}</Joke>
        <div className="mt-2 flex h-16 items-end gap-[3px]" aria-hidden>
          {s.hours.byHour.map((v, i) => <div key={i} className="ys-grow flex-1 rounded-t-sm" style={{ height: `${Math.max(4, (v / Math.max(1, ...s.hours.byHour)) * 100)}%`, background: i === h ? (night ? "#FFC83D" : "#FF6B4A") : night ? "rgba(255,255,255,.2)" : "rgba(11,13,18,.18)", animationDelay: `${1300 + i * 30}ms` }} />)}
        </div>
        <Rise d={2000} className="flex justify-between font-mono text-[10px] font-bold opacity-60"><span>midnight</span><span>noon</span><span>11pm</span></Rise>
      </div>
    ));
  }

  if (s.topItems.length) {
    add("hits", "#15121F", "#fff", () => (
      <div className="flex h-full flex-col justify-center gap-4">
        <Kicker>Your greatest hits</Kicker>
        <Vinyl />
        <Rise d={400} className="text-center text-[13px] font-semibold text-white/60">On repeat all year</Rise>
        <ol className="flex flex-col gap-2">
          {s.topItems.map((t, i) => (
            <Rise as="li" key={t.name} d={700 + i * 250} className="flex items-center gap-3 rounded-2xl bg-white/[0.07] px-4 py-3 ring-1 ring-white/10">
              <span className="w-5 text-[20px] font-black text-[#FFC83D]">{i + 1}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[15.5px] font-bold">{t.name}</span><span className="block text-[12px] text-white/50">{t.times} play{t.times === 1 ? "" : "s"}{showAmounts ? ` · ${formatCompact(t.value, s.currency)}` : ""}</span></span>
              {i === 0 && <span className="ys-eq flex h-4 items-end gap-[2px]" aria-hidden>{[0, 1, 2].map((k) => <span key={k} className="w-[3px] rounded-sm bg-[#FFC83D]" style={{ animationDelay: `${k * 150}ms` }} />)}</span>}
            </Rise>
          ))}
        </ol>
      </div>
    ));
  }

  if (s.kept != null && showAmounts) {
    add("kept", C.lime, INK, () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>After costs</Kicker>
        <Rise d={100} className="text-[22px] font-bold">On paid jobs with costs, you kept</Rise>
        <Huge d={250}><CountUp to={s.kept} format={(v) => formatCompact(v, s.currency)} /></Huge>
        <Joke d={1000}>Treat yourself. A little. Then send the next invoice.</Joke>
        <Rise d={1400} className="text-[12.5px] font-semibold opacity-60">Only people who can see costs see this.</Rise>
      </div>
    ));
  }

  const got = s.badges.filter((b) => b.earned);
  if (got.length) {
    add("stickers", C.cream, INK, () => (
      <div className="flex h-full flex-col justify-center gap-5">
        <Kicker>Sticker collection</Kicker>
        <Rise d={100} className="text-[30px] font-black leading-[1.05] tracking-tight">You unlocked {got.length} achievement{got.length === 1 ? "" : "s"}.</Rise>
        <Stickers badges={got} />
        {s.badges.length > got.length && <Rise d={400 + Math.min(8, got.length) * 170 + 300} className="text-[13.5px] font-semibold opacity-65">{s.badges.length - got.length} more stickers hiding in {s.year + 1}.</Rise>}
      </div>
    ), 9000);
  }

  const p = s.personality;
  add("persona", INK, "#fff", () => (
    <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
      <Kicker>Your {s.year} business personality</Kicker>
      <div className="ys-flipcard w-[82%] max-w-[300px]" style={{ animationDelay: "400ms" }}>
        <div className="rounded-[26px] p-[3px]" style={{ background: `linear-gradient(135deg, ${p.hue}, #fff 50%, ${p.hue})` }}>
          <div className="flex aspect-[3/4] flex-col justify-between rounded-[23px] p-5 text-left" style={{ background: p.hue, color: DARK_HUES.has(p.hue) ? "#fff" : INK }}>
            <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.2em] opacity-75"><span>Usetally</span><span>{s.year}</span></div>
            <Tally groups={2} color="currentColor" d={1200} size={40} />
            <div>
              <div className="text-[34px] font-black leading-[0.95] tracking-tight">{p.name}</div>
              <div className="mt-2 text-[14px] font-semibold leading-snug opacity-85">{p.line}</div>
            </div>
          </div>
        </div>
      </div>
      <Rise d={1600} className="text-[14px] text-white/60">Rare card. Pulled from {s.sent.toLocaleString("en-NG")} documents.</Rise>
    </div>
  ), 7000);
  return out;
}

// ---------- the player ----------

export function YearStory({ review: s, business }) {
  const [showAmounts, setShowAmounts] = useState(true);
  const slides = useMemo(() => [...buildSlides(s, { business, showAmounts }), ...(s.quiet ? [] : [{ key: "share", bg: C.cream, fg: INK, ms: 0, share: true }])], [s, business, showAmounts]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);
  const holdRef = useRef(null);
  const cur = slides[Math.min(i, slides.length - 1)];
  const go = useCallback((n) => { setI((x) => Math.max(0, Math.min(slides.length - 1, typeof n === "function" ? n(x) : n))); setTick((t) => t + 1); }, [slides.length]);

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
    const html = document.documentElement, prev = html.style.overflow; html.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); html.style.overflow = prev; };
  }, [go]);

  const down = () => { holdRef.current = setTimeout(() => setPaused(true), 220); };
  const up = (e) => {
    clearTimeout(holdRef.current);
    if (paused) { setPaused(false); return; }
    if (e.target.closest("a,button,[data-no-tap]")) return;
    const r = e.currentTarget.getBoundingClientRect();
    go((x) => (e.clientX - r.left < r.width * 0.3 ? x - 1 : x + 1));
  };
  const light = cur.fg === INK;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#07080B]" role="dialog" aria-label={`Your ${s.year} on Usetally`}>
      <style>{CSS}</style>
      <div aria-hidden className="absolute inset-0 hidden sm:block" style={{ background: `radial-gradient(45% 55% at 50% 50%, ${cur.bg}40, transparent 70%)`, transition: "background 600ms" }} />
      <section className="relative h-[100dvh] w-full overflow-hidden sm:h-[min(92dvh,860px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[32px] sm:shadow-[0_40px_120px_-20px_rgba(0,0,0,.8)]"
        style={{ background: cur.bg, color: cur.fg, transition: "background 500ms ease, color 300ms" }}
        onPointerDown={down} onPointerUp={up} onPointerLeave={() => clearTimeout(holdRef.current)}>
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#000_0.6px,transparent_0.8px)] [background-size:5px_5px]" />
        <div className="absolute inset-x-0 top-0 z-20 flex gap-1 px-3 pt-[max(12px,env(safe-area-inset-top))]">
          {slides.map((sl, n) => (
            <div key={sl.key} className="h-[3px] flex-1 overflow-hidden rounded-full" style={{ background: light ? "rgba(11,13,18,.18)" : "rgba(255,255,255,.25)" }}>
              <div key={n === i ? `on-${tick}` : "off"} className={n < i ? "h-full w-full" : n === i && sl.ms ? "ys-bar h-full" : n === i ? "h-full w-full" : "h-full w-0"}
                style={{ background: light ? INK : "#fff", ...(n === i && sl.ms ? { animationDuration: `${sl.ms}ms`, animationPlayState: paused ? "paused" : "running" } : {}) }} />
            </div>
          ))}
        </div>
        <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 pt-[max(26px,calc(env(safe-area-inset-top)+14px))]">
          <span className="truncate text-[13px] font-bold opacity-80">{business}</span>
          <Link href="/app" data-no-tap aria-label="Close" className="-mr-2 flex size-10 items-center justify-center rounded-full opacity-80 hover:opacity-100"><X className="size-5" /></Link>
        </div>

        <div key={`${cur.key}-${tick}`} className="relative z-10 h-full px-6 pb-[max(28px,env(safe-area-inset-bottom))] pt-24">
          {cur.share ? <ShareSlide s={s} business={business} showAmounts={showAmounts} setShowAmounts={setShowAmounts} onReplay={() => go(0)} /> : cur.body()}
        </div>
        {paused && <div className="absolute inset-x-0 bottom-6 z-20 text-center font-mono text-[11px] font-bold uppercase tracking-[0.2em] opacity-60">Paused</div>}
      </section>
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
  const getFile = async () => { const res = await fetch(url); if (!res.ok) throw new Error("card"); return new File([await res.blob()], fileName, { type: "image/png" }); };
  const save = (file) => { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = fileName; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const share = async () => {
    setBusy("share"); setNote("");
    try {
      const file = await getFile();
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `My ${s.year}, tallied. usetally.cc` });
      else { save(file); setNote("Saved. Post it from your gallery."); }
    } catch (e) { if (e?.name !== "AbortError") setNote("Couldn't make the image. Try again."); }
    setBusy("");
  };
  const download = async () => { setBusy("save"); setNote(""); try { save(await getFile()); } catch { setNote("Couldn't make the image. Try again."); } setBusy(""); };
  const p = s.personality;
  const got = s.badges.filter((b) => b.earned && (showAmounts || b.id !== "money"));
  const stats = [
    showAmounts && s.collected > 0 ? ["Collected", formatCompact(s.collected, s.currency)] : null,
    ["Sent", s.sent.toLocaleString("en-NG")],
    ["Customers", s.reached.toLocaleString("en-NG")],
    s.quotesSent >= 2 ? ["Quotes won", `${s.winRate}%`] : null,
    s.bestMonth ? ["Best month", s.bestMonth.name] : null,
  ].filter(Boolean).slice(0, 4);
  return (
    <div className="flex h-full flex-col justify-center gap-4" data-no-tap>
      <Kicker>That&rsquo;s a wrap</Kicker>
      <Rise d={100}><div className="ys-tilt overflow-hidden rounded-[26px] bg-[#0B0D12] text-white shadow-[0_24px_60px_-20px_rgba(0,0,0,.5)]">
        <div className="p-5" style={{ background: p.hue, color: DARK_HUES.has(p.hue) ? "#fff" : INK }}>
          <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.2em] opacity-75"><span>My {s.year}, tallied</span><span>usetally.cc</span></div>
          <div className="mt-3 text-[30px] font-black leading-none tracking-tight">{p.name}</div>
          <div className="mt-1.5 truncate text-[13px] font-semibold opacity-80">{business}</div>
        </div>
        <div className="grid grid-cols-2 gap-px bg-white/10">
          {stats.map(([k, v]) => <div key={k} className="bg-[#0B0D12] p-4"><div className="text-[24px] font-black tracking-tight">{v}</div><div className="text-[11.5px] font-semibold text-white/55">{k}</div></div>)}
        </div>
        {got.length > 0 && <div className="border-t border-white/10 px-4 py-3 text-[12px] font-semibold text-white/70">{got.length} sticker{got.length === 1 ? "" : "s"} unlocked · {got.slice(0, 2).map((b) => b.title).join(", ")}</div>}
      </div></Rise>
      <Rise d={400} className="flex flex-col gap-2.5">
        <button type="button" onClick={share} disabled={!!busy} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#0B0D12] text-[15px] font-bold text-white disabled:opacity-60"><Share2 className="size-4" />{busy === "share" ? "Making your card…" : "Share my year"}</button>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={download} disabled={!!busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-black/[0.07] text-[14px] font-semibold disabled:opacity-60"><Download className="size-4" />{busy === "save" ? "Saving…" : "Save image"}</button>
          <button type="button" onClick={() => setShowAmounts((v) => !v)} aria-pressed={!showAmounts} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-black/[0.07] text-[14px] font-semibold">{showAmounts ? <EyeOff className="size-4" /> : <Eye className="size-4" />}{showAmounts ? "Hide amounts" : "Show amounts"}</button>
        </div>
        {note && <p className="text-center text-[13px] font-semibold opacity-75" role="status">{note}</p>}
        <div className="flex items-center justify-between pt-1 text-[13px] font-semibold">
          <button type="button" onClick={onReplay} className="opacity-60 hover:opacity-100">Watch again</button>
          <Link href="/app/invoices/new" className="inline-flex items-center gap-1.5">Start {s.year + 1} strong <ArrowRight className="size-4" /></Link>
        </div>
      </Rise>
    </div>
  );
}

const CSS = `
.ys-rise{opacity:0;animation:ys-rise .75s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes ys-rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
.ys-draw{stroke-dasharray:1;stroke-dashoffset:1;animation:ys-draw .28s cubic-bezier(.4,0,.2,1) forwards}
@keyframes ys-draw{to{stroke-dashoffset:0}}
.ys-pop{opacity:0;animation:ys-pop .5s cubic-bezier(.3,1.6,.5,1) forwards}
@keyframes ys-pop{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:none}}
.ys-grow{transform:scaleY(0);transform-origin:bottom;animation:ys-grow .8s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes ys-grow{to{transform:scaleY(1)}}
.ys-drop{opacity:0;animation:ys-drop .7s cubic-bezier(.3,1.5,.5,1) forwards}
@keyframes ys-drop{from{opacity:0;transform:translateY(-140px) rotate(-30deg)}to{opacity:1;transform:rotate(-8deg)}}
.ys-slam{opacity:0;transform:rotate(var(--r));animation:ys-slam .45s cubic-bezier(.2,1.4,.4,1) forwards}
@keyframes ys-slam{from{opacity:0;transform:scale(2.6) rotate(var(--r))}70%{opacity:1}to{opacity:1;transform:scale(1) rotate(var(--r))}}
.ys-slap{opacity:0;animation:ys-slap .5s cubic-bezier(.2,1.5,.4,1) forwards}
@keyframes ys-slap{from{opacity:0;transform:scale(1.5) rotate(calc(var(--r) * -4))}to{opacity:1;transform:rotate(var(--r))}}
.ys-fly{opacity:0;animation:ys-fly linear forwards}
@keyframes ys-fly{0%{opacity:0;transform:translate(0,30px) rotate(8deg)}10%{opacity:1}100%{opacity:1;transform:translate(115vw,-80px) rotate(-6deg)}}
.ys-spin{animation:ys-spin 2.4s linear infinite}
.ys-spin-slow{animation:ys-spin 14s linear infinite}
@keyframes ys-spin{to{transform:rotate(360deg)}}
.ys-hand{transform-origin:60px 74px;animation:ys-hand 2.2s cubic-bezier(.5,0,.2,1) .3s forwards}
@keyframes ys-hand{to{transform:rotate(700deg)}}
.ys-eq span{height:30%;animation:ys-eq .7s ease-in-out infinite alternate}
@keyframes ys-eq{to{height:100%}}
.ys-twinkle{animation:ys-twinkle 1.6s ease-in-out infinite}
@keyframes ys-twinkle{50%{opacity:.2}}
.ys-flipcard{opacity:0;animation:ys-flipcard 1.1s cubic-bezier(.2,.9,.25,1.15) forwards}
@keyframes ys-flipcard{from{opacity:0;transform:perspective(900px) rotateY(100deg) scale(.8)}to{opacity:1;transform:perspective(900px) rotateY(0) rotate(-2deg)}}
.ys-tilt{transform:rotate(-1.5deg)}
.ys-bar{width:0;animation:ys-bar linear forwards}
@keyframes ys-bar{to{width:100%}}
.ys-pulse{animation:ys-pulse 1.4s ease-in-out infinite}
@keyframes ys-pulse{50%{opacity:.25;transform:scale(.7)}}
@media (prefers-reduced-motion: reduce){.ys-rise,.ys-pop,.ys-drop,.ys-slam,.ys-slap,.ys-flipcard{animation-duration:1ms!important;animation-delay:0ms!important}.ys-draw{animation:none;stroke-dashoffset:0}.ys-grow{animation-duration:1ms}.ys-fly,.ys-spin,.ys-spin-slow,.ys-hand,.ys-eq span,.ys-twinkle,.ys-pulse{animation:none}.ys-fly{display:none}}
`;
