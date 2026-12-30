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
    id: "flight",
    title: "岛屿飞行队",
    art: "flight",
    category: "街机",
    color: "skyflight",
    metric: "points",
  },
  {
    id: "match3",
    title: "缤纷三消",
    art: "match3",
    category: "益智",
    color: "sherbet",
    metric: "points",
    metrics: { stages: "levels" },
  },
  {
    id: "linkup",
    title: "海岛连连看",
    category: "益智",
    color: "lagoon",
    metric: "time",
    art: "linkup",
  },
  {
    id: "nonogram",
    title: "数织",
    category: "益智",
    color: "orchid",
    metric: "time",
    art: "nonogram",
  },
  {
    id: "reversi",
    title: "黑白棋",
    art: "reversi",
    category: "棋类",
    color: "seafoam",
    metric: "wins",
  },
  {
    id: "bubbles",
    title: "彩虹泡泡",
    art: "bubbles",
    category: "街机",
    color: "sky",
    metric: "points",
  },
  {
    id: "sokoban",
    title: "推箱子",
    art: "sokoban",
    category: "益智",
    color: "apricot",
    metric: "levels",
  },
  {
    id: "gomoku",
    category: "棋类",
    title: "五子棋",
    art: "gomoku",
    color: "peach",
    metric: "wins",
  },
  {
    id: "sudoku",
    category: "益智",
    title: "数独",
    art: "sudoku",
    color: "lime",
    metric: "time",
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
    metrics: { stages: "levels" },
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
type Entry = (typeof catalog)[number];
export function metricFor(game: Entry, mode = "classic"): Entry["metric"] {
  const overrides: Record<string, Entry["metric"]> =
    "metrics" in game ? game.metrics : {};
  return overrides[mode] ?? game.metric;
}
export function formatTime(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

const aiLevels = {
  intro: "入门",
  easy: "简单",
  casual: "轻松",
  classic: "普通",
  advanced: "进阶",
  hard: "困难",
  expert: "专家",
};
export const modeLabels: Partial<Record<Game, Record<string, string>>> = {
  breakout: { classic: "经典", stages: "八关挑战" },
  "2048": {
    classic: "经典 4×4",
    large: "宽广 5×5",
    giant: "超大 6×6",
    sprint: "50 步冲分",
    training: "撤销练习",
  },
  fifteen: { small: "轻松 3×3", classic: "经典 4×4", large: "挑战 5×5" },
  "catch-cat": {
    easy: "入门",
    classic: "经典",
    hard: "高手",
    cove: "第 1 关 · 海湾",
    reef: "第 2 关 · 礁石",
    cape: "第 3 关 · 岬角",
  },
  snake: {
    slow: "悠闲",
    classic: "经典",
    fast: "极速",
    wrap: "穿墙",
    isles: "障碍 · 双岛",
    gates: "障碍 · 关隘",
  },
  bubbles: {
    classic: "经典",
    lagoon: "第 1 关 · 浅滩",
    coral: "第 2 关 · 珊瑚",
    abyss: "第 3 关 · 深海",
  },
  minesweeper: {
    classic: "初级",
    medium: "中级",
    expert: "高级",
    custom: "自定义",
  },
  gomoku: {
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
    local: "双人",
  },
  "connect-four": { ...aiLevels, local: "双人" },
  reversi: { ...aiLevels, casual: "休闲", local: "双人" },
  match3: { classic: "30 步冲分", stages: "目标闯关" },
  memory: {
    easy: "入门 4×3",
    classic: "经典 4×4",
    advanced: "进阶 5×4",
    hard: "困难 6×5",
    triple: "三张一组 6×4",
    challenge: "限错挑战 4×4",
  },
  linkup: {
    classic: "入门 6×6",
    medium: "普通 6×8",
    hard: "困难 8×10",
    daily: "每日加赛",
  },
  nonogram: {
    classic: "入门 5×5",
    medium: "普通 10×10",
    hard: "困难 15×15",
    daily: "每日一题",
  },
  sudoku: {
    intro: "入门",
    easy: "简单",
    normal: "普通",
    advanced: "进阶",
    hard: "困难",
    expert: "专家",
    master: "大师",
    daily: "每日一题",
  },
};
export function gameModes(id: Game) {
  return Object.keys(modeLabels[id] ?? { classic: "" });
}
export function modeName(id: Game, mode: string) {
  return modeLabels[id]?.[mode] ?? "";
}

export function defaultMode(id: Game) {
  const modes = gameModes(id);
  return modes.includes("classic")
    ? "classic"
    : modes.includes("normal")
      ? "normal"
      : modes[0];
}
