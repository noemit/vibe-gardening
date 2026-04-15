"use client";

import manifest from "@/lib/lowpoly-manifest.json";
import initialTagsFile from "@/lib/lowpoly-tags.json";
import { useFBX } from "@react-three/drei";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BATCH_SIZE, PickerBatchGrid } from "./PickerBatchGrid";
import type { PickerPreview } from "./PickerCanvas";

const STORAGE_KEY = "vibe-gardening-lowpoly-tags";

type Tag = "use" | "skip" | "plants" | "seed-bag" | "scene-friendly" | "gardening-decor";

const OBJ_FALLBACK_FBX_SEGMENTS = [
  "/Nature-Kit/Models/FBX-format/",
  "/Platformer-Kit/Models/FBX-format/",
] as const;
const BLOCKED_FBX_URL_SEGMENTS = ["/Nature-Kit/Models/FBX-format/cactus_tall.fbx"] as const;

function hasObjFallback(fbxUrl: string): boolean {
  return OBJ_FALLBACK_FBX_SEGMENTS.some((segment) => fbxUrl.includes(segment));
}

function isBlockedFbx(fbxUrl: string): boolean {
  return BLOCKED_FBX_URL_SEGMENTS.some((segment) => fbxUrl.includes(segment));
}

function toPreview(url: string): PickerPreview {
  if (hasObjFallback(url)) {
    const objUrl = url.replace("/FBX-format/", "/OBJ-format/").replace(/\.fbx$/i, ".obj");
    return { kind: "obj", objUrl, mtlUrl: objUrl.replace(/\.obj$/i, ".mtl") };
  }
  return { kind: "fbx", url };
}

function getInitialTagsFromFile(): Record<string, Tag | undefined> {
  return { ...(initialTagsFile.tags as Record<string, Tag | undefined>) };
}

function readTagsFromStorage(): Record<string, Tag | undefined> | null {
  const fromFile = initialTagsFile.tags as Record<string, Tag | undefined>;
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { tags?: Record<string, Tag | undefined> };
    if (!parsed.tags) return null;
    return { ...fromFile, ...parsed.tags };
  } catch {
    return null;
  }
}

