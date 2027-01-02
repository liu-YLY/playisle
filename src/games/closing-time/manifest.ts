import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  id: "closing-time",
  order: 183,
  title: "闭馆之后",
  category: "故事",
  art: "closing-time",
  color: "apricot",
  metric: "chapters",
  record: "已发现 {n} 个结局",
} as const satisfies GameManifest;
