// Derive deterministic keys for each (point, stone) pair.
export function createZobristKeys(length: number) {
  const zobrist1 = new Uint32Array(length);
  const zobrist2 = new Uint32Array(length);
  let seed = 0x9e3779b9;
  const next = () => {
    seed ^= seed << 13;
    seed |= 0;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    // Consecutive xorshift states are linearly related under XOR.
    // Mix the output so a collision in one key does not imply another.
    let value = seed;
    value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
    value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
    return (value ^ (value >>> 16)) >>> 0;
  };
  for (let i = 0; i < length; i++) {
    zobrist1[i] = next();
    zobrist2[i] = next();
  }
  return { zobrist1, zobrist2 };
}
