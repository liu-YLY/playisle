import { computerTurn } from "../../platform/computer-turn";
import { coachPanel } from "../../shared/ui/coach";
import { page } from "../../shared/ui/game";
import { thinkingControl } from "../../shared/ui/thinking";
import { $, key, read, tone, write } from "../../shared/ui/base";
import { match, review, type Settings } from "../../shared/ui/board-match";
import { choose, depths } from "./ai";
import type { ReversiReason } from "./analysis";
import { puzzles } from "./puzzles";
import {
  analysis,
  counts,
  type Move,
  notation,
  play,
  type Position,
  replay,
  undoIndex,
} from "./rules";
import "../../shared/ui/coach.css";
import "./style.css";

const id = "reversi";
const { mode, local, settings, saved, puzzle, coach, mount, answer } = match<
  Settings & { moves: number[] }
>(id, puzzles, true);
const computer = computerTurn();
const scores = key(id, "results", mode);
let results = coach
  ? { win: 0, loss: 0, draw: 0 }
  : read(scores, { win: 0, loss: 0, draw: 0 });
const moves = puzzle?.moves.slice() ?? saved?.moves ?? [];
const history = replay(moves)!;
let state = history.at(-1)!;

const ui = page(
  id,
  "",
  "黑先白后。把对方的棋子夹在自己的两枚棋子之间，就能沿横、竖、斜线同时翻转。每步至少翻一枚。无处可下时自动跳过，双方都不能下时，棋多者胜。人机可选执黑或执白。局势分析显示角位与双方可走步数。悔棋退回你上一次落子前。双人模式每次撤销一手。",
  reset,
  {
    mode,
    practice: !!puzzle || coach,
    review: openReview,
    suspend: cancel,
    resume: schedule,
  },
);
mount(ui, cancel, () => moves.length > 0);
const limit =
  !puzzle && mode === "master"
    ? thinkingControl(() => {
        computer.cancel();
        schedule();
      })
    : undefined;
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="tally"><b id="black"></b><span id="record"></span><b id="white"></b></div>',
);
ui.board.insertAdjacentHTML(
  "afterend",
  '<div class="gameActions"><button id="undo">悔棋</button><button id="hints" aria-pressed="true">落点提示</button><button id="analysis">局势</button><button id="review">复盘</button></div>',
);
const back = $<HTMLButtonElement>("#undo"),
  hints = $("#hints");
const inspect = $<HTMLButtonElement>("#review");
function openReview(back?: () => void) {
  const frames = history.map((position, i) => {
    const last = moves[i - 1],
      side = i && history[i - 1].turn === 1 ? "黑" : "白";
    return {
      cells: position.board,
      last,
      label: i
        ? side + " · " + notation(last) + (position.passed ? " · 对手停着" : "")
        : "开局",
    };
  });
  review(ui, frames, back);
}
inspect.onclick = () => openReview();
$("#analysis").onclick = () => {
  const a = analysis(state);
  const { black, white } = counts(state.board);
  const hint = a.offered.length
    ? "可直接占角 " + a.offered.join("、") + "。"
    : "当前无角可占。";
  const risk = a.risky.length
    ? "走 " + a.risky.join("、") + " 后，对方下一手可以占角。"
    : "当前走法都不会让对方下一手占角。";
  ui.ask(
    "局势分析",
    (state.turn === 1 ? "黑方" : "白方") + "走 · 余 " + a.free + " 格",
    { 返回棋局: () => {} },
    () => $<HTMLDialogElement>("dialog").close(),
  );
  const panel = $("dialog p");
  const table = document.createElement("table");
  table.className = "positionStats";
  table.innerHTML = `<thead><tr><th>局面</th><th>● 黑方</th><th>○ 白方</th></tr></thead>
  <tbody><tr><th>棋子</th><td>${black}</td><td>${white}</td></tr>
  <tr><th>可落点</th><td>${a.blackMoves}</td><td>${a.whiteMoves}</td></tr>
  <tr><th>角位</th><td>${a.blackCorners}</td><td>${a.whiteCorners}</td></tr></tbody>`;
  panel.append(table, hint + risk);
};
const cells = Array.from({ length: 64 }, (_, i) => {
  const button = document.createElement("button");
  button.onclick = () => {
    if (ui.blocked() || thinking()) return;
    const move = state.options.find((m) => m.at === i);
    if (move) {
      if (puzzle)
        answer(ui, i, () => ({
          cells: play(
            state,
            state.options.find((m) => m.at === puzzle.solution)!,
          ).board,
          last: puzzle.solution,
          label: puzzle.detail,
        }));
      else put(move);
    }
  };
  ui.board.append(button);
  return button;
});
const analysisEngine = coach
  ? coachPanel<Position, ReversiReason>(
      ui.board,
      () =>
        new Worker(new URL("./coach.worker.ts", import.meta.url), {
          type: "module",
        }),
      (at) => cells[at],
      notation,
      {
        win: "立即赢棋",
        loss: "立即输棋",
        draw: "立即和棋",
        corner: "占据角位",
        pass: "对手无棋可下",
        "corner-risk": "对手下一手可占角",
        mobility: "保留更多可落点",
        shape: "后续占角与行动力比较",
      },
    )
  : undefined;
