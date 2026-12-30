import {
  bits,
  type GameStorage,
  millis,
  positions,
} from "../../platform/storage/validation.ts";

export const storage: GameStorage = {
  run(d, mode) {
    const [size, total] = mode === "medium" ? [256, 40] : [81, 10];
    const { mines, flags, open } = d;
    return (
      bits(open, size) &&
      bits(flags, size) &&
      positions(mines, size) &&
      (mines.length === total || (!mines.length && !open.some(Boolean))) &&
      !mines.some((n) => open[n]) &&
      !open.some((v, i) => v && flags[i]) &&
      open.filter(Boolean).length < size - total &&
      millis(d.ms)
    );
  },
};
