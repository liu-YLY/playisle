import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 170,
  id: "connect-four",
  art: "connect-four",
  color: "gold",
  title: "四子棋",
  metric: "wins",
  category: "棋类",
  modeLabel: "电脑难度",
  modes: {
    intro: "入门",
    easy: "简单",
    casual: "轻松",
    classic: "普通",
    advanced: "进阶",
    hard: "困难",
    expert: "专家",
    master: "大师",
    local: "双人",
  },
} as const satisfies GameManifest;
