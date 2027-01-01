import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { requireBusiness } from "@/lib/context";
import { loadYearReview } from "@/lib/year-review";
import { formatCompact } from "@/lib/year-review-core";

export const dynamic = "force-dynamic";

// the share card: a 1080×1920 story image. No customer names, ever.
// ?amounts=0 leaves money out.
export async function GET(request, { params }) {
  const year = Number((await params).year);
  if (!Number.isInteger(year) || year < 2025 || year > new Date().getUTCFullYear()) return new Response("Not found", { status: 404 });
  const showAmounts = new URL(request.url).searchParams.get("amounts") !== "0";
  const { business, supabase } = await requireBusiness();
  const s = await loadYearReview({ supabase, business, year, canSeeCosts: false });
  const logo = `data:image/png;base64,${(await readFile(join(process.cwd(), "public/icons/icon-512.png"))).toString("base64")}`;
  // Lato has ₦, GH₵ and the other currency signs (the default font doesn't).
  // LatoCard is a small copy without the extra font features the image maker can't read.
  const font = (f) => readFile(join(process.cwd(), "assets/fonts", f));
  const [lato, latoBold] = await Promise.all([font("LatoCard-Regular.ttf"), font("LatoCard-Bold.ttf")]);
  const stats = [
    showAmounts && s.collected > 0 ? ["Collected", formatCompact(s.collected, s.currency), "#C6F432"] : null,
    ["Quotes and invoices sent", s.sent.toLocaleString("en-NG"), "#6F9BFF"],
    ["Customers reached", s.reached.toLocaleString("en-NG"), "#B197FC"],
    s.quotesSent >= 2 ? ["Quotes won", `${s.winRate}%`, "#19C3A6"] : null,
    s.opens > 0 ? ["Times customers opened them", s.opens.toLocaleString("en-NG"), "#FFC83D"] : null,
  ].filter(Boolean).slice(0, 4);
  // the money badge gives the amount away, so it goes when amounts are hidden
  const unlocked = s.badges.filter((b) => b.earned && (showAmounts || b.id !== "money"));
  const got = unlocked.slice(0, 5);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(160deg, #18213D 0%, #0B0D12 55%, #1C1030 100%)", color: "#fff", padding: "110px 88px 96px", fontFamily: "Lato", position: "relative" }}>
        <div style={{ position: "absolute", top: -160, right: -180, width: 720, height: 720, borderRadius: 720, background: "radial-gradient(circle, rgba(46,107,255,.55), rgba(46,107,255,0) 65%)", display: "flex" }} />
        <div style={{ position: "absolute", bottom: -200, left: -200, width: 760, height: 760, borderRadius: 760, background: "radial-gradient(circle, rgba(198,244,50,.28), rgba(198,244,50,0) 65%)", display: "flex" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <img src={logo} width={76} height={76} style={{ borderRadius: 20 }} alt="" />
          <span style={{ fontSize: 34, letterSpacing: 6, color: "rgba(255,255,255,.7)" }}>MY YEAR ON USETALLY</span>
        </div>
        <span style={{ fontSize: 300, fontWeight: 700, letterSpacing: -16, lineHeight: 1, marginTop: 70 }}>{String(year)}</span>
        <span style={{ fontSize: 60, fontWeight: 700, marginTop: 18, maxWidth: 900, lineHeight: 1.1 }}>{business.name}</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 28, marginTop: 90 }}>
          {stats.map(([k, v, hue]) => (
            <div key={k} style={{ display: "flex", flexDirection: "column", width: 438, padding: "36px 38px", borderRadius: 40, background: "rgba(255,255,255,.07)", border: "2px solid rgba(255,255,255,.12)" }}>
              <span style={{ fontSize: 84, fontWeight: 700, color: hue, letterSpacing: -3, lineHeight: 1 }}>{v}</span>
              <span style={{ fontSize: 30, color: "rgba(255,255,255,.7)", marginTop: 14 }}>{k}</span>
            </div>
          ))}
        </div>
        {s.bestMonth && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: 904, marginTop: 28, padding: "34px 38px", borderRadius: 40, background: "rgba(255,200,61,.12)", border: "2px solid rgba(255,200,61,.35)" }}>
            <span style={{ fontSize: 32, color: "rgba(255,255,255,.75)" }}>Best month</span>
            <span style={{ fontSize: 64, fontWeight: 700, color: "#FFC83D", letterSpacing: -2 }}>{s.bestMonth.name}</span>
          </div>
        )}
        {got.length > 0 && <span style={{ fontSize: 34, fontWeight: 700, marginTop: 64 }}>{`Unlocked ${unlocked.length} achievement${unlocked.length === 1 ? "" : "s"}`}</span>}
        {got.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 24 }}>
            {got.map((b) => <span key={b.id} style={{ fontSize: 28, padding: "14px 26px", borderRadius: 40, background: "rgba(255,255,255,.1)", border: "2px solid rgba(255,255,255,.16)" }}>{b.title}</span>)}
          </div>
        )}
        <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", alignItems: "flex-end", fontSize: 32, color: "rgba(255,255,255,.65)" }}>
          <span>Quotes, invoices and payments in one place</span>
          <span style={{ color: "#fff", fontWeight: 700 }}>usetally.cc</span>
        </div>
      </div>
    ),
    { width: 1080, height: 1920, fonts: [{ name: "Lato", data: lato, weight: 400, style: "normal" }, { name: "Lato", data: latoBold, weight: 700, style: "normal" }], headers: { "cache-control": "private, no-store" } },
  );
}
