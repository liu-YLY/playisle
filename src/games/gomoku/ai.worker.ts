import { expertMove } from "./expert";
import { choose } from "./rules";
self.onmessage = ({
  data,
}: MessageEvent<{
  moves: number[];
  mode: string;
  second: boolean;
  restricted: boolean;
}>) => {
  const { moves, mode, second, restricted } = data;
  self.postMessage(
    mode === "dan4"
      ? expertMove(moves, restricted)
      : choose(moves, mode, second, restricted),
  );
};
