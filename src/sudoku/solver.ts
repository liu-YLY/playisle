// Return the first solution, but keep searching until uniqueness is known.
export function analyze(puzzle: string) {
  const cells = [...puzzle].map(Number),
    used = new Int32Array(27);
  const groups = cells.map((_, i) => [
    Math.floor(i / 9),
    9 + (i % 9),
    18 + Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3),
  ]);
  const options = (i: number) =>
    1022 & ~(used[groups[i][0]] | used[groups[i][1]] | used[groups[i][2]]);
  const mark = (i: number, bit: number) => {
    for (const g of groups[i]) used[g] ^= bit;
  };
  for (let i = 0; i < 81; i++)
    if (cells[i]) {
      const bit = 1 << cells[i];
      if (!(options(i) & bit)) return { solutions: 0, answer: "", branches: 0 };
      mark(i, bit);
    }
  let solutions = 0,
    answer = "",
    branches = 0;
  function visit() {
    let at = -1,
      mask = 0,
      min = 10;
    for (let i = 0; i < 81; i++)
      if (!cells[i]) {
        const bits = options(i);
        if (!bits) return;
        let count = 0;
        for (let b = bits; b; b &= b - 1) count++;
        if (count < min) {
          min = count;
          at = i;
          mask = bits;
          if (count === 1) break;
        }
      }
    if (at === -1) {
      solutions++;
      answer = cells.join("");
      return;
    }
    if (min > 1) branches++;
    while (mask && solutions < 2) {
      const bit = mask & -mask;
      mask -= bit;
      cells[at] = Math.log2(bit);
      mark(at, bit);
      visit();
      mark(at, bit);
      cells[at] = 0;
    }
  }
  visit();
  return { solutions, answer, branches };
}
