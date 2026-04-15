import { GameSection } from "@/components/game/GameSection";
import Link from "next/link";

export default function Home() {
  return (
    <main className="relative min-h-[100dvh]">
      <GameSection />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-[#0f1411]/90 to-transparent px-6 pb-16 pt-8 text-[#e8efe8]">
        <h1 className="font-[family-name:var(--font-geist-sans)] text-2xl font-semibold tracking-tight md:text-3xl">
          Vibe Gardening
        </h1>
        <p className="mt-2 max-w-xl text-sm text-[#a8b5a8] md:text-base">
          Why get your hands dirty when your agent can do everything for you—even
          while you sleep? Except when your agent messes everything up.{" "}
          <em className="text-[#c8d8c8]">Oops.</em>
        </p>
        <p className="mt-3 text-xs text-[#7a8a7a]">
          Drag to orbit · scroll to zoom
        </p>
        <p className="pointer-events-auto mt-5 text-xs text-[#6a8a7a]">
          <Link
            href="/lowpoly-picker"
            className="underline decoration-[#4a6a5a] underline-offset-2 hover:text-[#a8c8b8]"
          >
            Review low-poly FBX assets
          </Link>{" "}
          (temporary tagging tool)
        </p>
      </div>
    </main>
  );
}
