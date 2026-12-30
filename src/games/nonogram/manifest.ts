import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 50,
  id: "nonogram",
  title: "数织",
  category: "益智",
  color: "orchid",
  metric: "time",
  art: "nonogram",
  daily: 2,
  modeLabel: "规格",
  modes: {
    classic: "入门 5×5",
    medium: "普通 10×10",
    hard: "困难 15×15",
    daily: "每日一题",
  },
} as const satisfies GameManifest;
