// Order also sets the featured game. Keep this file free of runtime game imports.
export const catalog = [
  {
    id: "snake",
    title: "贪吃蛇",
    art: "snake",
    color: "mint",
    metric: "points",
  },
  {
    id: "catch-cat",
    title: "围住小猫",
    art: "cat",
    color: "purple",
    metric: "moves",
  },
  {
    id: "2048",
    title: "2048",
    art: "numbers",
    color: "yellow",
    metric: "points",
  },
  {
    id: "minesweeper",
    title: "扫雷",
    art: "minesweeper",
    color: "blue",
    metric: "time",
  },
  {
    id: "fifteen",
    title: "数字华容道",
    art: "fifteen",
    color: "coral",
    metric: "moves",
  },
] as const;
export type Game = (typeof catalog)[number]["id"];
export function formatTime(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}
