import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 130,
  id: "minesweeper",
  category: "益智",
  title: "扫雷",
  art: "minesweeper",
  color: "blue",
  metric: "time",
  modeLabel: "规格",
  modes: {
    classic: "初级",
    medium: "中级",
    expert: "高级",
    custom: "自定义",
  },
} as const satisfies GameManifest;
