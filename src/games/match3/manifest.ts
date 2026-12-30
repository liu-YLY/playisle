import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 30,
  id: "match3",
  title: "缤纷三消",
  art: "match3",
  category: "益智",
  color: "sherbet",
  metric: "points",
  metrics: { stages: "levels" },
  modeLabel: "玩法",
  modes: { classic: "30 步冲分", stages: "目标闯关" },
} as const satisfies GameManifest;
