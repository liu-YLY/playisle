import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 110,
  id: "2048",
  category: "益智",
  title: "2048",
  art: "numbers",
  color: "yellow",
  metric: "points",
  modeLabel: "玩法",
  modes: {
    classic: "经典 4×4",
    large: "宽广 5×5",
    giant: "超大 6×6",
    sprint: "50 步冲分",
    training: "撤销练习",
  },
} as const satisfies GameManifest;
