import { modeName } from "../../platform/catalog";
import { computerTurn } from "../../platform/computer-turn";
import { coachPanel } from "../../shared/ui/coach";
import { page } from "../../shared/ui/game";
import { thinkingControl } from "../../shared/ui/thinking";
import { $, key, read, tone, write } from "../../shared/ui/base";
import { match, review, type Settings } from "../../shared/ui/board-match";
import type { Request } from "./ai.worker";
import type { GomokuReason } from "./analysis";
import type { CoachQuery } from "./coach.worker";
import { parallelSearch } from "./parallel";
import { reviewCoach } from "./review-coach";
import {
  cells,
  choose,
  forbidden,
  line,
  noBlackMove,
  puzzles,
  undo,
} from "./rules";
import "../../shared/ui/coach.css";
import "./style.css";
const id = "gomoku";
const { mode, local, settings, saved, puzzle, coach, mount, answer } = match<
  Settings & { moves: number[] }
>(id, puzzles, true);
const computer = computerTurn();
const recommendation = coach && mode === "dan6" ? computerTurn() : undefined;
const scores = key(id, "results", mode);
let results = coach
  ? { win: 0, loss: 0, draw: 0 }
  : read(scores, { win: 0, loss: 0, draw: 0 });
let moves = puzzle?.moves ?? saved?.moves ?? [],
  finished = false;
const ui = page(
  id,
  "",
  "六级至一级、初段至六段依次提升，段级只表示本游戏的陪练强度。黑先白后，在 15 × 15 个交叉点上落子。横、竖或斜向连成至少五子即胜，默认自由规则。可选黑方禁手，长连、两个方向成四或两个方向形成活三时禁止落子。恰好五连优先于双三、双四。按棋形判断，不递归判假活三。人机可选黑白，悔棋回到你上一次落子前。双人模式轮流落子，每次撤销一手。",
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
  !puzzle && mode === "dan6"
    ? thinkingControl(() => {
        cancel();
        schedule();
      })
    : undefined;
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="players"><b id="black"></b><span id="history"></span><b id="white"></b></div>',
);
ui.board.insertAdjacentHTML(
  "afterend",
  '<div class="gameActions"><button id="undo">悔棋</button><button id="order" aria-pressed="false">显示手数</button><button id="review">复盘</button></div>',
);
const back = $<HTMLButtonElement>("#undo"),
  order = $("#order");
const inspect = $<HTMLButtonElement>("#review");
inspect.onclick = () => openReview();
function openReview(back?: () => void) {
  review(
    ui,
    Array.from({ length: moves.length + 1 }, (_, i) => {
      const last = moves[i - 1];
      return {
        cells: cells(moves.slice(0, i)),
        last,
        label: i
          ? (i % 2 ? "黑" : "白") +
            " · " +
            String.fromCharCode(65 + (last % 15)) +
            (1 + Math.floor(last / 15))
          : "开局",
      };
    }),
    back,
  );
  if (!puzzle)
    reviewCoach(
      moves,
      !!settings.restricted,
      local ? undefined : !!settings.second,
    );
}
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

const coachTimeout: Record<string, number> = {
  hard: 2200,
  first: 2200,
  dan1: 2200,
  dan2: 2200,
  dan3: 2200,
  dan4: 3200,
  dan5: 3200,
  dan6: 3800,
};
const analysis = coach
  ? coachPanel<CoachQuery, GomokuReason>(
      ui.board,
      () =>
        new Worker(new URL("./coach.worker.ts", import.meta.url), {
          type: "module",
        }),
      (p) => dots[p],
      (p) => String.fromCharCode(65 + (p % 15)) + (1 + Math.floor(p / 15)),
      {
        win: "立即成五",
        block: "挡住对手的成五点",
        fork: "留下两个或以上的成五点",
        threat: "留下下一手成五点",
        defend: "切断对手的扩展机会",
        shape: "后续攻防的局势比较",
        loss: "对手下一手可成五",
        draw: "落子后无合法续手",
      },
    )
  : undefined;

