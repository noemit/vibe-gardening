"use client";

import type { ChatOption, DialogueNode, ObjectiveDef } from "@/lib/game-objectives";

export type ChatLine = { role: "player" | "spade"; text: string };

type Props = {
  objective: ObjectiveDef;
  node: DialogueNode | undefined;
  lines: ChatLine[];
  onChooseOption: (option: ChatOption) => void;
  objectiveComplete: boolean;
};

export function SpadePanel({ objective, node, lines, onChooseOption, objectiveComplete }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col border-l border-[#2d2d2d] bg-[#181818] font-mono text-[13px] text-[#cccccc]">
      <div className="flex shrink-0 items-center gap-2 border-b border-[#2d2d2d] px-3 py-2">
        <span className="text-[10px] font-medium uppercase tracking-wider text-[#858585]">Agent</span>
        <span className="text-[13px] font-medium text-[#e0e0e0]">Spade</span>
        <span className="ml-auto rounded px-1.5 py-0.5 text-[10px] text-[#6a6a6a] ring-1 ring-[#3c3c3c]">
          {objective.id}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-3">
          {lines.map((line, i) => (
            <div
              key={`${line.role}-${i}`}
              className={
                line.role === "spade"
                  ? "rounded-md border border-[#2a2a2a] bg-[#1e1e1e] px-2.5 py-2 text-[12px] leading-relaxed text-[#c8c8c8]"
                  : "ml-4 rounded-md border border-[#2f3f4f] bg-[#1a2330] px-2.5 py-2 text-[12px] leading-relaxed text-[#b8d4f0]"
              }
            >
              {line.role === "spade" ? (
                <span className="mb-1 block text-[10px] uppercase tracking-wide text-[#6a9a6a]">
                  Spade
                </span>
              ) : (
                <span className="mb-1 block text-[10px] uppercase tracking-wide text-[#6a8aaf]">
                  You
                </span>
              )}
              {line.text}
            </div>
          ))}
        </div>
      </div>

      <div className="shrink-0 border-t border-[#2d2d2d] p-3">
        {objectiveComplete ? (
          <p className="text-center text-[11px] text-[#858585]">Objective complete. More soon.</p>
        ) : node && node.options.length > 0 ? (
          <div className="space-y-2">
            <p className="text-[10px] uppercase tracking-wider text-[#858585]">Choose a message</p>
            <ul className="flex flex-col gap-1.5">
              {node.options.map((opt) => (
                <li key={opt.id}>
                  <button
                    type="button"
                    onClick={() => onChooseOption(opt)}
                    className="w-full rounded border border-[#3c3c3c] bg-[#252526] px-2.5 py-2 text-left text-[12px] leading-snug text-[#d4d4d4] transition hover:border-[#4a9eff]/50 hover:bg-[#2a2d2e]"
                  >
                    {opt.playerLine}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-center text-[11px] text-[#858585]">No options.</p>
        )}
      </div>
    </div>
  );
}
