import { analyze } from "./analysis";
import type { Position } from "./rules";

self.onmessage = ({ data }: MessageEvent<Position>) => {
  self.postMessage({ candidates: analyze(data) });
};
