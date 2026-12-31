// 双 32 位位棋盘工具：低 32 位存第 0~3 行，高 32 位存第 4~7 行。
// 格子下标 at = row * 8 + col；at < 32 在 lo 的第 at 位，否则在 hi 的第 at-32 位。
// 约定：mine/opp 分别代表当前行棋方与对方；返回的棋子集合沿用调用方传入的位。

// 列掩码：移位后落在第 0 列 / 第 7 列的位是回绕，需要清除
const NOT_COL0 = 0xfefefefe;
const NOT_COL7 = 0x7f7f7f7f;

// 8 个方向：右 +1、右下 +9、下 +8、左下 +7、左 -1、左上 -9、上 -8、右上 -7
const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, NOT_COL0],
  [9, NOT_COL0],
  [8, 0],
  [7, NOT_COL7],
  [-1, NOT_COL7],
  [-9, NOT_COL7],
  [-8, 0],
  [-7, NOT_COL0],
];

let slo = 0;
let shi = 0;
function shift(d: number, mask: number, lo: number, hi: number) {
  if (d > 0) {
    slo = lo << d;
    shi = (hi << d) | (lo >>> (32 - d));
  } else {
    const k = -d;
    slo = (lo >>> k) | (hi << (32 - k));
    shi = hi >>> k;
  }
  if (mask) {
    slo &= mask;
    shi &= mask;
  }
}

export function popcount(x: number) {
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

// 合法落点输出（避免每次返回数组分配）
export const gen = { lo: 0, hi: 0 };
export function legalMoves(ml: number, mh: number, ol: number, oh: number) {
  const el = ~(ml | ol);
  const eh = ~(mh | oh);
  let movesLo = 0;
  let movesHi = 0;
  for (let i = 0; i < 8; i++) {
    const d = DIRS[i][0];
    const mask = DIRS[i][1];
    shift(d, mask, ml, mh);
    let tlo = slo & ol;
    let thi = shi & oh;
    if (!(tlo | thi)) continue;
    // 最多 6 个对方棋子连成一线（8 格行里首尾各占一格）
    for (let k = 0; k < 5; k++) {
      shift(d, mask, tlo, thi);
      const nlo = slo & ol;
      const nhi = shi & oh;
      if (!(nlo | nhi)) break;
      tlo |= nlo;
      thi |= nhi;
    }
    shift(d, mask, tlo, thi);
    movesLo |= slo & el;
    movesHi |= shi & eh;
  }
  gen.lo = movesLo;
  gen.hi = movesHi;
}

// 在 at 落子后的翻转集合输出
export const flip = { lo: 0, hi: 0 };
export function flipsFor(
  ml: number,
  mh: number,
  ol: number,
  oh: number,
  at: number,
) {
  const bitLo = at < 32 ? 1 << at : 0;
  const bitHi = at < 32 ? 0 : 1 << (at - 32);
  let fl = 0;
  let fh = 0;
  for (let i = 0; i < 8; i++) {
    const d = DIRS[i][0];
    const mask = DIRS[i][1];
    let lo = bitLo;
    let hi = bitHi;
    let clo = 0;
    let chi = 0;
    for (let step = 0; step < 7; step++) {
      shift(d, mask, lo, hi);
      lo = slo;
      hi = shi;
      if (!(lo | hi)) break;
      if (lo & ol || hi & oh) {
        if (lo & ol) clo |= lo;
        if (hi & oh) chi |= hi;
        continue;
      }
      if (lo & ml || hi & mh) {
        fl |= clo;
        fh |= chi;
      }
      break;
    }
  }
  flip.lo = fl;
  flip.hi = fh;
}

// 8 邻域扩张（用于前沿子统计）
export const adj = { lo: 0, hi: 0 };
export function neighborMask(lo: number, hi: number) {
  let al = 0;
  let ah = 0;
  for (let i = 0; i < 8; i++) {
    shift(DIRS[i][0], DIRS[i][1], lo, hi);
    al |= slo;
    ah |= shi;
  }
  adj.lo = al;
  adj.hi = ah;
}

// 四边稳定子查表：索引 = (黑 8 位边 | 白 8 位边 << 8)，值 = 黑稳定子数 - 白稳定子数
// 与旧实现逐位一致（左端从第 1 格数到第 6 格，右端从第 6 格回数到 left）。
const STABLE = new Int8Array(1 << 16);
(function buildStable() {
  const vals = new Int8Array(8);
  for (let code = 0; code < 6561; code++) {
    let x = code;
    let bByte = 0;
    let wByte = 0;
    for (let c = 0; c < 8; c++) {
      const digit = x % 3;
      x = (x / 3) | 0;
      if (digit === 1) {
        vals[c] = 1;
        bByte |= 1 << c;
      } else if (digit === 2) {
        vals[c] = -1;
        wByte |= 1 << c;
      } else vals[c] = 0;
    }
    let stable = 0;
    const first = vals[0];
    const last = vals[7];
    let left = 1;
    let right = 6;
    while (first && left < 7 && vals[left] === first) {
      stable += first;
      left++;
    }
    while (last && right >= left && vals[right] === last) {
      stable += last;
      right--;
    }
    STABLE[(bByte << 8) | wByte] = stable;
  }
})();

function bitAt(lo: number, hi: number, at: number) {
  return at < 32 ? (lo >>> at) & 1 : (hi >>> (at - 32)) & 1;
}

export function stableEdges(bl: number, bh: number, wl: number, wh: number) {
  const b0 = bl & 0xff;
  const w0 = wl & 0xff;
  const b7 = (bh >>> 24) & 0xff;
  const w7 = (wh >>> 24) & 0xff;
  let bc0 = 0;
  let wc0 = 0;
  let bc7 = 0;
  let wc7 = 0;
  for (let r = 0; r < 8; r++) {
    const at0 = r * 8;
    if (bitAt(bl, bh, at0)) bc0 |= 1 << r;
    else if (bitAt(wl, wh, at0)) wc0 |= 1 << r;
    const at7 = at0 + 7;
    if (bitAt(bl, bh, at7)) bc7 |= 1 << r;
    else if (bitAt(wl, wh, at7)) wc7 |= 1 << r;
  }
  return (
    STABLE[(b0 << 8) | w0] +
    STABLE[(bc0 << 8) | wc0] +
    STABLE[(bc7 << 8) | wc7] +
    STABLE[(b7 << 8) | w7]
  );
}
