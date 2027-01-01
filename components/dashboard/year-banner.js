import Link from "next/link";
import { ArrowRight } from "lucide-react";

// January and February: "Your year on Usetally is ready"
export function YearBanner({ year }) {
  return (
    <Link href={`/app/year/${year}`} className="group relative flex items-center gap-4 overflow-hidden rounded-2xl bg-[#0B0D12] p-4 text-white ring-1 ring-black/5 sm:p-5">
      <span aria-hidden className="absolute -left-10 -top-16 size-48 rounded-full bg-[#2E6BFF] opacity-50 blur-3xl" />
      <span aria-hidden className="absolute -bottom-20 right-10 size-44 rounded-full bg-[#C6F432] opacity-30 blur-3xl" />
      <span aria-hidden className="relative flex shrink-0 items-end gap-[3px] rounded-xl bg-white/10 px-2.5 pb-2 pt-3 ring-1 ring-white/15">
        {[40, 70, 52, 88, 64].map((h, i) => <span key={i} className="w-1.5 rounded-sm" style={{ height: h * 0.32, background: i === 3 ? "#C6F432" : "rgba(255,255,255,.55)" }} />)}
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">Your {year} on Usetally is ready</span>
        <span className="block text-[13px] text-white/70">What you collected, who you reached and the achievements you unlocked.</span>
      </span>
      <span className="relative hidden shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-[#0B0D12] sm:inline-flex">Watch your year <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
      <ArrowRight className="relative size-5 shrink-0 sm:hidden" />
    </Link>
  );
}
