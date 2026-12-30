import type { MoveTask } from "../../platform/computer-turn";
import type { ExpertUpdate, Request } from "./ai.worker";
import type { ExpertIteration } from "./expert";

export function parallelSearch(
  create: () => Worker,
  request: Request,
  count: number,
  budgetMs: number,
): MoveTask {
  const workers: Worker[] = [];
  const rounds: ExpertIteration[][] = [];
  let finished = 0;
  const task: MoveTask = {
    onmessage: null,
    onerror: null,
    terminate() {
      clearTimeout(timer);
      for (const worker of workers) worker.terminate();
    },
  };
  function complete() {
    // The strongest result at the deepest depth that every lane finished.
    const deepestFirst = rounds.slice().reverse();
    const moves =
      deepestFirst.find((entries) => entries?.length === count) ??
      deepestFirst.find(Boolean);
    const best = moves?.reduce((a, b) => (b.score > a.score ? b : a));
    if (best)
      task.onmessage?.(new MessageEvent("message", { data: best.move }));
  }
  // Use progress already received even if a lane is still delivering its last result.
  const timer = window.setTimeout(complete, budgetMs + 100);
  try {
    for (let index = 0; index < count; index++) {
      const worker = create();
      workers.push(worker);
      worker.onmessage = ({ data }: MessageEvent<ExpertUpdate>) => {
        if ("depth" in data) {
          if (data.forced) {
            task.onmessage?.(new MessageEvent("message", { data: data.move }));
            return;
          }
          (rounds[data.depth] ??= []).push(data);
        } else {
          // An opening or a forced reply can be returned without a search.
          if (!rounds.length && data.move >= 0) {
            task.onmessage?.(new MessageEvent("message", { data: data.move }));
            return;
          }
          if (++finished === count) complete();
        }
      };
      worker.onerror = (event) => {
        event.preventDefault();
        if (++finished === count) complete();
      };
      worker.postMessage({ ...request, lane: { index, count } });
    }
  } catch (error) {
    task.terminate();
    throw error;
  }
  return task;
}
