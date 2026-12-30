import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 20,
  id: "flight",
  title: "岛屿飞行队",
  art: "flight",
  category: "街机",
  color: "skyflight",
  metric: "points",
} as const satisfies GameManifest;
