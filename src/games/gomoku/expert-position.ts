import { side } from "./rules.ts";

const axes = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];
// The extra square on each end distinguishes exact five from an overline.
const radius = 5;
const center = 1 << radius;
const raySize = 1 << (2 * radius + 1);
const rayMask = raySize - 1;
const inner = (rayMask >> 1) & ~1;
const lineWindows = [1, 2, 3, 4, 5];
const shapeScores = [0, 2, 13, 65, 280, 0];
const popCount = new Uint8Array(raySize);
const ternary = new Uint32Array(raySize);
for (let i = 1; i < raySize; i++) {
  const bit = i & -i;
  const index = 31 - Math.clz32(bit);
  popCount[i] = 1 + popCount[i ^ bit];
  ternary[i] =
    ternary[i ^ bit] +
    (index === radius ? 0 : 3 ** (index - Number(index > radius)));
}

// Four axis values can be summed without carries between fields.
export const scoreMask = (1 << 16) - 1;
const five = 1 << 16;
const overline = 1 << 19;
const four = 1 << 22;
const blackFour = 1 << 25;
const blackThree = 1 << 28;
const winMask = (five | overline) * 7;
export const isWin = (facts: number) => (facts & winMask) !== 0;
export const hasFour = (facts: number) => (facts & (four * 7)) !== 0;
export const blackAllowed = (facts: number) =>
  !(facts & (overline * 7)) &&
  (!!(facts & (five * 7)) ||
    ((facts & (blackFour * 7)) < blackFour * 2 &&
      (facts & (blackThree * 7)) < blackThree * 2));

const patterns = new Uint32Array(3 ** (radius * 2));

function profile(own: number, blockers: number) {
  const key = ternary[own] + 2 * ternary[blockers];
  const stored = patterns[key];
  if (stored) return stored - 1;

  const placed = own | center;
  let score = 0;
  let wins = 0;
  let restrictedFour = false;
  let restrictedThree = false;
  const threes: number[] = [];
  for (const i of lineWindows) {
    const window = 31 << i;
    if (!(window & blockers)) {
      const count = popCount[window & placed];
      score += shapeScores[count];
      if (count === 4) {
        wins |= window & ~placed;
        if (!(placed & ((1 << (i - 1)) | (1 << (i + 5)))))
          restrictedFour = true;
      }
      if (count === 3) threes.push(window & ~placed);
    }
    if (
      i >= 2 &&
      !((placed | blockers) & ((1 << (i - 1)) | (1 << (i + 4)))) &&
      !((15 << i) & blockers) &&
      popCount[(15 << i) & placed] === 3
    )
      restrictedThree = true;
  }

  if (wins) score += popCount[wins] >= 2 ? 7600 : 2100;
  else {
    const openThree = threes.some((gaps, i) => {
      for (let j = 0; j < i; j++)
        if (gaps !== threes[j] && gaps & threes[j]) return true;
      return false;
    });
    if (openThree) score += 930;
  }

  let span = 1;
  for (let bit = center >> 1; bit & own; bit >>= 1) span++;
  for (let bit = center << 1; bit & own; bit <<= 1) span++;
  const facts =
    score +
    (span === 5 ? five : span > 5 ? overline : 0) +
    (wins ? four : 0) +
    (restrictedFour ? blackFour : restrictedThree ? blackThree : 0);
  patterns[key] = facts + 1;
  return facts;
}

function geometry() {
  const size = side * side;
  const edge = new Uint16Array(size * axes.length);
  const affected = Array.from({ length: size }, () => [] as number[]);
  for (let at = 0; at < size; at++) {
    for (const [axis, [dx, dy]] of axes.entries()) {
      const ray = at * axes.length + axis;
      for (let n = -radius; n <= radius; n++) {
        if (!n) continue;
        const x = (at % side) + n * dx;
        const y = Math.floor(at / side) + n * dy;
        const bit = 1 << (n + radius);
        if (x < 0 || x >= side || y < 0 || y >= side) edge[ray] |= bit;
        else affected[x + side * y].push(ray * raySize + bit);
      }
    }
  }
  return { edge, affected };
}
let boardGeometry: ReturnType<typeof geometry> | undefined;

export function expertPosition(grid: number[]) {
  const { edge, affected } = (boardGeometry ??= geometry());
  const black = new Uint32Array(grid.length);
  const white = new Uint32Array(grid.length);
  const nearby = new Uint8Array(grid.length);
  const stones = [new Uint16Array(edge.length), new Uint16Array(edge.length)];
  const blackRay = new Uint32Array(edge.length);
  const whiteRay = new Uint32Array(edge.length);

  function update(move: number, stone: number, delta: number) {
    const marks = stones[stone - 1];
    for (const update of affected[move]) {
      const ray = update >> (2 * radius + 1);
      const bit = update & rayMask;
      const at = ray >> 2; // Four axes per point.
      marks[ray] ^= bit;
      if (bit & inner) nearby[at] += delta;
      const b = stones[0][ray];
      const w = stones[1][ray];
      const active = (b | w) & inner;
      const nextBlack = active ? profile(b, w | edge[ray]) : 0;
      const nextWhite = active ? profile(w, b | edge[ray]) : 0;
      black[at] += nextBlack - blackRay[ray];
      white[at] += nextWhite - whiteRay[ray];
      blackRay[ray] = nextBlack;
      whiteRay[ray] = nextWhite;
    }
  }

  for (const [at, stone] of grid.entries()) if (stone) update(at, stone, 1);
  return { black, white, nearby, update };
}
