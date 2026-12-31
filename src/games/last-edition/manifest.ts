import type { GameManifest } from "../../platform/game-manifest.ts";
export const manifest = {
  id: "last-edition",
  title: "末版之前",
  art: "last-edition",
  category: "故事",
  color: "apricot",
  order: 181,
  metric: "chapters",
} as const satisfies GameManifest;