export function LowpolyPickerApp() {
  const allModels = manifest.models;
  const [tags, setTags] = useState<Record<string, Tag | undefined>>(getInitialTagsFromFile);
  const [keepIds, setKeepIds] = useState<Set<string>>(() => new Set());

  const undecided = useMemo(
    () => allModels.filter((m) => tags[m.id] == null),
    [allModels, tags],
  );

  const currentBatch = useMemo(() => undecided.slice(0, BATCH_SIZE), [undecided]);

  const batchModels = useMemo(
    () => currentBatch.map((m) => ({ id: m.id, preview: toPreview(m.url) })),
    [currentBatch],
  );

  const groupKey = useMemo(() => currentBatch.map((m) => m.id).join("\0"), [currentBatch]);

  useEffect(() => {
    setKeepIds(new Set());
  }, [groupKey]);

  useEffect(() => {
    const stored = readTagsFromStorage();
    if (stored) setTags(stored);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ tags }));
  }, [tags]);

  /** Preload this batch + upcoming undecided. */
  useEffect(() => {
    undecided.slice(0, 24).forEach((m) => {
      if (hasObjFallback(m.url)) return;
      if (isBlockedFbx(m.url)) return;
      useFBX.preload(m.url);
    });
  }, [undecided]);

  const toggleKeep = useCallback((id: string) => {
    setKeepIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const commitBatchAndNext = useCallback(() => {
    if (currentBatch.length === 0) return;
    setTags((prev) => {
      const next = { ...prev };
      for (const m of currentBatch) {
        next[m.id] = keepIds.has(m.id) ? "use" : "skip";
      }
      return next;
    });
  }, [currentBatch, keepIds]);

  const useList = useMemo(() => allModels.filter((m) => tags[m.id] && tags[m.id] !== "skip"), [allModels, tags]);

  const counts = useMemo(() => {
    let use = 0;
    let skip = 0;
    let decided = 0;
    for (const m of allModels) {
      const t = tags[m.id];
      if (t != null) decided++;
      if (t === "skip") skip++;
      else if (t != null) use++;
    }
    return {
      use,
      skip,
      undecided: allModels.length - decided,
      total: allModels.length,
    };
  }, [allModels, tags]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
        return;
      const n = Number(e.key);
      if (n >= 1 && n <= 6 && currentBatch[n - 1]) {
        toggleKeep(currentBatch[n - 1].id);
        return;
      }
      if (e.key === "Enter" && currentBatch.length > 0) {
        e.preventDefault();
        commitBatchAndNext();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [currentBatch, toggleKeep, commitBatchAndNext]);

  const exportJson = () => {
    const payload = JSON.stringify({ tags }, null, 2);
    void navigator.clipboard.writeText(payload);
    const blob = new Blob([payload], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "lowpoly-tags.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const onImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result)) as {
          tags?: Record<string, Tag | undefined>;
        };
        if (data.tags) {
          setTags(data.tags);
          setKeepIds(new Set());
        }
      } catch {
        alert("Invalid JSON");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const keepingInBatch = currentBatch.filter((m) => keepIds.has(m.id)).length;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#0f1411] text-[#e8efe8] lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col gap-4 overflow-hidden border-b border-[#2a332a] p-5 lg:w-[min(420px,40vw)] lg:border-b-0 lg:border-r">
        <div>
          <Link href="/" className="text-sm text-[#8a9a8a] hover:text-[#c8d8c8]">
            ← Back to garden
          </Link>
          <h1 className="mt-3 text-xl font-semibold tracking-tight">
            Low-poly asset review
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#9aaa9a]">
            Up to <strong className="text-[#c8e8c8]">six</strong> undecided models at a time. Tap{" "}
            <strong className="text-[#c8e8c8]">Add to keep list</strong> on each one you want in the game,
            then <strong className="text-[#c8e8c8]">Next group</strong>. Everything else in the batch is
            marked skip. Keys <kbd className="rounded bg-[#1a221a] px-1">1</kbd>–
            <kbd className="rounded bg-[#1a221a] px-1">6</kbd> toggle slots;{" "}
            <kbd className="rounded bg-[#1a221a] px-1">Enter</kbd> = Next.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-sm">
          <span className="rounded bg-[#1e2a1e] px-2 py-1 font-medium text-[#a8d8a8]">
            Keep (use): {counts.use}
          </span>
          <span className="rounded bg-[#2a1e1e] px-2 py-1 text-[#e8a8a8]">
            Skip: {counts.skip}
          </span>
          <span className="rounded bg-[#222822] px-2 py-1 text-[#a0a8a0]">
            Left: {counts.undecided}
          </span>
          <span className="text-[#6a7a6a]">/ {counts.total}</span>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2 lg:min-h-[200px]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6a8a6a]">
            Your keep list
          </p>
          <div className="max-h-64 min-h-[120px] flex-1 overflow-y-auto rounded-lg border border-[#2a3a2a] bg-[#0a100a] p-2 lg:max-h-none">
            {useList.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#5a6a5a]">
                No keeps yet — mark batches with Next group.
              </p>
            ) : (
              <ul className="space-y-1">
                {useList.map((m) => (
                  <li
                    key={m.id}
                    className="rounded border border-[#1e2e1e] bg-[#121a12] px-2 py-1.5 font-mono text-[10px] leading-snug text-[#b8d0b8]"
                  >
                    {m.id}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-auto flex flex-col gap-2 border-t border-[#2a332a] pt-4">
          <button
            type="button"
            onClick={exportJson}
            className="rounded bg-[#2d4a32] px-3 py-2 text-sm font-medium hover:bg-[#3a5c42]"
          >
            Export lowpoly-tags.json + copy
          </button>
          <label className="cursor-pointer rounded border border-[#4a5a4a] px-3 py-2 text-center text-sm hover:bg-[#252a25]">
            Import JSON
            <input type="file" accept="application/json" className="hidden" onChange={onImportFile} />
          </label>
        </div>
      </aside>

      <div className="flex min-h-0 flex-1 flex-col">
        {currentBatch.length > 0 ? (
          <>
            <div className="min-h-0 flex-1">
              <PickerBatchGrid models={batchModels} keepIds={keepIds} onToggleKeep={toggleKeep} />
            </div>
            <div className="shrink-0 border-t border-[#2a332a] bg-[#0c100c] px-4 py-4">
              <p className="mb-3 text-center text-sm text-[#8a9a8a]">
                This batch: <strong className="text-[#c8e8c8]">{keepingInBatch}</strong> keeping ·{" "}
                <strong className="text-[#d0a8a8]">{currentBatch.length - keepingInBatch}</strong> skipping
              </p>
              <button
                type="button"
                onClick={commitBatchAndNext}
                className="w-full rounded-xl bg-linear-to-b from-[#3d6b4a] to-[#2a4a34] py-4 text-lg font-bold tracking-wide text-[#f0fff4] shadow-lg shadow-black/30 hover:from-[#458a58] hover:to-[#325d42] active:scale-[0.99]"
              >
                Next group →
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="max-w-md text-lg text-[#a8b8a8]">
              All caught up — every model is tagged.
            </p>
            <p className="text-sm text-[#6a7a6a]">
              You’re keeping <strong className="text-[#a8d8a8]">{counts.use}</strong> of{" "}
              {counts.total}. Export JSON to save, or import to tweak.
            </p>
            <button
              type="button"
              onClick={exportJson}
              className="rounded-lg bg-[#2d4a32] px-6 py-3 text-sm font-semibold hover:bg-[#3a5c42]"
            >
              Export lowpoly-tags.json
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
