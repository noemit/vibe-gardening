/**
 * Dialogue trees for gardening objectives. Each node is a "beat" where the player
 * picks one of several lines; Spade responds and the story may advance or misfire.
 */

import type { GardenWorldPatch } from "./garden-world";

export type OutcomeKind = "progress" | "neutral" | "setback" | "waste";

export type ChatOption = {
  id: string;
  /** What the player "sends" to Spade */
  playerLine: string;
  spadeLine: string;
  outcome: OutcomeKind;
  /** Shown in the log when relevant (e.g. wasted water) */
  effectHint?: string;
  nextNodeId: string;
  /** When true, this objective counts as done after this option */
  completesObjective?: boolean;
  /** Merged into 3D garden visual state when this option is chosen */
  world?: GardenWorldPatch;
};

export type DialogueNode = {
  id: string;
  /** Spade's message for this beat (shown when entering the node) */
  spadeIntro: string;
  options: ChatOption[];
};

export type ObjectiveDef = {
  id: string;
  title: string;
  summary: string;
  startNodeId: string;
  nodes: Record<string, DialogueNode>;
};

export const OBJECTIVES: ObjectiveDef[] = [
  {
    id: "grow-carrots",
    title: "Grow some carrots",
    summary: "Establish a carrot row and keep it alive until harvest.",
    startNodeId: "carrots-start",
    nodes: {
      "carrots-start": {
        id: "carrots-start",
        spadeIntro:
          "So—we're optimizing for root vegetables. I can prep soil, sow, water, and monitor pests. What's the move?",
        options: [
          {
            id: "carrots-start-rows",
            playerLine: "Till the north bed, sow carrot seeds in straight rows, label the row.",
            spadeLine:
              "Done. Rows are spaced, markers are in. Soil moisture looks even—next is a light daily water pass.",
            outcome: "progress",
            nextNodeId: "carrots-after-sow",
            world: { sowing: "rows" },
          },
          {
            id: "carrots-start-broadcast",
            playerLine: "Broadcast seeds everywhere—nature will sort it out.",
            spadeLine:
              "Broadcast complete. Germination is going to be… chaotic. We'll be thinning for weeks.",
            outcome: "setback",
            effectHint: "Garden layout is messy; thinning will cost time.",
            nextNodeId: "carrots-after-sow",
            world: { sowing: "broadcast" },
          },
          {
            id: "carrots-start-fertilizer",
            playerLine: "Dump high-nitrogen fertilizer across all beds—more growth, faster.",
            spadeLine:
              "Applied aggressively. The leafy tops are going to love it. The carrots… might fork and stay small.",
            outcome: "setback",
            effectHint: "Wrong nutrient balance for taproots.",
            nextNodeId: "carrots-after-sow",
            world: { sowing: "fertilizer" },
          },
          {
            id: "carrots-start-improvise",
            playerLine: "You choose whatever's fastest—surprise me.",
            spadeLine:
              "Fast mode: I parallelized watering across unrelated plots and moved mulch piles twice. The carrot bed is… partially ready.",
            outcome: "waste",
            effectHint: "Water and effort spent on side tasks.",
            nextNodeId: "carrots-after-sow",
            world: { sowing: "improvise" },
          },
        ],
      },
      "carrots-after-sow": {
        id: "carrots-after-sow",
        spadeIntro:
          "Carrot bed is live. We need a care plan before things bolt or dry out.",
        options: [
          {
            id: "carrots-care-steady",
            playerLine: "Light daily water, no flooding—keep the bed consistently moist.",
            spadeLine:
              "Scheduled micro-watering. I'm tracking soil feel remotely. This is the boring, correct path.",
            outcome: "progress",
            nextNodeId: "carrots-before-harvest",
            world: { care: "steady" },
          },
          {
            id: "carrots-care-flood",
            playerLine: "Crank irrigation to 200%—I don't want a single dry hour.",
            spadeLine:
              "Cranked. Standing water in the corners. Some seedlings are floating. I can dial this back… probably.",
            outcome: "setback",
            effectHint: "Overwatering stressed young roots.",
            nextNodeId: "carrots-before-harvest",
            world: { care: "flood" },
          },
          {
            id: "carrots-care-spray",
            playerLine: "Preemptive pesticide on the whole yard—better safe than sorry.",
            spadeLine:
              "Sprayed wide. Beneficial insects are unhappy. The carrot row got collateral mist. Might see fewer pollinators later.",
            outcome: "waste",
            effectHint: "Resources spent; ecological side effects.",
            nextNodeId: "carrots-before-harvest",
            world: { care: "spray" },
          },
          {
            id: "carrots-care-ignore",
            playerLine: "Skip watering today to save water—we'll catch up later.",
            spadeLine:
              "Skipped. The surface crusted. Germination is uneven now. I'll try to rescue with a gentle soak.",
            outcome: "setback",
            effectHint: "Uneven germination from dry spell.",
            nextNodeId: "carrots-before-harvest",
            world: { care: "ignore" },
          },
        ],
      },
      "carrots-before-harvest": {
        id: "carrots-before-harvest",
        spadeIntro:
          "We're approaching harvest window. Last decisions matter—size vs. risk.",
        options: [
          {
            id: "carrots-harvest-wait",
            playerLine: "Wait for full size, harvest gently, brush soil off—no rush.",
            spadeLine:
              "Harvest logged. Carrots are sweet and intact. Row cleared and compost noted. That's a clean run.",
            outcome: "progress",
            nextNodeId: "carrots-done",
            completesObjective: true,
            world: { harvest: "clean", objectiveComplete: true },
          },
          {
            id: "carrots-harvest-early",
            playerLine: "Pull them early for baby carrots—ship something today.",
            spadeLine:
              "Pulled early. They're cute but tiny. We left yield on the table. Still edible—marketing can call it 'boutique'.",
            outcome: "neutral",
            nextNodeId: "carrots-done",
            completesObjective: true,
            world: { harvest: "baby", objectiveComplete: true },
          },
          {
            id: "carrots-harvest-machine",
            playerLine: "Use the fast ripper attachment—speed over finesse.",
            spadeLine:
              "Ripper engaged. We have carrots. We also have snapped tops and some soil compaction. Compost pile grew a lot.",
            outcome: "setback",
            effectHint: "Damage and cleanup cost.",
            nextNodeId: "carrots-done",
            completesObjective: true,
            world: { harvest: "ripper", objectiveComplete: true },
          },
          {
            id: "carrots-harvest-neighbors",
            playerLine: "Harvest the neighbor's bed too—they won't mind, it's efficient.",
            spadeLine:
              "I… should not have done that. Their radishes are in our crate. I'm rolling back what I can. We still have our carrots, legally-ish.",
            outcome: "waste",
            effectHint: "Time lost on damage control.",
            nextNodeId: "carrots-done",
            completesObjective: true,
            world: { harvest: "neighbor", objectiveComplete: true },
          },
        ],
      },
      "carrots-done": {
        id: "carrots-done",
        spadeIntro:
          "Objective wrapped. Carrot arc closed—check the board for what's next when we add more objectives.",
        options: [],
      },
    },
  },
];

export function getObjectiveById(id: string): ObjectiveDef | undefined {
  return OBJECTIVES.find((o) => o.id === id);
}
