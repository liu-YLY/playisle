export function better(
  steps: number,
  ms: number,
  best: number,
  bestMs: number,
) {
  return !best || steps < best || (steps === best && ms < bestMs);
}
