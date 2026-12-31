import { hardPuzzles } from "./hard-puzzles.ts";
import type { DailyMode } from "./manifest.ts";
import { side } from "./rules.ts";

export type DailyPuzzle = {
  moves: number[];
  solution: number[];
  defense?: true;
};

// Original positions. Each solution alternates attacks and blocks.
const normalPuzzles: DailyPuzzle[] = [
  {
    moves: [
      96, 114, 188, 110, 173, 170, 172, 138, 154, 140, 125, 142, 130, 146, 141,
      158, 113,
    ],
    solution: [126, 94, 174],
  },
  {
    moves: [
      80, 97, 128, 94, 113, 142, 115, 127, 81, 54, 126, 158, 52, 116, 101, 70,
      66, 68,
    ],
    solution: [96, 111, 112, 64, 144],
  },
  {
    moves: [70, 54, 127, 99, 84, 65, 100, 111, 95, 23, 68, 83, 97, 52, 96, 81],
    solution: [94, 93, 98],
  },
  {
    moves: [
      83, 100, 101, 81, 128, 99, 80, 82, 67, 96, 69, 129, 116, 97, 56, 24, 86,
      102, 68, 84, 88,
    ],
    solution: [98],
  },
  {
    moves: [
      82, 95, 36, 78, 63, 108, 62, 97, 20, 64, 65, 140, 79, 50, 66, 111, 112,
    ],
    solution: [92, 106, 124, 76, 156],
  },
  {
    moves: [141, 127, 111, 110, 188, 172, 129, 157, 174, 146, 97],
    solution: [142, 112, 187],
  },
  {
    moves: [
      80, 95, 99, 111, 66, 102, 142, 110, 67, 101, 70, 68, 129, 38, 116, 127,
      130, 144, 100, 86, 98, 84,
    ],
    solution: [115, 85, 83, 51, 131],
  },
  {
    moves: [87, 71, 101, 39, 38, 68, 83, 80, 84, 130, 86, 102, 115, 128],
    solution: [85],
  },
  {
    moves: [
      137, 184, 109, 123, 126, 171, 96, 172, 138, 142, 110, 157, 95, 125, 128,
      158, 168, 143, 153, 141,
    ],
    solution: [124, 82, 152],
  },
  {
    moves: [161, 142, 172, 158, 99, 143, 100, 98, 147, 156, 116, 131, 129],
    solution: [128, 113, 170, 114, 184],
  },
  {
    moves: [
      108, 124, 81, 130, 68, 157, 80, 172, 111, 128, 156, 52, 109, 158, 67,
    ],
    solution: [144, 116, 186],
  },
  {
    moves: [
      172, 129, 126, 173, 97, 144, 130, 174, 142, 132, 146, 114, 158, 99, 125,
      82, 84, 98, 143, 140, 145,
    ],
    solution: [159],
  },
  {
    moves: [
      158, 140, 110, 80, 97, 126, 127, 139, 130, 122, 157, 156, 186, 155, 114,
      98, 138, 66,
    ],
    solution: [172, 144, 142, 112, 187],
  },
  {
    moves: [
      113, 84, 114, 67, 69, 98, 116, 55, 85, 56, 82, 129, 52, 81, 144, 80,
    ],
    solution: [115, 112, 117],
  },
  {
    moves: [
      114, 70, 80, 51, 98, 39, 95, 97, 87, 83, 55, 127, 112, 38, 86, 23, 82, 52,
      79,
    ],
    solution: [53, 68, 50, 49, 54],
  },
  {
    moves: [
      109, 157, 79, 100, 129, 115, 93, 83, 114, 94, 80, 81, 37, 127, 113, 67,
      99, 143, 69, 96, 52, 126,
    ],
    solution: [84],
  },
  {
    moves: [69, 115, 97, 67, 81, 84, 144, 83, 53, 88, 96, 38, 98, 70, 86],
    solution: [99, 51, 131],
  },
  {
    moves: [
      65, 114, 98, 64, 113, 122, 123, 154, 138, 92, 124, 107, 106, 128, 79, 140,
      94, 93, 170, 97, 81, 50,
    ],
    solution: [109, 139, 95, 67, 137],
  },
];

export function dailyPuzzle(date: string, mode: DailyMode = "daily") {
  const puzzles = mode === "daily-hard" ? hardPuzzles : normalPuzzles;
  const day = Date.parse(date) / 86400000;
  const cycle = puzzles.length * 8;
  const index = ((day % cycle) + cycle) % cycle;
  const variant = Math.floor(index / puzzles.length);
  const puzzle = puzzles[index % puzzles.length];

  function transform(at: number) {
    let x = at % side;
    let y = Math.floor(at / side);
    if (variant & 1) [x, y] = [y, x];
    if (variant & 2) x = side - 1 - x;
    if (variant & 4) y = side - 1 - y;
    return y * side + x;
  }
  return {
    ...puzzle,
    moves: puzzle.moves.map(transform),
    solution: puzzle.solution.map(transform),
  };
}
