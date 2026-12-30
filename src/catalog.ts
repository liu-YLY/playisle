// Order also sets the featured game. Keep this file free of runtime game imports.
export const catalog = [
  {
    id: "catch-cat",
    category: "益智",
    title: "围住小猫",
    art: "cat",
    color: "purple",
    metric: "moves",
  },
  {
    id: "2048",
    category: "益智",
    title: "2048",
    art: "numbers",
    color: "yellow",
    metric: "points",
  },
  {
    id: "snake",
    category: "街机",
    title: "贪吃蛇",
    art: "snake",
    color: "mint",
    metric: "points",
  },
  {
    id: "minesweeper",
    category: "益智",
    title: "扫雷",
    art: "minesweeper",
    color: "blue",
    metric: "time",
  },
  {
    id: "fifteen",
    category: "益智",
    title: "数字华容道",
    art: "fifteen",
    color: "coral",
    metric: "moves",
  },
  {
    id: "memory",
    art: "memory",
    color: "pink",
    title: "记忆翻牌",
    metric: "pairs",
    category: "益智",
  },
  {
    id: "breakout",
    art: "breakout",
    color: "aqua",
    title: "打砖块",
    metric: "points",
    category: "街机",
  },
  {
    id: "connect-four",
    art: "connect-four",
    color: "gold",
    title: "四子棋",
    metric: "wins",
    category: "棋类",
  },
] as const;
export type Game = (typeof catalog)[number]["id"];
export function formatTime(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

export function gameModes(id: Game) {
  return id === "minesweeper" ? ["classic", "medium"] : ["classic"];
}
