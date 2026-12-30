import { hasShortcutModifier } from "../../shared/input/keyboard";
import { progressRules } from "../../platform/storage/progress";
import { page } from "../../shared/ui/game";
import { key, read, tone } from "../../shared/ui/base";
import { type Direction, slide, spawn, stuck } from "./rules.ts";
import "./style.css";
function fresh() {
  const cells = Array(16).fill(0) as number[];
  spawn(cells);
  spawn(cells);
  return { cells, score: 0, continued: false };
}
const save = read<ReturnType<typeof fresh> | null>(key("2048", "run"), null);
let run = save ?? fresh();
const ui = page(
  "2048",
  "滑动棋盘或按方向键，合并相同的数字。",
  "所有方块一起向同一方向移动。相同数字相遇时合并并加分，每块每轮最多合并一次。合出 2048 后可以继续挑战。没有空位也无法合并时结束。",
  () => {
    run = fresh();
    draw();
  },
);
const board = ui.board;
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
        tile.style.setProperty("--dx", ((src % 4) - (i % 4)) * 108.51 + "%");
        tile.style.setProperty(
          "--dy",
          (Math.floor(src / 4) - Math.floor(i / 4)) * 108.51 + "%",
        );
        tile.classList.add("slide");
      }
      return tile;
    }),
  );
  const over = stuck(run.cells);
  ui.update(
    run.score,
    over || !progressRules["2048"].started(run) ? null : run,
    true,
  );
  const milestone = !run.continued && run.cells.includes(2048);
  if (over)
    ui.end(
      milestone ? "合出 2048 啦！没有空位了" : "没有空位了",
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
}
function move(dir: Direction) {
  if (ui.blocked()) return;
  const result = slide(run.cells, dir);
  if (!result.changed) return;
  ui.start();
  run.cells = result.cells;
  run.score += result.gain;
  const added = spawn(run.cells);
  draw(result.merged, added, result.origins);
  tone(result.gain > 0);
}
window.onkeydown = (e) => {
  if (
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
