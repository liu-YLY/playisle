import { analyze, analyzeMove, type GomokuCandidate } from "./analysis.ts";
import { estimate } from "./odds.ts";
import { cells, forbidden, line, side } from "./rules.ts";

const coordinate = (at: number) =>
  String.fromCharCode(65 + (at % side)) + (1 + Math.floor(at / side));

function winningPoints(grid: number[], stone: number, restricted: boolean) {
  return grid.flatMap((value, at) => {
    if (value) return [];
    grid[at] = stone;
    const wins = line(grid, at);
    grid[at] = 0;
    return wins && (stone !== 1 || !restricted || !forbidden(grid, at))
      ? [coordinate(at)]
      : [];
  });
}

export function reviewPosition(
  moves: number[],
  restricted: boolean,
  actual?: number,
) {
  const ranked = analyze(moves, restricted);
  function detail(candidate: GomokuCandidate) {
    const { p, reason, score } = candidate;
    const label = coordinate(p);
    const grid = cells([...moves, p]);
    const stone = 1 + (moves.length % 2);
    let explanation: string;
    switch (reason) {
      case "win":
        explanation = "落子即成五";
        break;
      case "block":
        explanation = "挡住对手在 " + label + " 的成五点";
        break;
      case "fork":
      case "threat":
        explanation =
          "落子后可在 " +
          winningPoints(grid, stone, restricted).join("、") +
          " 成五";
        break;
      case "loss":
        explanation =
          "对手下一手可在 " +
          winningPoints(grid, 3 - stone, restricted).join("、") +
          " 成五";
        break;
      case "draw":
        explanation = "对手无合法落点，本局和棋";
        break;
      case "defend":
        explanation = "占住对手可成四的位置";
        break;
      case "shape":
        explanation = "按后续攻防评分，无一步成五威胁";
        break;
    }
    return {
      at: p,
      label,
      explanation,
      score,
      win: estimate(candidate, moves, restricted)?.win,
    };
  }

  const chosen =
    actual === undefined
      ? undefined
      : (ranked.find(({ p }) => p === actual) ??
        analyzeMove(moves, restricted, actual));
  return {
    candidates: ranked.map(detail),
    actual: chosen && detail(chosen),
  };
}

export type PositionReview = ReturnType<typeof reviewPosition>;
