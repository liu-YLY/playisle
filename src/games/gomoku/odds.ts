import { type GomokuCandidate } from "./analysis.ts";
import data from "./odds-data.json" with { type: "json" };
import { oddsBin } from "./odds-bins.ts";

export function estimate(
  candidate: GomokuCandidate,
  moves: number[],
  restricted: boolean,
) {
  if (candidate.reason === "win") return { win: 100, draw: 0 };
  if (candidate.reason === "loss") return { win: 0, draw: 0 };
  if (candidate.reason === "draw") return { win: 0, draw: 100 };
  const { rates, draws, counts } =
    data.model[Number(restricted) * 2 + (moves.length % 2)];
  const i = oddsBin(candidate.score);
  return counts[i] >= 12 ? { win: rates[i], draw: draws[i] } : undefined;
}
