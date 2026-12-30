import { watchRun } from "../../platform/storage/local";
import { played } from "../../platform/library";
import { dateKey, session } from "../../platform/statistics";
import { $, header, key, read, root, write } from "./base";
import {
  catalog,
  formatTime,
  type Game,
  metricFor,
} from "../../platform/catalog";
export function page(
  id: Game,
  tip: string,
  rules: string,
  newGame: () => void,
  options: {
    practice?: boolean;
    mode?: string;
    suspend?: () => void;
    resume?: () => void;
  } = {},
) {
  const game = catalog.find((g) => g.id === id)!;
  const { title, art } = game;
  const metric = metricFor(game, options.mode);
  const value = (n: number) => (metric === "time" ? formatTime(n) : String(n));
  const labels = {
    levels: [game.metric === "points" ? "得分" : "步数", "已通关"],
    pairs: ["尝试", "最少次数"],
    wins: ["本局手数", options.mode === "local" ? "黑棋胜局" : "累计胜局"],
    moves: ["步数", "最少步数"],
    points: ["得分", "最高分"],
    time: ["用时", "最快"],
  }[metric];
  const storageKey = (k: string) => key(id, k, options.mode);

  if (!options.practice) watchRun(storageKey("run"));
  const openedOn = options.mode === "daily" ? dateKey(new Date()) : null;
  const stats = options.practice ? null : session(id, options.mode);
  let tracked = false;
  function restart() {
    stats?.reset();
    newGame();
  }
  function suspend() {
    tracked = false;
    stats?.pause();
    options.suspend?.();
  }
  function track() {
    if (!tracked && !options.practice) {
      played(id, options.mode);
      tracked = true;
    }
  }
  function start() {
    track();
    stats?.start();
  }
  header(true);
  let best = options.practice ? 0 : read(storageKey("best"), 0);
  $("main").insertAdjacentHTML(
    "beforeend",
    `<div class="game ${art}">
 <section class="intro"><h1>${title}</h1><div class="stats"><div>${labels[0]}<strong id="score">0</strong></div><div>${labels[1]}<strong id="best">${best ? value(best) : "—"}</strong></div></div></section>
 <section id="board" aria-label="${title}棋盘"></section>
 <p id="tip" role="status">${tip}</p>
 <div class="controls"><button id="pause">暂停</button><button id="restart">新开一局</button><button id="help">规则</button><button id="full">全屏</button></div>
 <dialog><h2></h2><p></p><div class="choices"></div></dialog></div>`,
  );
  const dialog = $<HTMLDialogElement>("dialog");
  let cancel = () => {};
  function ask(
    title: string,
    message: string,
    actions: Record<string, () => void>,
    esc?: () => void,
  ) {
    const wasOpen = dialog.open;
    suspend();
    // Suspending a final nonogram stroke can itself open the result dialog.
    if (!wasOpen && dialog.open) return;
    $("dialog h2").textContent = title;
    $("dialog p").textContent = message;
    const box = $(".choices");
    box.replaceChildren();
    for (const [label, fn] of Object.entries(actions)) {
      const btn = document.createElement("button");
      btn.textContent = label;
      btn.onclick = () => {
        dialog.close();
        fn();
      };
      box.append(btn);
    }
    cancel = esc ?? (() => {});
    if (!dialog.open) dialog.showModal();
    else $("dialog button").focus();
  }
  dialog.oncancel = (e) => {
    e.preventDefault();
    cancel();
  };
  function close() {
    dialog.close();
  }
  dialog.onclose = () => {
    if (!dialog.open && !document.hidden) {
      stats?.resume();
      options.resume?.();
    }
  };
  window.addEventListener("pagehide", suspend);
  function pause() {
    if (!dialog.open)
      ask(
        "已暂停",
        "回来后可以接着这一局玩。",
        { 继续游戏: close, 返回大厅: () => location.assign(root) },
        close,
      );
  }
  $("#pause").onclick = pause;
  $("#restart").onclick = () =>
    ask(
      "重新开始？",
      "当前这局的进度会被替换。",
      { 新开一局: restart, 取消: close },
      close,
    );
  $("#help").onclick = () => ask("玩法说明", rules, { 知道了: close }, close);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.onpageshow = (e) => {
    if (e.persisted) location.reload();
  };
  const full = $("#full");
  function sync() {
    full.textContent =
      document.fullscreenElement || document.body.classList.contains("wide")
        ? "退出全屏"
        : "全屏";
  }
  document.onfullscreenchange = sync;
  full.onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.fullscreenEnabled)
      await document.documentElement.requestFullscreen();
    else document.body.classList.toggle("wide");
    sync();
  };
  return {
    pause,
    start,
    track,
    finish: () => stats?.finish(),
    restart,
    board: $("#board"),
    ask,
    blocked: () => dialog.open,
    resume(started = true) {
      function proceed() {
        close();
        track();
        if (started) stats?.start();
      }
      ask(
        "继续上次的游戏？",
        "已保留上次的棋盘和成绩。",
        { 继续游戏: proceed, 新开一局: restart },
        proceed,
      );
    },
    update(score: number, state: unknown, record: boolean, result = score) {
      $("#score").textContent = value(score);
      if (options.practice) return;
      if (record) best = read(storageKey("best"), best);
      if (
        record &&
        (!best ||
          (metric === "levels" || metric === "points" || metric === "wins"
            ? result > best
            : result < best))
      ) {
        best = result;
        write(storageKey("best"), best);
      }
      if (record && best) $("#best").textContent = value(best);
      // A sleeping tab may close after another tab starts the next daily puzzle.
      if (!openedOn || openedOn === dateKey(new Date()))
        write(storageKey("run"), state);
    },
    end(title: string, text: string) {
      stats?.finish();
      ask(title, text, {
        再来一局: restart,
        返回大厅: () => location.assign(root),
      });
    },
  };
}
