import { type ExpertIteration, expertMove } from "./expert";
import { choose } from "./rules";

export type Request = {
  moves: number[];
  mode: string;
  second: boolean;
  restricted: boolean;
  budgetMs?: number;
  lane?: { index: number; count: number };
};

export type ExpertUpdate = ExpertIteration | { move: number };

self.onmessage = ({ data }: MessageEvent<Request>) => {
  const { moves, mode, second, restricted, budgetMs, lane } = data;
  const tiers = { dan4: 4, dan5: 5, dan6: 6 } as const;
  const tier = tiers[mode as keyof typeof tiers];
  const move = tier
    ? expertMove(moves, restricted, {
        tier,
        budgetMs,
        lane,
        report: lane ? (iteration) => self.postMessage(iteration) : undefined,
      })
    : choose(moves, mode, second, restricted);
  self.postMessage(lane ? { move } : move);
};
