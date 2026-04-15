"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type GardenTool = "spade" | "look";

type Ctx = {
  tool: GardenTool;
  setTool: (t: GardenTool) => void;
};

const GameToolContext = createContext<Ctx | null>(null);

export function GameToolProvider({ children }: { children: ReactNode }) {
  const [tool, setTool] = useState<GardenTool>("spade");
  const value = useMemo(() => ({ tool, setTool }), [tool]);
  return <GameToolContext.Provider value={value}>{children}</GameToolContext.Provider>;
}

export function useGardenTool(): Ctx {
  const ctx = useContext(GameToolContext);
  if (!ctx) {
    return { tool: "spade", setTool: () => {} };
  }
  return ctx;
}
