import {
  bits,
  count,
  type GameStorage,
  millis,
  positions,
  record,
} from "../../platform/storage/validation.ts";

import { modes, validSpec } from "./rules.ts";
export const storage: GameStorage = {
  records: (v) =>
    record(v) &&
    Object.entries(v).every(([k, time]) => {
      const [size, total] = k.split("-").map(Number);
      return (
        k === size + "-" + total &&
        validSpec(size, total) &&
        count(time) &&
        time > 0
      );
    }),
  run(d, mode) {
    const spec =
      mode === "custom" ? d.custom : modes[mode as keyof typeof modes];
    if (
      !record(spec) ||
      !count(spec.size) ||
      !count(spec.total) ||
      !validSpec(spec.size, spec.total)
    )
      return false;
    const size = spec.size ** 2,
      total = spec.total;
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
