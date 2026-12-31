import { coachPlan } from "./analysis";
import { manifest } from "./manifest";
import { currentOdds, estimate, reviewOdds } from "./odds";
import { reviewPosition } from "./review-position";

export type CoachQuery = {
  moves: number[];
  restricted: boolean;
  strength?: string;
  mode?: string;
  fast?: boolean;
  second?: boolean;
  expertAt?: number;
  review?: true;
  reviewPosition?: true;
  actual?: number;
};

self.onmessage = ({ data }: MessageEvent<CoachQuery>) => {
  const { moves, restricted } = data;
  if (data.review) {
    self.postMessage(reviewOdds(moves, restricted));
    return;
  }
  if (data.reviewPosition) {
    self.postMessage(reviewPosition(moves, restricted, data.actual));
    return;
  }
  const plan = coachPlan(
    moves,
    restricted,
    data.mode ?? "",
    !!data.fast,
    !!data.second,
    data.expertAt,
  );
  const ranked = plan.candidates;
  const odds = currentOdds(moves, restricted, ranked);
  const top = plan.adapted ? ranked[0] : undefined;
  const strongerEngine =
    plan.engineMode && plan.engineMode !== data.mode
      ? manifest.modes[plan.engineMode as keyof typeof manifest.modes]
      : undefined;
  const engineLabel = strongerEngine
    ? strongerEngine
    : "当前陪练强度（" + (data.strength ?? "") + "）";
  const candidates = ranked.map((candidate) => {
    const adaptedTop = candidate === top;
    return {
      ...candidate,
      estimatedWin: adaptedTop
        ? undefined
        : estimate(candidate, moves, restricted)?.win,
      ...(adaptedTop
        ? {
            note: "按" + engineLabel + "引擎推荐",
          }
        : {}),
    };
  });
  const strengthNote =
    data.strength && data.strength !== "双人"
      ? "当前陪练强度：" + data.strength + "。"
      : "";
  const planNote = plan.fallback
    ? data.mode === "dan6"
      ? "六段引擎未返回推荐，已按三级策略给出第一推荐。"
      : "高强度推荐超时，已按三级策略给出第一推荐。"
    : plan.adapted
      ? "第一推荐按" +
        (strongerEngine ?? "当前陪练强度") +
        "引擎计算。其余候选与参考胜率按双方三级策略估计。"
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
