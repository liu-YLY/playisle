import { choose } from "./ai";
import type { Position } from "./rules";
self.onmessage = ({ data }: MessageEvent<{ state: Position; mode: string }>) =>
  self.postMessage(choose(data.state, data.mode));
