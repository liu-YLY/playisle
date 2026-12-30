import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 40,
  id: "linkup",
  title: "海岛连连看",
  category: "益智",
  color: "lagoon",
  metric: "time",
  art: "linkup",
  daily: "bonus",
  bonusLabel: "连连看加赛",
  modeLabel: "规格",
  modes: {
    classic: "入门 6×6",
    medium: "普通 6×8",
    hard: "困难 8×10",
    daily: "每日加赛",
  },
} as const satisfies GameManifest;
