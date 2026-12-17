"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

// the setup SQL with a big Copy button (easy to paste from a phone)
export function CopySql({ sql, name }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(sql); setDone(true); setTimeout(() => setDone(false), 2500); } catch {}
  };
  return (
    <div className="overflow-hidden rounded-xl bg-surface ring-1 ring-line">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <span className="truncate font-mono text-[12.5px] text-ink-2">{name}</span>
        <button type="button" onClick={copy} className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-[14px] font-semibold text-white hover:opacity-90">
          {done ? <Check className="size-4" /> : <Copy className="size-4" />}{done ? "Copied" : "Copy SQL"}
        </button>
      </div>
      <pre className="max-h-72 overflow-auto p-4 text-[11.5px] leading-relaxed text-ink-2">{sql}</pre>
    </div>
  );
}
