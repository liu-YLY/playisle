import { analyze } from "./analysis";

self.onmessage = ({
  data,
}: MessageEvent<{ cells: number[]; player: 1 | 2 }>) => {
  self.postMessage({ candidates: analyze(data.cells, data.player) });
};
