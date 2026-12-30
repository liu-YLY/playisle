import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 150,
  id: "memory",
  art: "memory",
  color: "pink",
  title: "记忆翻牌",
  metric: "pairs",
  category: "益智",
  modeLabel: "玩法",
  modes: {
    easy: "入门 4×3",
    classic: "经典 4×4",
    advanced: "进阶 5×4",
    hard: "困难 6×5",
    triple: "三张一组 6×4",
    challenge: "限错挑战 4×4",
  },
} as const satisfies GameManifest;
