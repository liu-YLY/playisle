import { choose } from "./rules";
self.onmessage = ({
  data,
}: MessageEvent<{ cells: number[]; mode: string; budgetMs?: number }>) => {
  self.postMessage(choose(data.cells, data.mode, data.budgetMs));
};
