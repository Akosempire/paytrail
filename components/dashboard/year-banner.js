import Link from "next/link";
import { ArrowRight } from "lucide-react";

// January and February: "Your year, tallied"
export function YearBanner({ year }) {
  return (
    <Link href={`/app/year/${year}`} className="group relative flex items-center gap-4 overflow-hidden rounded-2xl bg-[#C6F432] p-4 text-[#0B0D12] ring-1 ring-black/5 sm:p-5">
      <svg aria-hidden width="46" height="40" viewBox="0 0 64 56" fill="none" stroke="#0B0D12" strokeWidth="6" strokeLinecap="round" className="shrink-0">
        {[10, 22, 34, 46].map((x) => <path key={x} d={`M${x} 6 L${x + 1} 50`} />)}<path d="M2 40 L60 14" />
      </svg>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-black tracking-tight">Oya. Your {year} has been tallied.</span>
        <span className="block text-[13px] font-medium opacity-75">Money, customers, your best month, stickers and your business personality.</span>
      </span>
      <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-[#0B0D12] px-4 py-2 text-[13px] font-bold text-white sm:inline-flex">Watch your year <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
      <ArrowRight className="size-5 shrink-0 sm:hidden" />
    </Link>
  );
}
