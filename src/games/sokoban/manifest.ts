import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 80,
  id: "sokoban",
  title: "推箱子",
  art: "sokoban",
  category: "益智",
  color: "apricot",
  metric: "levels",
} as const satisfies GameManifest;
