import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 70,
  id: "bubbles",
  title: "彩虹泡泡",
  art: "bubbles",
  category: "街机",
  color: "sky",
  metric: "points",
  modeLabel: "玩法",
  modes: {
    classic: "经典",
    lagoon: "第 1 关 · 浅滩",
    coral: "第 2 关 · 珊瑚",
    abyss: "第 3 关 · 深海",
  },
} as const satisfies GameManifest;
