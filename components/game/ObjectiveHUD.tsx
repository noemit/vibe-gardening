"use client";

import { useGardenTool, type GardenTool } from "./GameToolContext";

type Props = {
  title: string;
  summary: string;
  gardenHealth: number;
  water: number;
  seeds: number;
};

function ToolToggle({
  tool,
  onChange,
}: {
  tool: GardenTool;
  onChange: (t: GardenTool) => void;
}) {
  const btn = (t: GardenTool, label: string) => (
    <button
      key={t}
      type="button"
      onClick={() => onChange(t)}
      className={
        tool === t
          ? "rounded border border-[#4a9eff]/55 bg-[#1e2a33] px-2 py-1 text-[11px] text-[#d0e8ff]"
          : "rounded border border-transparent px-2 py-1 text-[11px] text-[#9d9d9d] hover:bg-[#2a2a2a]"
      }
    >
      {label}
    </button>
  );
  return (
    <div className="flex items-center gap-1 border-b border-[#2d2d2d] px-3 py-2">
      <span className="text-[10px] uppercase tracking-wider text-[#858585]">Tool</span>
      <div className="ml-auto flex gap-0.5">
        {btn("spade", "Spade")}
        {btn("look", "Look")}
      </div>
    </div>
  );
}

export function ObjectiveHUD({ title, summary, gardenHealth, water, seeds }: Props) {
  const { tool, setTool } = useGardenTool();

  return (
    <div className="pointer-events-none absolute left-0 top-0 z-20 w-[min(92vw,380px)] p-3 md:p-4">
      <div
        className="pointer-events-auto rounded-md border border-[#2d2d2d] bg-[#1a1a1a]/95 font-mono text-[13px] shadow-lg shadow-black/40 backdrop-blur-sm"
        style={{ boxShadow: "0 0 0 1px rgba(255,255,255,0.04) inset" }}
      >
        <div className="flex items-center gap-2 border-b border-[#2d2d2d] px-3 py-2">
          <span className="text-[10px] font-medium uppercase tracking-wider text-[#858585]">
            Objective
          </span>
          <span className="ml-auto text-[10px] text-[#6a6a6a]">vibe-garden</span>
        </div>
        <ToolToggle tool={tool} onChange={setTool} />
        <div className="px-3 py-3">
          <h2 className="text-[15px] font-medium leading-snug text-[#cccccc]">{title}</h2>
          <p className="mt-1.5 text-[12px] leading-relaxed text-[#9d9d9d]">{summary}</p>
          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-[#2d2d2d] pt-3 text-[11px]">
            <div>
              <dt className="text-[#858585]">Garden</dt>
              <dd className="tabular-nums text-[#c8c8c8]">{gardenHealth}%</dd>
            </div>
            <div>
              <dt className="text-[#858585]">Water</dt>
              <dd className="tabular-nums text-[#c8c8c8]">{water}</dd>
            </div>
            <div>
              <dt className="text-[#858585]">Seeds</dt>
              <dd className="tabular-nums text-[#c8c8c8]">{seeds}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
