"use client";

import { useCallback, useState } from "react";
import { OBJECTIVES, type ChatOption } from "@/lib/game-objectives";
import { GardenWorldProvider, useGardenWorld } from "./GardenWorldContext";
import { GameSection } from "./GameSection";
import { GameToolProvider } from "./GameToolContext";
import { ObjectiveHUD } from "./ObjectiveHUD";
import { SpadePanel, type ChatLine } from "./SpadePanel";

type Resources = { gardenHealth: number; water: number; seeds: number };

function applyOutcome(resources: Resources, outcome: ChatOption["outcome"]): Resources {
  const next = { ...resources };
  switch (outcome) {
    case "progress":
      next.gardenHealth = Math.min(100, next.gardenHealth + 5);
      break;
    case "neutral":
      break;
    case "setback":
      next.gardenHealth = Math.max(0, next.gardenHealth - 12);
      next.seeds = Math.max(0, next.seeds - 2);
      break;
    case "waste":
      next.water = Math.max(0, next.water - 15);
      next.seeds = Math.max(0, next.seeds - 3);
      break;
    default:
      break;
  }
  return next;
}

export function GamePlay() {
  return (
    <GardenWorldProvider>
      <GameToolProvider>
        <GamePlayInner />
      </GameToolProvider>
    </GardenWorldProvider>
  );
}

function GamePlayInner() {
  const { applyWorldPatch } = useGardenWorld();
  const objective = OBJECTIVES[0]!;
  const [nodeId, setNodeId] = useState(objective.startNodeId);
  const [resources, setResources] = useState<Resources>({
    gardenHealth: 100,
    water: 100,
    seeds: 40,
  });
  const [lines, setLines] = useState<ChatLine[]>(() => {
    const node = objective.nodes[objective.startNodeId];
    return node ? [{ role: "spade", text: node.spadeIntro }] : [];
  });
  const [objectiveComplete, setObjectiveComplete] = useState(false);

  const node = objective.nodes[nodeId];

  const onChooseOption = useCallback(
    (opt: ChatOption) => {
      setResources((r) => applyOutcome(r, opt.outcome));
      setNodeId(opt.nextNodeId);
      if (opt.completesObjective) setObjectiveComplete(true);
      if (opt.world) applyWorldPatch(opt.world);

      const nextNode = objective.nodes[opt.nextNodeId];
      setLines((prev) => {
        const next: ChatLine[] = [
          ...prev,
          { role: "player", text: opt.playerLine },
          { role: "spade", text: opt.spadeLine },
        ];
        if (opt.effectHint) next.push({ role: "spade", text: `(${opt.effectHint})` });
        if (nextNode?.spadeIntro) next.push({ role: "spade", text: nextNode.spadeIntro });
        return next;
      });
    },
    [applyWorldPatch, objective.nodes],
  );

  return (
    <div className="flex h-[100dvh] min-h-0 w-full bg-[#0f0f0f]">
      <div className="relative min-h-0 min-w-0 flex-[2]">
        <div className="absolute inset-0 min-h-0">
          <GameSection />
        </div>
        <ObjectiveHUD
          title={objective.title}
          summary={objective.summary}
          gardenHealth={resources.gardenHealth}
          water={resources.water}
          seeds={resources.seeds}
        />
      </div>
      <div className="h-full w-[min(33.333vw,420px)] min-w-[280px] shrink-0">
        <SpadePanel
          objective={objective}
          node={node}
          lines={lines}
          onChooseOption={onChooseOption}
          objectiveComplete={objectiveComplete}
        />
      </div>
    </div>
  );
}
