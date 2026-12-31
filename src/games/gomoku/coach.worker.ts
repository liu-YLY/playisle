import { coachPlan } from "./analysis";
import { currentOdds, estimate, reviewOdds } from "./odds";

type Query = {
  moves: number[];
  restricted: boolean;
  strength?: string;
  mode?: string;
  fast?: boolean;
  second?: boolean;
  review?: true;
};

self.onmessage = ({ data }: MessageEvent<Query>) => {
  const { moves, restricted } = data;
  if (data.review) {
    self.postMessage(reviewOdds(moves, restricted));
    return;
  }
  const plan = coachPlan(
    moves,
    restricted,
    data.mode ?? "",
    !!data.fast,
    !!data.second,
  );
  const ranked = plan.candidates;
  const odds = currentOdds(moves, restricted, ranked);
  const top = plan.adapted ? ranked[0] : undefined;
  const candidates = ranked.map((candidate) => {
    const adaptedTop = candidate === top;
    return {
      ...candidate,
      estimatedWin: adaptedTop
        ? undefined
        : estimate(candidate, moves, restricted)?.win,
      ...(adaptedTop
        ? {
            note: "按当前陪练强度（" + (data.strength ?? "") + "）引擎推荐",
          }
        : {}),
    };
  });
  const strengthNote =
    data.strength && data.strength !== "双人"
      ? "当前陪练强度：" + data.strength + "。"
      : "";
  const planNote = data.fast
    ? "高强度推荐超时，已按三级策略给出第一推荐。"
    : plan.adapted
      ? "第一推荐按当前陪练强度引擎计算；其余候选与参考胜率按双方三级策略估计。"
      : "";
  const note =
    strengthNote +
    planNote +
    (odds
      ? "双方按三级策略续走。" +
        (moves.length % 2 ? "白" : "黑") +
        "方参考胜率 " +
        odds.win +
        "%，和棋 " +
        odds.draw +
        "%。"
      : candidates.some(({ estimatedWin }) => estimatedWin !== undefined)
        ? "候选参考胜率按双方三级策略续走估计。"
        : "");
  self.postMessage({ candidates, note });
};
