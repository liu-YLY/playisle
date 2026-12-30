import { analyze } from "./analysis";

self.onmessage = ({
  data,
}: MessageEvent<{ moves: number[]; restricted: boolean }>) => {
  self.postMessage(analyze(data.moves, data.restricted));
};
