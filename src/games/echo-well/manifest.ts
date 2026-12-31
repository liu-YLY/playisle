import type { GameManifest } from "../../platform/game-manifest.ts";
export const manifest = {
  id: "echo-well",
  title: "回声井",
  art: "echo-well",
  category: "故事",
  color: "apricot",
  order: 182,
  metric: "chapters",
} as const satisfies GameManifest;
