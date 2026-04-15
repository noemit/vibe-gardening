"use client";

import { FbxErrorBoundary } from "./FbxErrorBoundary";
import { PickerCanvas, type PickerPreview } from "./PickerCanvas";

export type BatchModel = { id: string; preview: PickerPreview };

export const BATCH_SIZE = 6;

type PickerBatchGridProps = {
  models: BatchModel[];
  keepIds: ReadonlySet<string>;
  onToggleKeep: (id: string) => void;
};

export function PickerBatchGrid({ models, keepIds, onToggleKeep }: PickerBatchGridProps) {
  const cells = Array.from({ length: BATCH_SIZE }, (_, i) => models[i] ?? null);

  return (
    <div className="grid h-full min-h-0 w-full auto-rows-fr grid-cols-2 grid-rows-3 gap-2 p-2 md:grid-cols-3 md:grid-rows-2 md:gap-3">
      {cells.map((item, i) => {
        const keeping = item ? keepIds.has(item.id) : false;

        return (
          <div
            key={item?.id ?? `pad-${i}`}
            className={`flex min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border-2 transition-colors ${
              item
                ? keeping
                  ? "border-[#5a9a6a] bg-[#1a2218] shadow-[0_0_0_1px_rgba(90,154,106,0.35)]"
                  : "border-[#3a443a] bg-[#151a15]"
                : "border-dashed border-[#2a332a] bg-[#0f120f]"
            }`}
          >
            {item ? (
              <>
                <div className="relative min-h-0 flex-1 bg-[#b8c4b0]">
                  <FbxErrorBoundary
                    key={item.id}
                    fallback={
                      <div className="flex h-full min-h-[100px] items-center justify-center bg-[#8a7a7a] px-2 text-center text-[10px] text-[#2a1818]">
                        FBX error
                      </div>
                    }
                  >
                    <PickerCanvas preview={item.preview} />
                  </FbxErrorBoundary>
                </div>
                <div className="shrink-0 space-y-1 border-t border-[#2a332a] bg-[#121812] p-2">
                  <p className="line-clamp-2 font-mono text-[9px] leading-tight text-[#8a9a8a]">
                    {item.id}
                  </p>
                  <button
                    type="button"
                    onClick={() => onToggleKeep(item.id)}
                    className={`w-full rounded-md py-2 text-xs font-semibold transition-colors ${
                      keeping
                        ? "bg-[#1e4d35] text-[#d8ffe8] hover:bg-[#256644]"
                        : "bg-[#252a28] text-[#a0aaa0] hover:bg-[#2f3834]"
                    }`}
                  >
                    {keeping ? "✓ Keeping" : "+ Add to keep list"}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center text-xs text-[#4a544a]">
                —
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
