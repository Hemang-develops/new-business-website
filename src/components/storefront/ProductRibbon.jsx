import { Sparkles } from "lucide-react";

export default function ProductRibbon({ label }) {
  if (!label) return null;

  return (
    <div className="pointer-events-none absolute -right-11 top-5 z-20 w-40 rotate-45 bg-gradient-to-r from-emerald-500 to-teal-600 py-1 text-center shadow-lg">
      <span className="flex items-center justify-center gap-1 text-[10px] font-black uppercase tracking-[0.16em] text-white drop-shadow-sm">
        <Sparkles aria-hidden="true" className="h-2.5 w-2.5" /> {label}
      </span>
    </div>
  );
}
