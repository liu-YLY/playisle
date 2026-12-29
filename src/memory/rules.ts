export function deal() {
  const deck = Array.from({ length: 16 }, (_, i) => i % 8);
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
) {
  if (
    shown.length === 2 ||
    shown.includes(index) ||
    state.matched.includes(index)
  )
    return "ignore";
  shown.push(index);
  if (shown.length === 1) return "first";
  state.attempts++;
  if (state.deck[shown[0]] !== state.deck[index]) return "miss";
  state.matched.push(...shown);
  shown.length = 0;
  return state.matched.length === 16 ? "won" : "pair";
}
