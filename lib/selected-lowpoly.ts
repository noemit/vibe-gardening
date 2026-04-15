import manifest from "./lowpoly-manifest.json";
import tagsFile from "./lowpoly-tags.json";

export type LowpolyTag =
  | "use"
  | "skip"
  | "plants"
  | "seed-bag"
  | "scene-friendly"
  | "gardening-decor";
const ACTIVE_TAGS = new Set<LowpolyTag>(["use"]);

export function getSelectedLowpolyUrls(): string[] {
  const tags = tagsFile.tags as Record<string, LowpolyTag | undefined>;
  return manifest.models
    .filter((m) => {
      const tag = tags[m.id];
      return tag != null && ACTIVE_TAGS.has(tag);
    })
    .map((m) => m.url);
}
