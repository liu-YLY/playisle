import { coachCandidates } from "./analysis";
import { currentOdds, estimate, reviewOdds } from "./odds";

type Query = { moves: number[]; restricted: boolean; review?: true };

self.onmessage = ({ data }: MessageEvent<Query>) => {
  const { moves, restricted } = data;
  if (data.review) {
    self.postMessage(reviewOdds(moves, restricted));
    return;
  }
  const ranked = coachCandidates(moves, restricted);
  const odds = currentOdds(moves, restricted, ranked);
  const candidates = ranked.map((candidate) => ({
    ...candidate,
    estimatedWin: estimate(candidate, moves, restricted)?.win,
  }));
  const note = odds
    ? "双方按三级策略续走。" +
      (moves.length % 2 ? "白" : "黑") +
      "方参考胜率 " +
      odds.win +
      "%，和棋 " +
      odds.draw +
      "%。"
    : candidates.some(({ estimatedWin }) => estimatedWin !== undefined)
      ? "候选参考胜率按双方三级策略续走估计。"
      : "";
  self.postMessage({ candidates, note });
};
