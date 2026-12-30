import { reducedMotion } from "../../shared/ui/motion";
import { page } from "../../shared/ui/game";
import { $, key, read, root, tone } from "../../shared/ui/base";
import { modeBar, selectMode, stagePicker } from "../../shared/ui/modes";
import {
  adjacent,
  play,
  recommend,
  type Run,
  stages,
  start,
  status,
} from "./rules";
import { artwork, gems } from "./gems";
import { training, trainingBar } from "../../shared/ui/training";
import "./style.css";

const mode = selectMode("match3", training),
  campaign = mode === "stages";
const best = () => read(key("match3", "best", mode), 0);
const saved = training
  ? null
  : read<Run | null>(key("match3", "run", mode), null);
let run = saved ?? start(campaign ? Math.min(best(), stages.length - 1) : -1);
let selected = -1,
  busy = false,
  timer = 0,
  drag: { id: number; x: number; y: number; i: number } | undefined;
const hint = "点选或滑动交换相邻宝石，横竖连成三个即可消除。";
const ui = page(
  "match3",
  hint,
  "横排或竖排连续三颗以上相同宝石即可消除，每颗 10 分，交叉点只算一次。同一步内第二轮得分翻倍，第三轮乘三，依次递增。无效交换不扣步，无路可走免费重排。冲分模式用完 30 步结算，闯关模式在步数内达到目标即可解锁下一关。",
  restart,
  {
    mode,
    practice: training,
    suspend() {
      stop();
    },
    resume() {
      if (status(run) !== "playing") result();
    },
  },
);
const board = ui.board;
modeBar("match3", mode, board, undefined, training);
trainingBar(board, "交换训练", mode);
board.insertAdjacentHTML(
  "beforebegin",
  '<div class="goal"><strong id="left"></strong><span id="target"></span></div><div class="track"><div></div></div>',
);
const syncPicker = campaign
  ? stagePicker(
      ui,
      stages.length,
      () => run.score > 0,
      (next) => {
        run.level = next;
      },
    )
  : null;
