import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 100,
  id: "sudoku",
  category: "益智",
  title: "数独",
  art: "sudoku",
  color: "lime",
  metric: "time",
  daily: 1,
  modeLabel: "题目难度",
  modes: {
    intro: "入门",
    easy: "简单",
    normal: "普通",
    advanced: "进阶",
    hard: "困难",
    expert: "专家",
    master: "大师",
    daily: "每日一题",
  },
} as const satisfies GameManifest;
