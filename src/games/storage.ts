import type { Game } from "../platform/catalog.ts";
import type { GameStorage } from "../platform/storage/validation.ts";
import { storage as tiles } from "./2048/storage.ts";
import { storage as breakout } from "./breakout/storage.ts";
import { storage as bubbles } from "./bubbles/storage.ts";
import { storage as catchCat } from "./catch-cat/storage.ts";
import { storage as connectFour } from "./connect-four/storage.ts";
import { storage as fifteen } from "./fifteen/storage.ts";
import { storage as flight } from "./flight/storage.ts";
import { storage as gomoku } from "./gomoku/storage.ts";
import { storage as linkup } from "./linkup/storage.ts";
import { storage as match3 } from "./match3/storage.ts";
import { storage as memory } from "./memory/storage.ts";
import { storage as minesweeper } from "./minesweeper/storage.ts";
import { storage as nonogram } from "./nonogram/storage.ts";
import { storage as reversi } from "./reversi/storage.ts";
import { storage as snake } from "./snake/storage.ts";
import { storage as sokoban } from "./sokoban/storage.ts";
import { storage as sudoku } from "./sudoku/storage.ts";

// Only backup operations need every game's validators. Keep the lobby catalog lightweight.
export const gameStorage: Record<Game, GameStorage> = {
  "2048": tiles,
  breakout,
  bubbles,
  "catch-cat": catchCat,
  "connect-four": connectFour,
  fifteen,
  flight,
  gomoku,
  linkup,
  match3,
  memory,
  minesweeper,
  nonogram,
  reversi,
  snake,
  sokoban,
  sudoku,
};
