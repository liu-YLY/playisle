import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 160,
  id: "breakout",
  metrics: { stages: "levels" },
  art: "breakout",
  color: "aqua",
  title: "打砖块",
  metric: "points",
  category: "街机",
  modeLabel: "玩法",
  modes: { classic: "经典", stages: "八关挑战" },
} as const satisfies GameManifest;