const tiles = Array.from({ length: 64 }, (_, i) => {
  const b = document.createElement("button");
  board.append(b);
  b.onclick = (e) => {
    if (!e.detail) choose(i);
  };
  b.onpointerdown = (e) => {
    if (busy || ui.blocked() || !e.isPrimary || e.button !== 0) return;
    b.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, i };
  };
  b.onpointercancel = () => {
    drag = undefined;
  };
  b.onpointerup = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const { x, y, i } = drag;
    drag = undefined;
    const dx = e.clientX - x,
      dy = e.clientY - y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < b.offsetWidth * 0.36) choose(i);
    else {
      const j =
        i + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 8 * Math.sign(dy));
      if (adjacent(i, j)) exchange(i, j);
    }
  };
  return b;
});
if (training) {
  const suggest = document.createElement("button");
  suggest.id = "suggest";
  suggest.textContent = "推荐一步";
  suggest.onclick = () => {
    if (busy || ui.blocked() || status(run) !== "playing") return;
    const { a, b, count } = recommend(run.cells);
    selected = -1;
    paint();
    tiles[a].classList.add("suggested");
    tiles[b].classList.add("suggested");
    tip("交换标记的两颗宝石，首轮可消除 " + count + " 颗。");
  };
  $(".trainingTools").append(suggest);
}
function tip(text: string) {
  $("#tip").textContent = text;
}
function hud() {
  const stage = stages[run.level];
  $("#left").textContent = `剩余 ${run.left} 步`;
  $("#target").textContent = stage ? `目标 ${stage.target} 分` : "30 步冲分";
  $(".track div").style.width =
    (stage ? Math.min(1, run.score / stage.target) : run.left / 30) * 100 + "%";
  syncPicker?.(run.level, training ? stages.length : best());
}
function paint(c = run.cells) {
  tiles.forEach((b, i) => {
    b.className = "";
    b.style.transform = "";
    b.setAttribute("aria-pressed", String(i === selected));
    if (b.dataset.kind !== String(c[i])) {
      b.dataset.kind = String(c[i]);
      b.innerHTML = artwork[c[i]];
      b.setAttribute(
        "aria-label",
        `第 ${(i >> 3) + 1} 行第 ${(i % 8) + 1} 列，${gems[c[i]][0]}`,
      );
    }
  });
}
function stop() {
  clearTimeout(timer);
  drag = undefined;
  selected = -1;
  busy = false;
  board.setAttribute("aria-busy", "false");
  paint();
  hud();
  tip(hint);
}
function restart() {
  run = start(run.level);
  stop();
  ui.update(0, null, false);
}
function result() {
  const state = status(run);
  tone(state === "lost" ? "loss" : "win");
  const msg = `${run.score} 分 · 剩余 ${run.left} 步`;
  if (state === "won" && run.level < stages.length - 1) {
    ui.ask("第 " + (run.level + 1) + " 关通过！", msg, {
      下一关: () => {
        run.level++;
        ui.restart();
      },
      再玩本关: ui.restart,
      返回大厅: () => location.assign(root),
    });
  } else
    ui.end(
      state === "complete"
        ? "冲分完成！"
        : state === "won"
          ? "全部通关！"
          : "未达目标",
      msg,
    );
}
function choose(i: number) {
  if (busy || ui.blocked()) return;
  if (adjacent(selected, i)) return exchange(selected, i);
  selected = selected === i ? -1 : i;
  paint();
  tip(
    selected < 0 ? hint : "已选" + gems[run.cells[i]][0] + "，点相邻宝石交换。",
  );
}
function exchange(a: number, b: number) {
  if (busy || ui.blocked()) return;
  const previous = run.cells;
  const move = play(run, a, b);
  busy = true;
  selected = -1;
  paint();
  board.setAttribute("aria-busy", "true");
  if (move) {
    run = move.run;
    ui.start();
    const done = status(run) !== "playing";
    ui.update(
      run.score,
      done ? null : run,
      done && status(run) !== "lost",
      campaign ? run.level + 1 : run.score,
    );
    if (done) ui.finish();
    hud();
  }
  const reduced = reducedMotion();
  function wait(ms: number, fn: () => void) {
    timer = window.setTimeout(fn, reduced ? 0 : ms);
  }
  for (const [i, j] of [
    [a, b],
    [b, a],
  ]) {
    tiles[i].className = "slide";
    tiles[i].style.transform =
      `translate(${tiles[j].offsetLeft - tiles[i].offsetLeft}px,${tiles[j].offsetTop - tiles[i].offsetTop}px)`;
  }
  wait(140, () => {
    if (!move) {
      tiles[a].style.transform = tiles[b].style.transform = "";
      wait(140, () => {
        stop();
        tip("没有连成三个，这次不扣步。");
      });
      return;
    }
    const { waves, shuffled } = move;
    function wave(n: number) {
      const w = waves[n];
      if (!w) {
        stop();
        if (status(run) !== "playing") result();
        else
          tip(
            shuffled
              ? "暂无可走的交换，已免费重排。"
              : `${waves.length} 连消 · 本步 +${waves.reduce((sum, x) => sum + x.points, 0)} 分`,
          );
        return;
      }
      tone("clear", n + 1);
      tip(`第 ${n + 1} 轮 ×${n + 1} · +${w.points} 分`);
      for (const i of w.removed) tiles[i].classList.add("pop");
      wait(155, () => {
        paint(w.cells);
        tiles.forEach((tile, i) => {
          if (!w.fall[i]) return;
          tile.style.setProperty(
            "--drop",
            -w.fall[i] * (tiles[8].offsetTop - tiles[0].offsetTop) + "px",
          );
          tile.className = "drop";
        });
        wait(210, () => wave(n + 1));
      });
    }
    const swapped = previous.slice();
    [swapped[a], swapped[b]] = [swapped[b], swapped[a]];
    paint(swapped);
    wave(0);
  });
}
stop();
if (saved) {
  $("#score").textContent = String(run.score);
  ui.resume();
}
