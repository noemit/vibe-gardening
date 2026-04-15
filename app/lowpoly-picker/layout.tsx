import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Low-poly review · Vibe Gardening",
  description: "Temporary tool to tag Kenney low-poly FBX assets for the game.",
};

export default function LowpolyPickerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
