import React from "react";

interface AdSlotProps {
  slotName: string;
  format?: "leaderboard" | "rectangle";
}

/**
 * Clean, non-intrusive Google AdSense-ready placement container.
 * Strictly placed outside active editing workspaces.
 */
export const AdSlot: React.FC<AdSlotProps> = ({ slotName, format = "leaderboard" }) => {
  return (
    <aside
      aria-label={`Sponsored placement: ${slotName}`}
      data-ad-slot={slotName}
      className="my-8 mx-auto max-w-4xl border border-dashed border-slate-200 bg-slate-50/70 rounded-xl px-4 py-3 text-center"
    >
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <span className="font-medium text-slate-400">Advertisement</span>
        <span className="font-mono text-[11px] text-slate-400">
          AdSense Ready · {format === "leaderboard" ? "728×90 Responsive" : "300×250"} · {slotName}
        </span>
      </div>
    </aside>
  );
};
