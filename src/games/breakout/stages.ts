// A brick's starting durability, in the same 8×5 grid as classic.
export const stages = [
  ["00000000", "01111110", "11111111", "01111110", "00000000"],
  ["10000001", "11000011", "11100111", "11111111", "01111110"],
  ["01111110", "11022011", "10011001", "11000011", "01111110"],
  ["12111121", "01111110", "00122100", "01111110", "12111121"],
  ["11111111", "20111102", "22011022", "20111102", "11111111"],
  ["22222222", "10101010", "11111111", "01010101", "12121212"],
  ["21211212", "12122121", "21011012", "12122121", "21211212"],
  ["22222222", "21122112", "21211212", "21122112", "22222222"],
].map((rows) => rows.join("").split("").map(Number));
export type Stage = {
  level: number;
  armor: boolean[];
  wide: number;
  slow: number;
};
export function bonus(i: number) {
  return i === 10 || i === 28 ? "wide" : i === 13 || i === 35 ? "slow" : null;
}
export function validStage(
  value: unknown,
  remaining: boolean[],
  score: unknown,
) {
  if (!value || typeof value !== "object") return false;
  const { level, armor, wide, slow } = value as Stage;
  if (
    !Number.isInteger(level) ||
    !stages[level] ||
    !Array.isArray(armor) ||
    armor.length !== 40 ||
    ![wide, slow].every((t) => Number.isInteger(t) && t >= 0 && t <= 1200)
  )
    return false;
  const grid = stages[level];
  return (
    grid.every(
      (n, i) =>
        (!remaining[i] || n > 0) &&
        typeof armor[i] === "boolean" &&
        (!armor[i] || (n === 2 && remaining[i])),
    ) && score === grid.filter((n, i) => n && !remaining[i]).length * 10
  );
}
