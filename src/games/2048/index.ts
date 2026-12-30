import { hasShortcutModifier } from "../../shared/input/keyboard";
import { progressRules } from "../../platform/storage/progress";
import { page } from "../../shared/ui/game";
import { modeBar, selectMode } from "../../shared/ui/modes";
import { key, read, tone } from "../../shared/ui/base";
import {
  boardSize,
  type Direction,
  moveLimit,
  slide,
  spawn,
  stuck,
} from "./rules.ts";
import "./style.css";
const mode = selectMode("2048"),
  side = boardSize(mode),
  stride = 100 + (200 * side) / (100 - 2 * (side - 1)),
  training = mode === "training",
  sprint = mode === "sprint";
function fresh() {
  const cells = Array(side ** 2).fill(0) as number[];
  spawn(cells);
  spawn(cells);
  return {
    cells,
    score: 0,
    continued: false,
    left: sprint ? moveLimit : undefined,
  };
}
const save = read<ReturnType<typeof fresh> | null>(
  key("2048", "run", mode),
  null,
);
let run = save ?? fresh(),
  previous: typeof run | undefined;
const ui = page(
  "2048",
  training
    ? "可撤销上一次有效移动，刷新后撤销记录清空。"
    : "滑动棋盘或按方向键，合并相同的数字。",
  "所有方块一起向同一方向移动。相同数字相遇时合并并加分，每块每轮最多合并一次。合出 2048 后可以继续挑战。没有空位也无法合并时结束。冲分模式只有 50 次有效移动。练习可撤销一步，成绩与其他模式分开。",
  () => {
    previous = undefined;
    run = fresh();
    draw();
  },
  { mode },
);
const board = ui.board;
modeBar("2048", mode, board);
board.style.setProperty("--side", String(side));
const undo = document.createElement("button");
if (training) {
  undo.id = "undo";
  undo.textContent = "撤销一步";
  document.querySelector(".controls")!.prepend(undo);
  undo.onclick = () => {
    if (previous && !ui.blocked()) {
      run = previous;
      previous = undefined;
      draw();
    }
  };
}
function draw(merged: number[] = [], added = -1, origins: number[] = []) {
  board.replaceChildren(
    ...run.cells.map((v, i) => {
      const tile = document.createElement("div");
      tile.textContent = v ? String(v) : "";
      tile.className =
        "tile " + (i === added ? "added" : merged.includes(i) ? "merged" : "");
      tile.dataset.power = String(Math.min(11, Math.log2(v)));
      if (v >= 1024) tile.classList.add("small");
      const src = origins[i];
      if (src !== undefined && src !== i && !merged.includes(i)) {
        tile.style.setProperty(
          "--dx",
          ((src % side) - (i % side)) * stride + "%",
        );
        tile.style.setProperty(
          "--dy",
          (Math.floor(src / side) - Math.floor(i / side)) * stride + "%",
        );
        tile.classList.add("slide");
      }
      return tile;
    }),
  );
  undo.disabled = !previous;
  if (sprint)
    document.querySelector("#tip")!.textContent =
      "剩余 " + run.left + " 步 · 无效滑动不扣步";
  const over = run.left === 0 || stuck(run.cells);
  ui.update(
    run.score,
    over || !progressRules["2048"].started(run) ? null : run,
    true,
  );
  const milestone = !run.continued && run.cells.includes(2048);
  if (over)
    ui.end(
      run.left === 0
        ? "50 步挑战完成！"
        : milestone
          ? "合出 2048 啦！没有空位了"
          : "没有空位了",
      `本局得分 ${run.score}，最大方块 ${Math.max(...run.cells)}。`,
    );
  else if (milestone) {
    ui.ask(
      "合出 2048 啦！",
      `本局得分 ${run.score}，要继续挑战更大的数字吗？`,
      {
        继续挑战: () => {
          ui.start();
          run.continued = true;
          draw();
        },
        新开一局: () => {
          ui.finish();
          ui.restart();
        },
      },
    );
  }
  return { over, milestone };
}
function move(dir: Direction) {
  if (ui.blocked()) return;
  const result = slide(run.cells, dir);
  if (!result.changed) return;
  ui.start();
  if (training) previous = { ...run };
  if (run.left !== undefined) run.left--;
  run.cells = result.cells;
  run.score += result.gain;
  const added = spawn(run.cells);
  const { over, milestone } = draw(result.merged, added, result.origins);
  if (milestone || run.left === 0) tone("win");
  else if (over) tone("loss");
  else tone(result.gain > 0 ? "clear" : "tap", result.merged.length);
}
window.onkeydown = (e) => {
  if (
    e.target instanceof HTMLSelectElement ||
    ui.blocked() ||
    hasShortcutModifier(e) ||
    !["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(e.key)
  )
    return;
  e.preventDefault();
  move(e.key.slice(5) as Direction);
};
let start: PointerEvent | undefined;
board.onpointerdown = (e) => {
  if (e.isPrimary && e.button === 0) {
    board.setPointerCapture(e.pointerId);
    start = e;
  }
};
board.onpointercancel = () => {
  start = undefined;
};
board.onpointerup = (e) => {
  if (!start || start.pointerId !== e.pointerId) return;
  const x = e.clientX - start.clientX,
    y = e.clientY - start.clientY;
  start = undefined;
  if (Math.max(Math.abs(x), Math.abs(y)) < 18) return;
  move(
    Math.abs(x) > Math.abs(y)
      ? x > 0
        ? "Right"
        : "Left"
      : y > 0
        ? "Down"
        : "Up",
  );
};
draw();
if (save && !ui.blocked() && progressRules["2048"].started(run)) ui.resume();
