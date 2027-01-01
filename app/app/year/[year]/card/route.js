import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { requireBusiness } from "@/lib/context";
import { loadYearReview } from "@/lib/year-review";
import { formatCompact } from "@/lib/year-review-core";

export const dynamic = "force-dynamic";

const INK = "#0B0D12";
const DARK_HUES = new Set(["#2E6BFF", "#5B5BD6", "#8B5CF6"]);

// tally marks drawn with plain boxes (the image maker has no SVG strokes)
function Tally({ groups, color }) {
  return (
    <div style={{ display: "flex", gap: 34 }}>
      {Array.from({ length: groups }).map((_, g) => (
        <div key={g} style={{ display: "flex", position: "relative", width: 120, height: 110, gap: 18, paddingLeft: 12 }}>
          {[0, 1, 2, 3].map((k) => <div key={k} style={{ width: 11, height: 110, borderRadius: 8, background: color }} />)}
          <div style={{ position: "absolute", left: -6, top: 48, width: 140, height: 11, borderRadius: 8, background: color, transform: "rotate(-24deg)" }} />
        </div>
      ))}
    </div>
  );
}

// the share card: a 1080×1920 story image. No customer names, ever.
// ?amounts=0 leaves money out.
export async function GET(request, { params }) {
  const year = Number((await params).year);
  if (!Number.isInteger(year) || year < 2025 || year > new Date().getUTCFullYear()) return new Response("Not found", { status: 404 });
  const showAmounts = new URL(request.url).searchParams.get("amounts") !== "0";
  const { business, supabase } = await requireBusiness();
  const s = await loadYearReview({ supabase, business, year, canSeeCosts: false });
  // Lato has ₦, GH₵ and the other currency signs (the default font doesn't).
  // LatoCard is a small copy without the extra font features the image maker can't read.
  const font = (f) => readFile(join(process.cwd(), "assets/fonts", f));
  const [lato, latoBold] = await Promise.all([font("LatoCard-Regular.ttf"), font("LatoCard-Bold.ttf")]);
  const p = s.personality;
  const onHue = DARK_HUES.has(p.hue) ? "#fff" : INK;
  const stats = [
    showAmounts && s.collected > 0 ? ["Collected", formatCompact(s.collected, s.currency)] : null,
    ["Quotes and invoices", s.sent.toLocaleString("en-NG")],
    ["Customers", s.reached.toLocaleString("en-NG")],
    s.quotesSent >= 2 ? ["Quotes won", `${s.winRate}%`] : null,
    s.opens > 0 ? ["Times opened", s.opens.toLocaleString("en-NG")] : null,
  ].filter(Boolean).slice(0, 4);
  // the money badge gives the amount away, so it goes when amounts are hidden
  const unlocked = s.badges.filter((b) => b.earned && (showAmounts || b.id !== "money"));
  const stickerHues = ["#C6F432", "#FF6B4A", "#FFC83D", "#2ED3B7", "#B9A3FF"];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#F4EFE6", color: INK, fontFamily: "Lato", padding: 64 }}>
        <div style={{ display: "flex", flexDirection: "column", borderRadius: 56, background: p.hue, color: onHue, padding: "60px 64px 64px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, letterSpacing: 6, opacity: 0.75 }}>
            <span>{`MY ${year}, TALLIED`}</span><span>USETALLY.CC</span>
          </div>
          <div style={{ display: "flex", marginTop: 80 }}><Tally groups={4} color={onHue} /></div>
          <span style={{ fontSize: 130, fontWeight: 700, letterSpacing: -6, lineHeight: 0.95, marginTop: 70 }}>{p.name}</span>
          <span style={{ fontSize: 42, marginTop: 26, lineHeight: 1.25, opacity: 0.88, maxWidth: 860 }}>{p.line}</span>
          <span style={{ fontSize: 36, fontWeight: 700, marginTop: 44 }}>{business.name}</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 24, marginTop: 28 }}>
          {stats.map(([k, v]) => (
            <div key={k} style={{ display: "flex", flexDirection: "column", width: 464, padding: "34px 40px", borderRadius: 44, background: INK, color: "#fff" }}>
              <span style={{ fontSize: 84, fontWeight: 700, letterSpacing: -3, lineHeight: 1, color: k === "Collected" ? "#C6F432" : "#fff" }}>{v}</span>
              <span style={{ fontSize: 30, opacity: 0.65, marginTop: 12 }}>{k}</span>
            </div>
          ))}
        </div>
        {s.bestMonth && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 24, padding: "34px 44px", borderRadius: 44, background: "#FFC83D" }}>
            <span style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 30, opacity: 0.7 }}>Month of the year</span>
              <span style={{ fontSize: 76, fontWeight: 700, letterSpacing: -3, lineHeight: 1.05 }}>{s.bestMonth.name}</span>
            </span>
            <span style={{ fontSize: 34, fontWeight: 700, maxWidth: 380, textAlign: "right", lineHeight: 1.2 }}>carried the whole team.</span>
          </div>
        )}
        {unlocked.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 44 }}>
            {unlocked.slice(0, 5).map((b, i) => (
              <span key={b.id} style={{ fontSize: 34, fontWeight: 700, padding: "18px 30px", borderRadius: 26, background: stickerHues[i % stickerHues.length], border: "5px solid #fff", transform: `rotate(${[-3, 2, -2, 3, -1][i]}deg)` }}>{b.title}</span>
            ))}
          </div>
        )}
        <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", alignItems: "flex-end", fontSize: 32 }}>
          <span style={{ opacity: 0.6 }}>{`${unlocked.length} achievement${unlocked.length === 1 ? "" : "s"} unlocked`}</span>
          <span style={{ fontWeight: 700 }}>usetally.cc</span>
        </div>
      </div>
    ),
    { width: 1080, height: 1920, fonts: [{ name: "Lato", data: lato, weight: 400, style: "normal" }, { name: "Lato", data: latoBold, weight: 700, style: "normal" }], headers: { "cache-control": "private, no-store" } },
  );
}
