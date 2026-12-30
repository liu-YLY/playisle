import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 120,
  id: "snake",
  category: "街机",
  title: "贪吃蛇",
  art: "snake",
  color: "mint",
  metric: "points",
  modeLabel: "玩法",
  modes: {
    slow: "悠闲",
    classic: "经典",
    fast: "极速",
    wrap: "穿墙",
    isles: "障碍 · 双岛",
    gates: "障碍 · 关隘",
  },
} as const satisfies GameManifest;