function cancel() {
  computer.cancel();
  recommendation?.cancel();
  analysis?.clear(finished ? "本局结束。" : undefined);
}
function reset() {
  cancel();
  finished = false;
  moves = puzzle?.moves ?? [];
  paint();
  ui.update(moves.length, null, false);
  schedule();
}
function thinking() {
  return !puzzle && !local && moves.length % 2 === (settings.second ? 0 : 1);
}
function paint(won: number[] = []) {
  const numbers = order.getAttribute("aria-pressed") === "true";
  $("#black").textContent =
    local || puzzle ? "黑方" : settings.second ? "电脑" : "你";
  $("#white").textContent =
    local || puzzle ? "白方" : settings.second ? "你" : "电脑";
  inspect.disabled = !moves.length;
  back.disabled =
    !!puzzle || finished || moves.length <= Number(!!settings.second);
  if (puzzle) back.hidden = true;
  $("#history").textContent = puzzle
    ? "残局练习"
    : coach
      ? "陪练 · 本局不计战绩"
      : local
        ? `黑胜 ${results.win} · 和 ${results.draw} · 白胜 ${results.loss}`
        : `${results.win} 胜 · ${results.draw} 平 · ${results.loss} 负`;
  $("#tip").textContent = puzzle
    ? puzzle.goal
    : finished
      ? "本局结束"
      : thinking()
        ? "电脑思考中…"
        : local
          ? moves.length % 2
            ? "请白方落子"
            : "请黑方落子"
          : settings.second
            ? "你执白棋，点击交叉点落子。"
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
function startMove({ moves, mode, second, restricted }: Request) {
  if (!moves.length) return 112;
  if (!mode.startsWith("dan")) return choose(moves, mode, second, restricted);
  const create = () =>
    new Worker(new URL("./ai.worker.ts", import.meta.url), { type: "module" });
  const budgetMs = limit?.engineMs();
  const request = { moves, mode, second, restricted, budgetMs };
  const lanes = Math.min(4, navigator.hardwareConcurrency - 1);
  if (budgetMs !== undefined && lanes > 1)
    return parallelSearch(create, request, lanes, budgetMs);
  const ai = create();
  ai.postMessage(request);
  return ai;
}
function showAnalysis(query: CoachQuery) {
  const timeoutMs = coachTimeout[mode];
  analysis?.analyze(
    query,
    timeoutMs && !query.fast
      ? { timeoutMs, fallback: { ...query, fast: true } }
      : undefined,
  );
}
function schedule() {
  if (finished || ui.blocked()) return;
  const request = {
    moves,
    mode,
    second: !!settings.second,
    restricted: !!settings.restricted,
  };
  if (!thinking()) {
    if (!analysis) return;
    const query = { ...request, strength: modeName(id, mode) };
    if (recommendation && moves.length) {
      analysis.clear("正在使用六段引擎分析当前局面…");
      recommendation.schedule(
        () => startMove(request),
        (expertAt) =>
          showAnalysis(
            expertAt < 0 ? { ...query, fast: true } : { ...query, expertAt },
          ),
        () => -1,
        limit?.turnMs(),
      );
    } else showAnalysis(query);
    return;
  }
  analysis?.clear("电脑思考中…");
  computer.schedule(
    () => startMove(request),
    (at) => put(at, true),
    () => choose(moves, "normal", settings.second, settings.restricted),
    limit?.turnMs(),
  );
}
function put(p: number, byComputer: boolean) {
  if (
    finished ||
    ui.blocked() ||
    byComputer !== thinking() ||
    moves.includes(p)
  )
    return;
  if (puzzle) {
    answer(ui, p, () => ({
      cells: cells([...moves, puzzle.solution]),
      last: puzzle.solution,
      label: puzzle.detail,
    }));
    return;
  }
  if (settings.restricted && moves.length % 2 === 0) {
    const reason = forbidden(cells(moves), p);
    if (reason) {
      $("#tip").textContent = "黑方禁手 · " + reason + "，请换一个落点。";
      return;
    }
  }
  cancel();
  ui.start();
  moves = [...moves, p];
  const won = line(cells(moves), p);
  const noLegalBlack =
    !won &&
    settings.restricted &&
    moves.length % 2 === 0 &&
    noBlackMove(cells(moves));
  finished = !!won || !!noLegalBlack || moves.length === 225;
  if (finished) {
    const outcome = !won
      ? "draw"
      : (local ? moves.length % 2 : !byComputer)
        ? "win"
        : "loss";
    tone(local && outcome !== "draw" ? "win" : outcome);
    if (!coach) {
      results = read(scores, results);
      results[outcome]++;
      write(scores, results);
    }
    analysis?.clear("本局结束。");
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
  tone("place");
  ui.update(moves.length, { moves, ...settings }, false);
  paint();
  schedule();
}
back.onclick = () => {
  cancel();
  moves = undo(moves, local, settings.second);
  paint();
  ui.update(moves.length, moves.length ? { moves, ...settings } : null, false);
  if (coach) schedule();
};
order.onclick = () => {
  order.setAttribute(
    "aria-pressed",
    String(order.getAttribute("aria-pressed") !== "true"),
  );
  paint();
};
paint();
if (coach) schedule();
if (puzzle) ui.update(moves.length, null, false);
else if (saved) {
  ui.update(moves.length, { moves, ...settings }, false);
  ui.resume();
}
