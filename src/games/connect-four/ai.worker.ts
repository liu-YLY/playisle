import { choose } from "./rules";
self.onmessage = ({
  data,
}: MessageEvent<{ cells: number[]; mode: string }>) => {
  self.postMessage(choose(data.cells, data.mode));
};
