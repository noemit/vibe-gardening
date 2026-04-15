"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  INITIAL_GARDEN_WORLD,
  type GardenWorldPatch,
  type GardenWorldState,
} from "@/lib/garden-world";

type Ctx = {
  world: GardenWorldState;
  applyWorldPatch: (patch: GardenWorldPatch) => void;
};

const GardenWorldContext = createContext<Ctx | null>(null);

export function GardenWorldProvider({ children }: { children: ReactNode }) {
  const [world, setWorld] = useState<GardenWorldState>(INITIAL_GARDEN_WORLD);
  const applyWorldPatch = useCallback((patch: GardenWorldPatch) => {
    setWorld((prev) => ({ ...prev, ...patch }));
  }, []);
  const value = useMemo(() => ({ world, applyWorldPatch }), [world, applyWorldPatch]);
  return <GardenWorldContext.Provider value={value}>{children}</GardenWorldContext.Provider>;
}

export function useGardenWorld(): Ctx {
  const ctx = useContext(GardenWorldContext);
  if (!ctx) {
    return { world: INITIAL_GARDEN_WORLD, applyWorldPatch: () => {} };
  }
  return ctx;
}
