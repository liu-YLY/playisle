import type { State } from "./rules";
const plane = new Path2D(
  "M0 -21 Q7 -18 6 -6 L22 5 V10 L6 7 L4 14 L10 19 V22 L0 20 L-10 22 V19 L-4 14 L-6 7 L-22 10 V5 L-6 -6 Q-7 -18 0 -21Z",
);
export function draw(c: CanvasRenderingContext2D, s: State) {
  const oval = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  };
  const sea = c.createLinearGradient(0, 0, 0, 500);
  sea.addColorStop(0, "#47d9cf");
  sea.addColorStop(1, "#2387cf");
  c.fillStyle = sea;
  c.fillRect(0, 0, 360, 500);
  for (let i = 0; i < 55; i++) {
    const x = (i * 83) % 360,
      y = ((s.time * 0.7 + i * 149) % 560) - 30;
    oval(x, y, 7, 1, "#ffffff50");
    oval(x + 6, y + 4, 3, 1, "#ffffff55");
  }
  for (let i = 0; i < 3; i++) {
    const x = [35, 307, 65][i],
      y = ((s.time * 0.48 + 205 * i + 172) % 695) - 90;
    for (const [r, col] of [
      [52, "#6df6df"],
      [43, "#ffe495"],
      [34, "#66cf71"],
    ] as const) {
      oval(x, y, r, r * 0.83, col);
      oval(x + 23, y + 20, r * 0.55, r * 0.6, col);
    }
    for (let j = -1; j < 2; j++) {
      oval(x + 14 * j, y + 7 * j, 11, 14, "#209579");
      oval(x + 14 * j, y + 7 * j - 5, 10, 11, "#96e764");
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = [-2, 312, 87, 369][i],
      y = ((i * 155 + s.time * 0.94 + 89) % 630) - 60;
    c.globalAlpha = 0.62;
    oval(x, y, 48, 11, "white");
    oval(x - 14, y - 10, 21, 17, "white");
    oval(x + 13, y - 6, 17, 12, "white");
    c.globalAlpha = 1;
  }
  function craft(x: number, y: number, col: string, k: number) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.lineJoin = "round";
    c.lineWidth = 2.3;
    c.strokeStyle = "#252340";
    c.fillStyle = col;
    c.fill(plane);
    c.stroke(plane);
    oval(0, -3, 5, 9, "#252340");
    oval(0, -5, 3.4, 5, "#85e8fc");
    c.fillStyle = "#fff7d9";
    for (const a of [-15, 12]) c.fillRect(a, 3, 3, 5);
    c.restore();
  }
  for (const e of s.enemies) {
    craft(
      e.x,
      e.y,
      e.boss ? "#9f63ed" : e.curve ? "#ff9351" : "#fa5374",
      e.boss ? -2.1 : -0.78,
    );
    if (e.boss) {
      c.fillStyle = "#302142";
      c.fillRect(53, 15, 254, 10);
      c.fillStyle = "#ff6587";
      c.fillRect(55, 17, (250 * e.hp) / 65, 6);
    }
  }
  for (const b of s.shots) {
    oval(b.x, b.y, 3, 7, "#164759");
    oval(b.x, b.y, 2, 6, "#fff985");
  }
  for (const b of s.fire) {
    oval(b.x, b.y, 6, 6, "#5c203a");
    oval(b.x, b.y, 4.7, 4.7, "#ff3562");
    oval(b.x, b.y, 2, 2, "white");
  }
  for (const i of s.items) {
    oval(i.x, i.y, 15, 15, "#242039");
    oval(i.x, i.y, 13, 13, i.shield ? "#a7fdff" : "#ffe46c");
    c.fillStyle = "#242039";
    c.font = "bold 15px sans-serif";
    c.textAlign = "center";
    c.fillText(i.shield ? "盾" : "火", i.x, i.y + 5);
  }
  if (s.shield) {
    oval(s.x, s.y, 32, 32, "#ffffff55");
    c.strokeStyle = "#d7ffff";
    c.lineWidth = 3;
    c.stroke();
  }
  if (s.immune && s.time % 12 >= 7) c.globalAlpha = 0.45;
  oval(s.x, s.y + 24, 4, 9 + (s.time % 4), "#ff8946");
  oval(s.x, s.y + 22, 2, 7, "#fff6a1");
  craft(s.x, s.y, "#ffdb4f", 1);
  c.globalAlpha = 1;
}
