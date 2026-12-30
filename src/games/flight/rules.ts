export const step = 1 / 60;
export type Checkpoint = { wave: number; lives: number; score: number };
type Point = { x: number; y: number };
type Enemy = Point & {
  age: number;
  lane: number;
  hp: number;
  boss: boolean;
  curve: boolean;
};
type Shot = Point & { vx: number; vy: number };
export const fresh = (): Checkpoint => ({ wave: 1, lives: 3, score: 0 });
export function sortie(checkpoint: Checkpoint) {
  return {
    ...checkpoint,
    x: 180,
    y: 375,
    time: 0,
    immune: 90,
    shield: 0,
    power: 0,
    enemies: [] as Enemy[],
    shots: [] as Shot[],
    fire: [] as Shot[],
    items: [] as (Point & { shield: boolean })[],
    done: false,
  };
}
export type State = ReturnType<typeof sortie>;
const near = (a: Point, b: Point, r: number) =>
  Math.hypot(a.x - b.x, a.y - b.y) < r;
export function tick(s: State, dx: number, dy: number) {
  if (s.done) return;
  const speed = 4 / Math.max(1, Math.hypot(dx, dy));
  s.x = Math.min(340, Math.max(20, s.x + dx * speed));
  s.y = Math.min(449, Math.max(52, s.y + dy * speed));
  const frame = s.time++;
  if (s.immune) s.immune--;
  if (s.power) s.power--;
  if (frame % 10 === 0) {
    for (const vx of s.power ? [-0.8, 0, 0.8] : [0])
      s.shots.push({ x: s.x, y: s.y - 14, vx, vy: -7 });
  }
  const interval = 84 - 6 * s.wave;
  if (frame < 1440 && frame % interval === 0) {
    const n = frame / interval,
      lane = 52 + ((n * 101 + s.wave * 51) % 256);
    s.enemies.push({
      x: lane,
      y: -20,
      lane,
      age: 0,
      hp: 2,
      boss: false,
      curve: n % 2 === 1,
    });
  }
  if (frame === 1440 && s.wave === 5)
    s.enemies.push({
      x: 180,
      lane: 180,
      y: -45,
      hp: 65,
      boss: true,
      age: 0,
      curve: true,
    });
  if (frame % 600 === 270)
    s.items.push({
      x: 60 + ((frame + 53 * s.wave) % 240),
      y: -10,
      shield: frame === 270,
    });
  for (const item of s.items) {
    item.y += 1.55;
    if (near(s, item, 31)) {
      if (item.shield) s.shield = 1;
      else s.power = 480;
      item.y = 600;
    }
  }
  s.items = s.items.filter((i) => i.y < 515);
  function hurt() {
    if (s.immune) return;
    if (s.shield) s.shield = 0;
    else s.lives--;
    s.immune = 100;
  }
  for (const e of s.enemies) {
    e.age++;
    e.y = e.boss ? Math.min(85, e.y + 1.5) : e.y + 1.65 + s.wave * 0.18;
    if (e.curve) e.x = e.lane + Math.sin(e.age * 0.025) * (e.boss ? 116 : 42);
    if (
      (e.boss && e.age % 65 === 0) ||
      (!e.boss && e.age === 70 && e.y < s.y)
    ) {
      const aim = Math.atan2(s.y - e.y, s.x - e.x);
      for (const d of e.boss ? [-0.55, -0.28, 0, 0.28, 0.55] : [0])
        s.fire.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(aim + d) * 2.35,
          vy: Math.sin(aim + d) * 2.35,
        });
    }
    for (const b of s.shots)
      if (e.hp > 0 && near(e, b, e.boss ? 40 : 18)) {
        b.y = -100;
        e.hp--;
        if (!e.hp) s.score += e.boss ? 1000 : 100;
      }
    if (e.hp && near(e, s, e.boss ? 44 : 22)) {
      hurt();
      if (!e.boss) e.hp = 0;
    }
  }
  s.enemies = s.enemies.filter((e) => e.hp > 0 && e.y < 525);
  for (const b of [...s.shots, ...s.fire]) {
    b.x += b.vx;
    b.y += b.vy;
  }
  s.shots = s.shots.filter((b) => b.y > 0);
  s.fire = s.fire.filter((b) => {
    if (near(s, b, 13)) {
      hurt();
      return false;
    }
    return b.y < 510 && b.y > 0 && b.x > 0 && b.x < 360;
  });
  if (!s.lives) {
    s.done = true;
    return "loss";
  }
  if (frame >= 1440 && !s.enemies.length) {
    s.done = true;
    return s.wave === 5 ? "win" : "next";
  }
}
