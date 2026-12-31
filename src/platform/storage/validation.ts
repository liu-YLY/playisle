export type Data = Record<string, unknown>;
export type GameStorage = {
  run: (value: Data, mode: string, data: Data) => boolean;
  checkpoints?: (value: unknown, data: Data) => boolean;
  records?: (value: unknown) => boolean;
  stageCount?: number;
  bestTime?: boolean;
};

export const record = (v: unknown): v is Data =>
  typeof v === "object" && v !== null && !Array.isArray(v);
export const bool = (v: unknown) => typeof v === "boolean";
export function validSide(data: Data, mode: string) {
  return (
    data.second === undefined || (mode !== "local" && data.second === true)
  );
}
export const numeric = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
export const count = (v: unknown): v is number =>
  numeric(v) && Number.isSafeInteger(v) && v >= 0;
export const millis = (v: unknown) =>
  numeric(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER;
export const index = (v: unknown, n: number) => count(v) && v < n;
export const positions = (v: unknown, n: number): v is number[] =>
  Array.isArray(v) &&
  v.length <= n &&
  new Set(v).size === v.length &&
  v.every((i) => index(i, n));
export const bits = (v: unknown, n: number): v is boolean[] =>
  Array.isArray(v) && v.length === n && v.every(bool);
