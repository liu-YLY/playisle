import { bonus, type Stage, stages } from "./stages.ts";
export const width = 400,
  height = 440,
  radius = 7,
  barWidth = 84,
  barY = 399,
  step = 1 / 120;
export const bricks = Array.from({ length: 40 }, (_, i) => ({
  x: 11 + 48 * (i % 8),
  y: 32 + 25 * Math.floor(i / 8),
  w: 42,
  h: 18,
}));
export function fresh(level = -1) {
  const grid = stages[level];
  const stage: Stage | undefined = grid
    ? { level, armor: grid.map((n) => n === 2), slow: 0, wide: 0 }
    : undefined;
  return {
    bar: 200,
    x: 200,
    y: barY - radius - 1,
    vx: 125,
    vy: -248,
    lives: 3,
    active: false,
    remaining: grid ? grid.map(Boolean) : bricks.map(() => true),
    stage,
    score: 0,
  };
}
export type Round = ReturnType<typeof fresh>;
export function span(s: Round) {
  return s.stage?.wide ? 128 : barWidth;
}
export function paddle(s: Round, x: number) {
  s.bar = Math.max(span(s) / 2, Math.min(width - span(s) / 2, x));
  if (!s.active) s.x = s.bar;
}
// At the maximum speed each physics step covers less than half a ball radius.
export function tick(s: Round) {
  if (!s.active) return;
  const ox = s.x,
    oy = s.y;
  const dt = s.stage?.slow ? step * 0.68 : step;
  if (s.stage?.wide) s.stage.wide--;
  if (s.stage?.slow) s.stage.slow--;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.x < radius || s.x > width - radius) {
    s.vx *= -1;
    s.x = Math.max(radius, Math.min(width - radius, s.x));
  }
  if (s.y < radius) {
    s.y = radius;
    s.vy = Math.abs(s.vy);
  }
  if (
    s.vy > 0 &&
    oy + radius <= barY &&
    s.y + radius >= barY &&
    Math.abs(s.x - s.bar) <= span(s) / 2 + radius
  ) {
    const offset = Math.max(-1, Math.min(1, (s.x - s.bar) / (span(s) / 2)));
    const speed = Math.min(380, 280 + s.score * 0.25);
    s.y = barY - radius;
    const angle =
      Math.abs(offset) < 0.12 ? Math.sign(s.vx) * 0.14 : offset * 1.1;
    s.vx = speed * Math.sin(angle);
    s.vy = -speed * Math.cos(angle);
    return "bounce";
  }
  if (s.y > height + radius) {
    s.active = false;
    s.lives--;
    if (s.stage) s.stage.wide = s.stage.slow = 0;
    s.x = s.bar;
    s.y = barY - radius - 1;
    s.vx = 125;
    s.vy = -248;
    return s.lives ? "miss" : "loss";
  }
  for (let i = 0; i < bricks.length; i++) {
    if (!s.remaining[i]) continue;
    const { x, y, w, h } = bricks[i];
    if (
      s.x < x - radius ||
      s.x > x + w + radius ||
      s.y < y - radius ||
      s.y > y + h + radius
    )
      continue;
    if (oy <= y - radius || oy >= y + h + radius) {
      s.vy *= -1;
      s.y = oy;
    } else if (ox <= x - radius || ox >= x + w + radius) {
      s.vx *= -1;
      s.x = ox;
    } else continue;
    if (s.stage?.armor[i]) {
      s.stage.armor[i] = false;
      return "crack";
    }
    if (s.stage) {
      const item = bonus(i);
      if (item) {
        s.stage[item] = 1200;
        paddle(s, s.bar);
      }
    }
    s.remaining[i] = false;
    s.score += 10;
    if (!s.remaining.includes(true)) {
      s.active = false;
      return "win";
    }
    return "brick";
  }
}
