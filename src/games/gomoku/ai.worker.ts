import { choose } from "./rules";
self.onmessage = ({
  data,
}: MessageEvent<{
  moves: number[];
  mode: string;
  second: boolean;
  restricted: boolean;
}>) => {
  self.postMessage(choose(data.moves, data.mode, data.second, data.restricted));
};
