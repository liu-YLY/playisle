import { hasShortcutModifier } from "../../shared/input/keyboard";
import { $, key, read, tone } from "../../shared/ui/base";
import { modeBar, selectMode } from "../../shared/ui/modes";
import { page } from "../../shared/ui/game";
import {
  blast,
  center,
  fresh,
  limit,
  origin,
  type Run,
  settle,
  targets,
  trace,
} from "./rules";
import "./style.css";
const mode = selectMode("bubbles"),
  stage = targets[mode];
const saved = read<Run | null>(key("bubbles", "run", mode), null);
let r = saved ?? fresh(mode),
  angle = 0,
  frame = 0,
  drag: number | undefined,
  flight: ReturnType<typeof trace> | undefined,
  cursor = 0;
const ui = page(
  "bubbles",
  "",
  "点击或拖动瞄准，松开发射。也可用左右键调整、空格发射。可借两壁反弹。连成至少三个同色泡泡，每个 10 分，连续消除按连击倍数加分，悬空掉落每个 20 分。每 6 发下降一行，越过虚线结束，清空即胜。目标关卡还可在限定发数内达标获胜，每第 5 发是爆破球，消除落点周围一圈。可切换瞄准线。",
  () => {
    flight = undefined;
    r = fresh(mode);
    angle = 0;
    render();
  },
  {
    mode,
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
modeBar("bubbles", mode, ui.board);
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="bubbleTools"><strong id="goal"></strong><button id="guide" aria-pressed="true">瞄准线开</button></div>',
);
let guide = true;
$("#guide").onclick = () => {
  guide = !guide;
  $("#guide").textContent = guide ? "瞄准线开" : "瞄准线关";
  $("#guide").setAttribute("aria-pressed", String(guide));
  paint();
  canvas.focus({ preventScroll: true });
};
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
function projectile(point: typeof origin, next = false) {
  if (!blast(r, mode, next)) {
    orb(point, next ? r.next : r.current);
    return;
  }
  dot(point.x, point.y, 16, "#ff9b37");
  dot(point.x, point.y, 13, "#292345");
  ctx.fillStyle = "#ffdd51";
  ctx.fillText("✹", point.x, point.y + 1);
}
function paint(ended = false) {
  ctx.clearRect(0, 0, 320, 442);
  ctx.fillStyle = "#ff8a96";
  for (let x = 0; x < 320; x += 12) ctx.fillRect(x, limit, 7, 2);
  r.grid.forEach((c, i) => {
    if (c) orb(center(r, i), c);
  });
  dot(160, 405, 25, "#19172f");
  dot(160, 405, 22, "#f9f1cf");
  if (ended) return;
  if (flight) projectile(flight.path[cursor]);
  else {
    if (guide) {
      const { path, spot } = trace(r, angle);
      for (let i = 10; i < path.length; i += 4)
        dot(path[i].x, path[i].y, 1.9, "#fffef5bf");
      const pt = center(r, spot);
      dot(
        pt.x,
        pt.y,
        14,
        (blast(r, mode) ? "#ffab39" : colors[r.current]) + "77",
      );
    }
    projectile(origin);
  }
  ctx.font = "bold 12px system-ui";
  ctx.fillStyle = "#fff9ec";
  ctx.fillText("下一颗", 47, 382);
  ctx.fillText("下降倒计时", 265, 382);
  ctx.font = "bold 22px system-ui";
  ctx.fillText(String(6 - (r.shots % 6)), 265, 408);
  ctx.font = "bold 12px system-ui";
  projectile({ x: 47, y: 408 }, true);
}
function render() {
  $("#goal").textContent = stage
    ? "目标 " + stage.score + " 分 · 余 " + (stage.shots - r.shots) + " 发"
    : "经典 · 清空泡泡";
  ui.update(r.score, r.shots ? r : null, r.score > 0);
  $("#tip").textContent = blast(r, mode)
    ? "✹ 爆破球 · 消除落点周围一圈"
    : r.combo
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
    const result = settle(r, flight.spot, mode);
    flight = undefined;
    tone(result === "play" ? (r.combo ? "clear" : "place") : result, r.combo);
    if (result === "play") render();
    else {
      ui.update(r.score, null, true);
      if (stage)
        $("#goal").textContent =
          "目标 " + stage.score + " 分 · 已发 " + r.shots + " 颗";
      paint(true);
      ui.end(
        result === "win"
          ? stage
            ? "挑战成功！"
            : "清空啦！"
          : stage && r.shots >= stage.shots
            ? "发数用完了"
            : "泡泡越线了",
        r.shots + " 发 · " + r.score + " 分",
        result === "win" ? stage?.next : undefined,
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
  if (
    e.target instanceof HTMLSelectElement ||
    ui.blocked() ||
    flight ||
    hasShortcutModifier(e)
  )
    return;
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
