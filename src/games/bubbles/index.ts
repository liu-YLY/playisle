import { hasShortcutModifier } from "../../shared/input/keyboard";
import { $, key, read, tone } from "../../shared/ui/base";
import { page } from "../../shared/ui/game";
import { center, fresh, limit, origin, type Run, settle, trace } from "./rules";
import "./style.css";
const saved = read<Run | null>(key("bubbles", "run"), null);
let r = saved ?? fresh(),
  angle = 0,
  frame = 0,
  drag: number | undefined,
  flight: ReturnType<typeof trace> | undefined,
  cursor = 0;
const ui = page(
  "bubbles",
  "",
  "点击或拖动瞄准，松开发射。也可用左右键调整、空格发射。可借两壁反弹。连成至少三个同色泡泡，每个 10 分，连续消除按连击倍数加分，悬空掉落每个 20 分。每 6 发下降一行，越过虚线结束，清空即胜。",
  () => {
    flight = undefined;
    r = fresh();
    angle = 0;
    render();
  },
  {
    suspend() {
      drag = undefined;
      cancelAnimationFrame(frame);
    },
    resume() {
      canvas.focus({ preventScroll: true });
      if (flight) {
        cancelAnimationFrame(frame);
        animate();
      }
    },
  },
);
ui.board.innerHTML =
  '<canvas tabindex="0" aria-label="拖动瞄准，松开发射" width="640" height="884"></canvas>';
const canvas = $<HTMLCanvasElement>("canvas"),
  ctx = canvas.getContext("2d")!;
ctx.scale(2, 2);
ctx.textAlign = "center";
ctx.textBaseline = "middle";
const colors = ["", "#ff7586", "#5ce3b5", "#ffdd51", "#79c8ff", "#c5a0ff"];
function dot(x: number, y: number, size: number, fill: string) {
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function orb({ x, y }: typeof origin, c: number) {
  dot(x, y, 15.8, "#251d43");
  dot(x, y, 14.2, colors[c]);
  dot(x - 5, y - 7, 3, "#ffffffa0");
  ctx.font = "bold 13px system-ui";
  ctx.fillStyle = "#322343";
  ctx.fillText(["", "♥", "◆", "★", "●", "▲"][c], x, y + 1);
}
function paint() {
  ctx.clearRect(0, 0, 320, 442);
  ctx.fillStyle = "#ff8a96";
  for (let x = 0; x < 320; x += 12) ctx.fillRect(x, limit, 7, 2);
  r.grid.forEach((c, i) => {
    if (c) orb(center(r, i), c);
  });
  dot(160, 405, 25, "#19172f");
  dot(160, 405, 22, "#f9f1cf");
  if (flight) orb(flight.path[cursor], r.current);
  else {
    const { path, spot } = trace(r, angle);
    for (let i = 10; i < path.length; i += 4)
      dot(path[i].x, path[i].y, 1.9, "#fffef5bf");
    const pt = center(r, spot);
    dot(pt.x, pt.y, 14, colors[r.current] + "77");
    orb(origin, r.current);
  }
  ctx.font = "bold 12px system-ui";
  ctx.fillStyle = "#fff9ec";
  ctx.fillText("下一颗", 47, 382);
  ctx.fillText("下降倒计时", 265, 382);
  ctx.font = "bold 22px system-ui";
  ctx.fillText(String(6 - (r.shots % 6)), 265, 408);
  orb({ x: 47, y: 408 }, r.next);
}
function render() {
  ui.update(r.score, r.shots ? r : null, r.score > 0);
  $("#tip").textContent = r.combo
    ? "连续消除 × " + r.combo + " · 第 " + r.shots + " 发"
    : "拖动瞄准，松开发射 · 三颗同色即可消除";
  paint();
}
function animate() {
  let start: number | undefined;
  const from = cursor;
  function tick(now: number) {
    start ??= now;
    if (!flight) return;
    cursor = Math.min(
      flight.path.length - 1,
      from + Math.floor((now - start) * 0.36),
    );
    paint();
    if (cursor < flight.path.length - 1) {
      frame = requestAnimationFrame(tick);
      return;
    }
    const result = settle(r, flight.spot);
    flight = undefined;
    tone(!!r.combo);
    if (result === "play") render();
    else {
      ui.update(r.score, null, true);
      ui.end(
        result === "win" ? "清空啦！" : "泡泡越线了",
        r.shots + " 发 · " + r.score + " 分",
      );
    }
  }
  frame = requestAnimationFrame(tick);
}
function fire() {
  if (ui.blocked() || flight) return;
  ui.start();
  flight = trace(r, angle);
  cursor = 0;
  animate();
}
function aim(a: number) {
  angle = Math.max(-1.28, Math.min(1.28, a));
  paint();
}
function point(e: PointerEvent) {
  const rect = canvas.getBoundingClientRect();
  aim(
    Math.atan2(
      ((e.clientX - rect.left) * 320) / rect.width - 160,
      Math.max(15, 405 - ((e.clientY - rect.top) * 442) / rect.height),
    ),
  );
}
canvas.onpointerdown = (e) => {
  if (!flight && e.isPrimary && e.button === 0) {
    drag = e.pointerId;
    canvas.setPointerCapture(drag);
    point(e);
  }
};
canvas.onpointermove = (e) => {
  if (!flight && (e.pointerId === drag || e.pointerType === "mouse")) point(e);
};
canvas.onpointercancel = () => {
  drag = undefined;
};
canvas.onpointerup = (e) => {
  if (drag === e.pointerId) {
    drag = undefined;
    point(e);
    fire();
  }
};
window.addEventListener("keydown", (e) => {
  if (ui.blocked() || flight || hasShortcutModifier(e)) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    aim(angle + (e.key === "ArrowLeft" ? -0.04 : 0.04));
  }
  if (
    e.code === "Space" &&
    !(e.target instanceof HTMLButtonElement && e.target.offsetWidth)
  ) {
    e.preventDefault();
    fire();
  }
});
render();
if (saved) ui.resume();
