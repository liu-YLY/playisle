import type { GameManifest } from "../../platform/game-manifest.ts";

export const dailyModes = ["daily", "daily-hard"] as const;
export type DailyMode = (typeof dailyModes)[number];

export const manifest = {
  order: 90,
  id: "gomoku",
  category: "棋类",
  title: "五子棋",
  art: "gomoku",
  color: "peach",
  metric: "wins",
  daily: "bonus",
  dailyModes,
  bonusLabel: "五子棋关卡",
  modeLabel: "陪练段级",
  modes: {
    rookie: "六级",
    easy: "五级",
    club: "四级",
    normal: "三级",
    hard: "二级",
    first: "一级",
    dan1: "初段",
    dan2: "二段",
    dan3: "三段",
    dan4: "四段",
    dan5: "五段",
    dan6: "六段",
    local: "双人",
  },
} as const satisfies GameManifest;
