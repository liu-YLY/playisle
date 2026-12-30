import { choose } from "./rules";
self.onmessage = ({
  data,
}: MessageEvent<{ moves: number[]; mode: string }>) => {
  self.postMessage(choose(data.moves, data.mode));
};
