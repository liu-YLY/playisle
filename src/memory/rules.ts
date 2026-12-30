export const layouts: Record<
  string,
  { cols: number; rows: number; group: number; limit?: number }
> = {
  easy: { cols: 4, rows: 3, group: 2 },
  classic: { cols: 4, rows: 4, group: 2 },
  advanced: { cols: 5, rows: 4, group: 2 },
  hard: { cols: 6, rows: 5, group: 2 },
  triple: { cols: 6, rows: 4, group: 3 },
  challenge: { cols: 4, rows: 4, group: 2, limit: 8 },
};
export function deal(mode = "classic") {
  const { cols, rows, group } = layouts[mode];
  const size = cols * rows;
  const deck = Array.from({ length: size }, (_, i) => i % (size / group));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return { deck, matched: [] as number[], attempts: 0, ms: 0 };
}
export function flip(
  state: ReturnType<typeof deal>,
  shown: number[],
  index: number,
  mode = "classic",
) {
  const { group, limit } = layouts[mode];
  if (
    shown.length === group ||
    shown.includes(index) ||
    state.matched.includes(index)
  )
    return "ignore";
  shown.push(index);
  if (shown.length < group) return "first";
  state.attempts++;
  if (!shown.every((i) => state.deck[i] === state.deck[index])) {
    if (limit && state.attempts - state.matched.length / group >= limit)
      return "lost";
    return "miss";
  }
  state.matched.push(...shown);
  shown.length = 0;
  return state.matched.length === state.deck.length ? "won" : "pair";
}
