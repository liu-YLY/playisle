import { computerTurn } from "../../platform/computer-turn";
import { page } from "../../shared/ui/game";
import { $, key, read, tone, write } from "../../shared/ui/base";
import { modeBar, selectMode } from "../../shared/ui/modes";
import { counts, initial, type Move, play, replay, undoIndex } from "./rules";
import "./style.css";

const id = "reversi",
  mode = selectMode(id),
  local = mode === "local";
const computer = computerTurn();
const saved = read<{ moves: number[] } | null>(key(id, "run", mode), null);
const scores = key(id, "results", mode);
let results = read(scores, { win: 0, loss: 0, draw: 0 });
const moves = saved?.moves ?? [];
const history = replay(moves)!;
let state = history.at(-1)!;

const ui = page(
  id,
  "",
  "黑先白后。把对方的棋子夹在自己的两枚棋子之间，就能沿横、竖、斜线同时翻转。每步至少翻一枚。无处可下时自动跳过，双方都不能下时，棋多者胜。人机模式你执黑，悔棋退回你上一次落子前。双人模式每次撤销一手。",
  reset,
  { mode, suspend: computer.cancel, resume: schedule },
);
modeBar(id, mode, ui.board, computer.cancel);
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="tally"><b id="black"></b><span id="record"></span><b id="white"></b></div>',
);
ui.board.insertAdjacentHTML(
  "afterend",
  '<div class="gameActions"><button id="undo">悔棋</button><button id="hints" aria-pressed="true">落点提示</button></div>',
);
const back = $<HTMLButtonElement>("#undo"),
  hints = $("#hints");
const cells = Array.from({ length: 64 }, (_, i) => {
  const button = document.createElement("button");
  button.onclick = () => {
    if (ui.blocked() || thinking()) return;
    const move = state.options.find((m) => m.at === i);
    if (move) put(move);
  };
  ui.board.append(button);
  return button;
});
function thinking() {
  return !local && state.turn === -1;
}
function schedule() {
  if (!thinking() || ui.blocked()) return;
  computer.schedule(
    () => {
      const ai = new Worker(new URL("./ai.worker.ts", import.meta.url), {
        type: "module",
      });
      ai.postMessage({ state, mode });
      return ai;
    },
    (at) => put(state.options.find((m) => m.at === at)!),
  );
}
function paint(move?: Move) {
  const { black, white } = counts(state.board);
  $("#black").textContent = (local ? "黑方" : "你") + " " + black;
  $("#white").textContent = (local ? "白方" : "电脑") + " " + white;
  $("#record").textContent = local
    ? `黑胜 ${results.win} · 平 ${results.draw} · 白胜 ${results.loss}`
    : `${results.win} 胜 · ${results.draw} 平 · ${results.loss} 负`;
  const side = state.turn === 1 ? "黑方" : "白方";
  const pass = state.passed
    ? state.turn === 1
      ? "白方无棋可下，"
      : "黑方无棋可下，"
    : "";
  $("#tip").textContent = state.turn
    ? pass +
      (thinking()
        ? "电脑思考中…"
        : local
          ? side + "落子"
          : state.passed
            ? "你继续落子"
            : "你执黑棋 · 可选 " + state.options.length + " 处")
    : "双方都无棋可下";
  ui.board.dataset.turn = String(state.turn);
  back.disabled = !state.turn || !moves.length;
  const show = hints.getAttribute("aria-pressed") === "true";
  cells.forEach((b, i) => {
    const n = state.board[i];
    const option = state.options.find((m) => m.at === i);
    b.disabled = !option || thinking();
    const name =
      n === 1
        ? "黑棋"
        : n === -1
          ? "白棋"
          : option
            ? "可翻 " + option.flips.length + " 枚"
            : "空格";
    b.setAttribute(
      "aria-label",
      String.fromCharCode(65 + (i % 8)) + (1 + Math.floor(i / 8)) + " " + name,
    );
    b.className = option && show && !thinking() ? "legal" : "";
    if (n) {
      const effect = move?.flips.includes(i)
        ? " flip"
        : move?.at === i
          ? " drop"
          : "";
      b.innerHTML =
        '<i class="' +
        (n === 1 ? "black" : "white") +
        (moves.at(-1) === i ? " last" : "") +
        effect +
        '"></i>';
    } else b.replaceChildren();
  });
}
function save() {
  ui.update(moves.length, moves.length ? { moves } : null, false);
}
function reset() {
  computer.cancel();
  moves.length = 0;
  state = initial();
  history.splice(0, history.length, state);
  save();
  paint();
}
function put(move: Move) {
  ui.start();
  moves.push(move.at);
  state = play(state, move);
  history.push(state);
  tone(!state.turn || move.flips.length >= 3);
  if (state.turn) {
    save();
    paint(move);
    schedule();
    return;
  }
  const { black, white } = counts(state.board);
  const result = black === white ? "draw" : black > white ? "win" : "loss";
  results = read(scores, results);
  results[result]++;
  write(scores, results);
  ui.update(moves.length, null, true, results.win);
  paint(move);
  const title =
    result === "draw"
      ? "平局"
      : local
        ? black > white
          ? "黑方胜！"
          : "白方胜！"
        : black > white
          ? "你赢了！"
          : "电脑获胜";
  ui.end(title, `黑棋 ${black} · 白棋 ${white}，共 ${moves.length} 手。`);
}
back.onclick = () => {
  computer.cancel();
  const n = undoIndex(history, local);
  moves.length = n;
  history.length = n + 1;
  state = history[n];
  save();
  paint();
};
hints.onclick = () => {
  hints.setAttribute(
    "aria-pressed",
    String(hints.getAttribute("aria-pressed") !== "true"),
  );
  paint();
};
paint();
if (saved) {
  save();
  ui.resume();
}
