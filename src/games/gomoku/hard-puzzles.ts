import type { DailyPuzzle } from "./daily-puzzles.ts";

// Opening sequences are unchanged prefixes of PlayIsle engine games.
export const hardPuzzles: DailyPuzzle[] = [
  {
    // Self-play seed 101, game 1439 (dan1 vs dan1).
    moves: [
      112, 97, 113, 111, 69, 96, 99, 81, 66, 94, 95, 125, 139, 65, 141, 127, 84,
      114, 140, 49, 33, 142,
    ],
    solution: [98, 126, 70, 56, 68, 67, 83, 53, 128],
  },
  {
    // Six-dan regression orthogonal-free-3-2.
    moves: [
      112, 111, 128, 97, 83, 96, 98, 113, 81, 84, 114, 95, 100, 142, 86, 72,
      130, 82, 131, 93, 94, 127,
    ],
    solution: [146, 162, 101, 116, 99, 102, 115, 67, 147],
  },
  {
    // Six-dan repair comparison orthogonal-restricted-3-2.
    moves: [112, 111, 128, 97, 83, 125, 114, 140, 115, 143, 99, 131, 84, 153],
    solution: [139, 129, 113, 116, 98, 68, 70, 56, 126],
    defense: true,
  },
  {
    // Self-play seed 101, game 310 (first vs hard).
    moves: [
      112, 97, 96, 80, 144, 128, 111, 113, 81, 126, 110, 109, 124, 82, 66, 51,
      138, 152, 67, 65, 53, 39, 68, 69, 23, 38, 93, 143, 158,
    ],
    solution: [83, 98, 41, 55, 40, 37, 42],
  },
  {
    // Six-dan regression orthogonal-restricted-3-2.
    moves: [
      112, 111, 128, 97, 83, 143, 84, 98, 86, 85, 114, 100, 99, 129, 54, 69,
      115, 131, 144, 96,
    ],
    solution: [116, 113, 118, 117, 102, 70, 130, 88, 158],
  },
  {
    // Six-dan repair comparison diagonal-free-3-1.
    moves: [
      112, 128, 111, 98, 127, 82, 142, 97, 157, 172, 110, 113, 143, 83, 68, 95,
      94, 158, 141, 96,
    ],
    solution: [99, 140, 109, 108, 125, 93, 173],
    defense: true,
  },
  {
    // Self-play seed 101, game 415 (dan1 vs dan1).
    moves: [
      112, 96, 98, 126, 81, 110, 84, 82, 68, 70, 83, 113, 116, 100, 85, 86, 114,
      38, 54, 69, 99, 158, 142, 129, 67, 115, 124, 101, 87,
    ],
    solution: [143, 157, 128, 173, 127, 125, 130],
  },
  {
    // Six-dan regression cross-restricted-3-2.
    moves: [
      112, 113, 97, 127, 126, 128, 98, 84, 99, 100, 67, 114, 142, 85, 83, 115,
      154, 140, 95, 96, 52, 82, 51,
    ],
    solution: [35, 70, 116, 117, 132, 68, 148],
    defense: true,
  },
  {
    // Six-dan regression orthogonal-restricted-3-1.
    moves: [
      112, 111, 128, 97, 83, 125, 114, 140, 144, 160, 99, 153, 139, 159, 84,
      129,
    ],
    solution: [80, 96, 82, 81, 86, 85, 100, 72, 142],
  },
  {
    // Self-play seed 101, game 876 (normal vs dan1).
    moves: [
      112, 113, 97, 127, 85, 155, 141, 128, 98, 126, 125, 173, 143, 142, 129,
      158, 174, 100, 114, 159, 157, 115, 171, 185, 109, 93, 94, 187, 145,
    ],
    solution: [215, 201, 170, 200, 184, 156, 186, 183, 188],
  },
  {
    // Self-play seed 101, game 655 (dan1 vs dan1).
    moves: [
      112, 113, 127, 82, 142, 97, 129, 81, 65, 80, 83, 52, 126, 78, 79, 130, 67,
      66, 125, 128, 157, 172, 124,
    ],
    solution: [123, 94, 98, 114, 158, 143, 144, 116, 186],
    defense: true,
  },
  {
    // Six-dan regression diagonal-free-3-2.
    moves: [
      112, 128, 111, 142, 126, 140, 125, 113, 124, 122, 127, 123, 139, 153, 109,
      94, 169, 154, 110, 108,
    ],
    solution: [97, 83, 82, 67, 96, 68, 138],
  },
  {
    // Six-dan regression orthogonal-restricted-10-1.
    moves: [
      112, 111, 128, 97, 83, 127, 95, 125, 80, 96, 81, 82, 68, 109, 65, 139,
      153, 110,
    ],
    solution: [98, 113, 53, 38, 67, 39, 66, 64, 69],
  },
  {
    // Self-play seed 101, game 263 (dan1 vs hard).
    moves: [
      112, 111, 97, 127, 95, 96, 67, 82, 81, 109, 113, 65, 68, 53, 69, 70, 98,
      128, 126, 140, 100, 129, 84, 130,
    ],
    solution: [131, 52, 99, 101, 54, 39, 114],
    defense: true,
  },
  {
    // Six-dan release comparison spread-free-10-1.
    moves: [
      112, 96, 111, 95, 127, 97, 98, 110, 113, 125, 140, 94, 93, 80, 65, 126,
      142, 124, 114, 115, 157,
    ],
    solution: [172, 82, 122, 123, 108, 66, 136],
    defense: true,
  },
  {
    // Six-dan regression spread-restricted-5-1.
    moves: [
      112, 96, 111, 95, 127, 97, 98, 110, 113, 82, 68, 53, 126, 93, 94, 124,
    ],
    solution: [138, 84, 128, 83, 129, 125, 130],
    defense: true,
  },
];
