import { page } from "../game";
import { $, read, write, key, tone } from "../base";
import { modeBar, selectMode } from "../modes";
import { cells, line, undo, choose } from "./rules";
import "./style.css";
const id = "gomoku",
  mode = selectMode(id),
  local = mode === "local";
const saved = read<{ moves: number[] } | null>(key(id, "run", mode), null);
const scores = key(id, "results", mode);
const results = read(scores, { win: 0, loss: 0, draw: 0 });
let moves = saved?.moves ?? [],
  finished = false,
  task: number | undefined;
const ui = page(
  id,
  "",
  "六级至一级、初段至四段依次提升，段级只表示本游戏的陪练强度。黑先白后，在 15 × 15 个交叉点上落子。横、竖或斜向连成至少五子即胜，不设禁手。人机模式你执黑，悔棋回到你上一次落子前。双人模式轮流落子，每次撤销一手。",
  reset,
  { mode, suspend: cancel, resume: schedule },
);
modeBar(id, mode, ui.board);
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="players"><b id="black"></b><span id="history"></span><b id="white"></b></div>',
);
ui.board.insertAdjacentHTML(
  "afterend",
  '<div class="gameActions"><button id="undo">悔棋</button><button id="order" aria-pressed="false">显示手数</button></div>',
);
const back = $<HTMLButtonElement>("#undo"),
  order = $("#order");
$("#black").textContent = local ? "黑方" : "你";
$("#white").textContent = local ? "白方" : "电脑";
const dots = Array.from({ length: 225 }, (_, i) => {
  const b = document.createElement("button");
  const x = i % 15,
    y = Math.floor(i / 15);
  if (([3, 11].includes(x) && [3, 11].includes(y)) || i === 112)
    b.className = "star";
  b.onclick = () => put(i, false);
  b.setAttribute("aria-label", `第 ${y + 1} 行第 ${x + 1} 列`);
  ui.board.append(b);
  return b;
});
let worker: Worker | undefined;
function cancel() {
  worker?.terminate();
  worker = undefined;
  clearTimeout(task);
  task = undefined;
}
function reset() {
  cancel();
  finished = false;
  moves = [];
  paint();
  ui.update(0, null, false);
}
function thinking() {
  return !local && moves.length % 2 === 1;
}
function paint(won: number[] = []) {
  const numbers = order.getAttribute("aria-pressed") === "true";
  back.disabled = finished || !moves.length;
  $("#history").textContent = local
    ? `黑胜 ${results.win} · 和 ${results.draw} · 白胜 ${results.loss}`
    : `${results.win} 胜 · ${results.draw} 平 · ${results.loss} 负`;
  $("#tip").textContent = finished
    ? "本局结束"
    : thinking()
      ? "电脑思考中…"
      : local
        ? moves.length % 2
          ? "请白方落子"
          : "请黑方落子"
        : "你执黑棋，点击交叉点落子。";
  ui.board.dataset.turn = moves.length % 2 ? "white" : "black";
  dots.forEach((b, i) => {
    const n = moves.indexOf(i);
    b.disabled = finished || thinking() || n >= 0;
    b.innerHTML =
      n < 0
        ? ""
        : `<span class="${n % 2 ? "white" : "black"} ${n === moves.length - 1 ? "last" : ""} ${won.includes(i) ? "won" : ""}">${numbers ? n + 1 : ""}</span>`;
  });
}
function schedule() {
  if (!thinking() || worker || task !== undefined || finished || ui.blocked())
    return;
  const pending = moves;
  task = window.setTimeout(() => {
    task = undefined;
    if (moves !== pending || ui.blocked()) return;
    if (!mode.startsWith("dan")) {
      put(choose(moves, mode), true);
      return;
    }
    const ai = new Worker(new URL("./ai.worker.ts", import.meta.url), {
      type: "module",
    });
    worker = ai;
    ai.onmessage = ({ data }: MessageEvent<number>) => {
      if (worker !== ai || pending !== moves || ui.blocked()) return;
      cancel();
      put(data, true);
    };
    ai.postMessage({ moves, mode });
  }, 480);
}
function put(p: number, computer: boolean) {
  if (finished || ui.blocked() || computer !== thinking() || moves.includes(p))
    return;
  ui.start();
  moves = [...moves, p];
  const won = line(cells(moves), p);
  finished = !!won || moves.length === 225;
  tone(computer || !!won);
  if (finished) {
    const outcome = !won ? "draw" : moves.length % 2 ? "win" : "loss";
    results[outcome]++;
    write(scores, results);
    ui.update(moves.length, null, true, results.win);
    paint(won);
    ui.end(
      !won
        ? "平局"
        : outcome === "win"
          ? local
            ? "黑方胜！"
            : "你赢了！"
          : local
            ? "白方胜！"
            : "电脑获胜",
      `共 ${moves.length} 手 · ${$("#history").textContent}`,
    );
    return;
  }
  ui.update(moves.length, { moves }, false);
  paint();
  schedule();
}
back.onclick = () => {
  cancel();
  moves = undo(moves, local);
  paint();
  ui.update(moves.length, moves.length ? { moves } : null, false);
};
order.onclick = () => {
  order.setAttribute(
    "aria-pressed",
    String(order.getAttribute("aria-pressed") !== "true"),
  );
  paint();
};
paint();
if (saved) {
  ui.update(moves.length, { moves }, false);
  ui.resume();
}
