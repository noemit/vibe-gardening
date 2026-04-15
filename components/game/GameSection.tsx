"use client";

import dynamic from "next/dynamic";
import { AmbientAudio } from "./AmbientAudio";

const GameCanvas = dynamic(() => import("./GameCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-0 items-center justify-center bg-[#0f1411] text-[#8a9a8a]">
      Loading garden…
    </div>
  ),
});

export function GameSection() {
  return (
    <>
      <AmbientAudio />
      <GameCanvas />
    </>
  );
}