function cancel() {
  computer.cancel();
  analysisEngine?.clear(!state.turn ? "本局结束。" : undefined);
}
function thinking() {
  return !puzzle && !local && state.turn === (settings.second ? 1 : -1);
}
function schedule() {
  if (!state.turn || ui.blocked()) return;
  if (!thinking()) {
    analysisEngine?.analyze(state);
    return;
  }
  analysisEngine?.clear("电脑思考中…");
  computer.schedule(
    () => {
      const ai = new Worker(new URL("./ai.worker.ts", import.meta.url), {
        type: "module",
      });
      ai.postMessage({ state, mode, budgetMs: limit?.engineMs() });
      return ai;
    },
    (at) => put(state.options.find((m) => m.at === at)!),
    () => choose(state, depths[mode] > 2 ? "classic" : mode),
    limit?.turnMs(),
  );
}
function paint(move?: Move) {
  const { black, white } = counts(state.board);
  $("#black").textContent =
    (local || puzzle ? "黑方" : settings.second ? "电脑" : "你") + " " + black;
  $("#white").textContent =
    (local || puzzle ? "白方" : settings.second ? "你" : "电脑") + " " + white;
  $("#record").textContent = puzzle
    ? "残局练习"
    : coach
      ? "陪练 · 本局不计战绩"
      : local
        ? `黑胜 ${results.win} · 平 ${results.draw} · 白胜 ${results.loss}`
        : `${results.win} 胜 · ${results.draw} 平 · ${results.loss} 负`;
  const side = state.turn === 1 ? "黑方" : "白方";
  const pass = state.passed
    ? state.turn === 1
      ? "白方无棋可下，"
      : "黑方无棋可下，"
    : "";
  $("#tip").textContent = puzzle
    ? puzzle.goal
    : state.turn
      ? pass +
        (thinking()
          ? "电脑思考中…"
          : local
            ? side + "落子"
            : state.passed
              ? "你继续落子"
              : (settings.second ? "你执白棋" : "你执黑棋") +
                " · 可选 " +
                state.options.length +
                " 处")
      : "双方都无棋可下";
  ui.board.dataset.turn = String(state.turn);
  back.hidden = !!puzzle;
  back.disabled =
    !state.turn || undoIndex(history, local, settings.second) === moves.length;
  inspect.disabled = !moves.length;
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
  ui.update(moves.length, moves.length ? { moves, ...settings } : null, false);
}
function reset() {
  cancel();
  moves.splice(0, moves.length, ...(puzzle?.moves ?? []));
  history.splice(0, history.length, ...replay(moves)!);
  state = history.at(-1)!;
  save();
  paint();
  schedule();
}
function put(move: Move) {
  analysisEngine?.clear();
  ui.start();
  moves.push(move.at);
  state = play(state, move);
  history.push(state);
  if (state.turn) {
    tone("place");
    save();
    paint(move);
    schedule();
    return;
  }
  const { black, white } = counts(state.board);
  const result =
    black === white
      ? "draw"
      : (settings.second ? white > black : black > white)
        ? "win"
        : "loss";
  tone(local && result !== "draw" ? "win" : result);
  if (!coach) {
    results = read(scores, results);
    results[result]++;
    write(scores, results);
  }
  ui.update(moves.length, null, true, results.win);
  paint(move);
  const title =
    result === "draw"
      ? "平局"
      : local
        ? black > white
          ? "黑方胜！"
          : "白方胜！"
        : result === "win"
          ? "你赢了！"
          : "电脑获胜";
  ui.end(title, `黑棋 ${black} · 白棋 ${white}，共 ${moves.length} 手。`);
}
back.onclick = () => {
  cancel();
  const n = undoIndex(history, local, settings.second);
  moves.length = n;
  history.length = n + 1;
  state = history[n];
  save();
  paint();
  if (coach) schedule();
};
hints.onclick = () => {
  hints.setAttribute(
    "aria-pressed",
    String(hints.getAttribute("aria-pressed") !== "true"),
  );
  paint();
};
paint();
if (coach) schedule();
if (puzzle) ui.update(moves.length, null, false);
else if (saved) {
  ui.update(moves.length, saved, false);
  ui.resume();
}
