import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  id: "three-days-ashore",
  order: 85,
  title: "三日停航",
  category: "故事",
  art: "three-days-ashore",
  color: "apricot",
  metric: "chapters",
} as const satisfies GameManifest;
