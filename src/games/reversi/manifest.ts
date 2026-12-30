import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 60,
  id: "reversi",
  title: "黑白棋",
  art: "reversi",
  category: "棋类",
  color: "seafoam",
  metric: "wins",
  modeLabel: "电脑难度",
  modes: {
    intro: "入门",
    easy: "简单",
    casual: "休闲",
    classic: "普通",
    advanced: "进阶",
    hard: "困难",
    expert: "专家",
    master: "大师",
    local: "双人",
  },
} as const satisfies GameManifest;
