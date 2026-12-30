import type { GameManifest } from "../../platform/game-manifest.ts";

export const manifest = {
  order: 140,
  id: "fifteen",
  category: "益智",
  title: "数字华容道",
  art: "fifteen",
  color: "coral",
  metric: "moves",
  modeLabel: "规格",
  modes: { small: "轻松 3×3", classic: "经典 4×4", large: "挑战 5×5" },
} as const satisfies GameManifest;
