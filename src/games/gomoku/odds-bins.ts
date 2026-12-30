const cutoffs = [
  -990_000, -4000, -1500, -500, -140, -25, 25, 140, 500, 1500, 4000, 990_000,
];
export const binCount = cutoffs.length + 1;
export function oddsBin(score: number) {
  const index = cutoffs.findIndex((limit) => score < limit);
  return index === -1 ? cutoffs.length : index;
}
