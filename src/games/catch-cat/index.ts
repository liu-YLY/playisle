import { progressRules } from "../../platform/storage/progress";
import { reducedMotion } from "../../shared/ui/motion";
import { page } from "../../shared/ui/game";
import { $, key, read, root, tone } from "../../shared/ui/base";
import { modeBar, selectMode } from "../../shared/ui/modes";
import {
  type CatState,
  challengeOpening,
  challenges,
  newCat,
  trap,
} from "./rules.ts";
import "./style.css";
type Run = { current: CatState; previous?: CatState };
const mode = selectMode("catch-cat"),
  level = challenges[mode];
const save = read<Run | null>(key("catch-cat", "run", mode), null);
let run: Run = save ?? { current: newCat(mode) };
const tip = "点一个空格筑墙，别让小猫走到边缘。";
const ui = page(
  "catch-cat",
  tip,
  "每点一个空格就会筑起一道墙，小猫随后向出口走一步。封住所有通往边缘的路线就赢了。小猫走到最外圈就会逃走。可以撤销上一步，获胜用的步数越少越好。入门、经典、高手分别有 18、8、5 堵随机墙。海湾、礁石和岬角各有不同的固定开局，需要在指定步数内封住出口。",
  () => {
    run = { current: newCat(mode) };
    draw();
  },
  { mode, bestLabel: level ? "历史最少" : undefined },
);
modeBar("catch-cat", mode, ui.board);
const board = document.createElement("div");
board.className = "field";
ui.board.append(board);
$(".controls").insertAdjacentHTML(
  "afterbegin",
  '<button id="undo">撤销</button>',
);
const undo = $<HTMLButtonElement>("#undo");
const cells = Array.from({ length: 121 }, (_, n) => {
  const btn = document.createElement("button");
  if (Math.floor(n / 11) % 2) btn.style.left = "50%";
  btn.onclick = () => move(n);
  board.append(btn);
  return btn;
});
const kitten = document.createElement("img");
kitten.src = root + "kitten.svg";
kitten.alt = "";
board.append(kitten);
let locked = false;
function draw(outcome = "playing") {
  const { cat, walls, steps } = run.current;
  cells.forEach((btn, i) => {
    const wall = walls.includes(i);
    btn.className = wall ? "wallCell" : i === cat ? "occupied" : "";
    btn.disabled = wall || i === cat;
    btn.setAttribute(
      "aria-label",
      `第${Math.floor(i / 11) + 1}行第${(i % 11) + 1}列${wall ? "墙" : i === cat ? "小猫" : "空格"}`,
    );
  });
  kitten.style.left =
    (((cat % 11) + 0.5 + (Math.floor(cat / 11) % 2) * 0.5) * 100) / 11.5 + "%";
  kitten.style.top = ((Math.floor(cat / 11) + 0.5) * 100) / 11 + "%";
  undo.disabled = !run.previous;
  const opening = challengeOpening(mode, walls);
  $("#tip").textContent = opening
    ? "剩余 " + (opening.limit - steps) + " 步 · 封住所有出口"
    : tip;
  ui.update(
    steps,
    outcome === "playing" && progressRules["catch-cat"].started(run)
      ? run
      : null,
    outcome === "win",
  );
}
function move(n: number) {
  if (locked || ui.blocked()) return;
  const result = trap(run.current, n, mode);
  if (!result) return;
  ui.start();
  if (result.outcome !== "playing") ui.finish();
  run = { previous: run.current, current: result.state };
  draw(result.outcome);
  if (result.outcome === "playing") tone("place");
  else tone(result.outcome === "win" ? "win" : "loss");
  locked = true;
  const active = run;
  setTimeout(
    () => {
      locked = false;
      if (run !== active) return;
      if (result.outcome === "win")
        ui.end(
          "围住啦！",
          `只用了 ${run.current.steps} 步，小猫已经没有出路了。`,
          level?.next,
        );
      if (result.outcome === "timeout")
        ui.end("步数用完了", "再试一次，试着把小猫赶向已有的墙。");
      if (result.outcome === "loss")
        ui.end(
          "小猫溜走了",
          `走了 ${run.current.steps} 步。试试提前堵住远处的出口吧。`,
        );
    },
    reducedMotion() ? 0 : 185,
  );
}
undo.onclick = () => {
  if (!locked && run.previous) {
    run = { current: run.previous };
    draw();
    tone();
  }
};
draw();
if (save && progressRules["catch-cat"].started(run)) ui.resume();
