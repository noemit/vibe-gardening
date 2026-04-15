/**
 * Visual state for the 3D garden driven by Spade dialogue choices.
 * Each field reflects the latest relevant beat; merges are applied per chat option.
 */
export type GardenWorldState = {
  sowing: "none" | "rows" | "broadcast" | "fertilizer" | "improvise";
  care: "none" | "steady" | "flood" | "spray" | "ignore";
  harvest: "none" | "clean" | "baby" | "ripper" | "neighbor";
  objectiveComplete: boolean;
};

export type GardenWorldPatch = Partial<GardenWorldState>;

export const INITIAL_GARDEN_WORLD: GardenWorldState = {
  sowing: "none",
  care: "none",
  harvest: "none",
  objectiveComplete: false,
};

/** World-space origin for Spade’s carrot-bed visuals (near existing plant grid). */
export const SPADE_BED_ORIGIN: [number, number, number] = [-17, 0, 14];
