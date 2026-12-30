import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 10,
  id: "catch-cat",
  category: "益智",
  title: "围住小猫",
  art: "cat",
  color: "purple",
  metric: "moves",
  featuredNote: "堵住出路，别让小猫溜走！",
  modeLabel: "玩法",
  modes: {
    easy: "入门",
    classic: "经典",
    hard: "高手",
    cove: "第 1 关 · 海湾",
    reef: "第 2 关 · 礁石",
    cape: "第 3 关 · 岬角",
  },
} as const satisfies GameManifest;
