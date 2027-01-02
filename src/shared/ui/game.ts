import { stopTone } from "../audio/tone";
import { motionControl } from "./motion";
import { hasShortcutModifier } from "../input/keyboard";
import { watchRun } from "../../platform/storage/local";
import { played } from "../../platform/library";
import { dateKey, session } from "../../platform/statistics";
import type { Metric } from "../../platform/game-manifest";
import { $, header, key, read, root, write } from "./base";
import {
  formatTime,
  type Game,
  gameDetails,
  metricFor,
  modeName,
} from "../../platform/catalog";

type Timer = ReturnType<typeof session>;

type ShellConfig = {
  title: string;
  art: string;
  gameLabel: string;
  labels: [string, string];
  bestLabel?: string;
  metric: Metric | null;
  value: (n: number) => string;
  best: number;
  tip: string;
  rules: string;
  story: boolean;
  practice: boolean;
  storageKey: ((kind: string) => string) | null;
  stats: Timer | null;
  newGame: () => void;
  track?: () => void;
  record?: () => boolean;
  beforeRestart?: () => void;
  suspend?: () => void;
  resume?: () => void;
};

export function gameShell(config: ShellConfig) {
  const { title, art, labels, value, storageKey } = config;
  const story = config.story;
  if (storageKey) watchRun(storageKey("run"));
  const stats = config.stats;
  let tracked = false;
  function restart() {
    config.beforeRestart?.();
    stats?.reset();
    config.newGame();
  }
  function suspend() {
    tracked = false;
    stats?.pause();
    config.suspend?.();
  }
  function track() {
    if (!tracked && !config.practice) {
      config.track?.();
      tracked = true;
    }
  }
  function start() {
    track();
    stats?.start();
  }
  header(true);
  const pauseLabel = 'aria-keyshortcuts="P" title="暂停或继续 (P)"';
  $(".tools").insertAdjacentHTML(
    "beforeend",
    `<button class="compactPause" ${pauseLabel}>暂停</button>`,
  );
  $("main").insertAdjacentHTML(
    "beforeend",
    `<div class="game ${art}">
 <section class="intro"><h1>${title}</h1><div class="stats"><div>${labels[0]}<strong id="score">0</strong></div><div>${config.bestLabel ?? labels[1]}<strong id="best">${config.best ? value(config.best) : "—"}</strong></div></div></section>
 <section id="board" aria-label="${story ? "当前故事场景" : title + "棋盘"}" aria-describedby="tip"></section>
 <p id="tip" role="status">${config.tip}</p>
 <div class="controls"><button id="pause" ${pauseLabel}>暂停</button><button id="restart">新开一局</button><button id="help">规则</button><button id="full">全屏</button></div>
 <dialog aria-labelledby="promptTitle" aria-describedby="promptBody">
 <span class="gameLabel"></span><h2 id="promptTitle"></h2><p id="promptBody"></p>
 <div class="pauseSettings" hidden>
 <label><input id="pauseAudio" type="checkbox">音效</label>
 <label><input id="motion" type="checkbox">减少动画</label>
 <label><input id="focusPlay" type="checkbox">专注模式</label>
 </div>
 <div class="choices"></div></dialog></div>`,
  );
  const dialog = $<HTMLDialogElement>("dialog");
  const audio = $<HTMLInputElement>("#pauseAudio");
  audio.onchange = () => $("#sound").click();
  motionControl($<HTMLInputElement>("#motion"));
  const focusPlay = $<HTMLInputElement>("#focusPlay");
  focusPlay.onchange = () =>
    document.body.classList.toggle("focusPlay", focusPlay.checked);
  let cancel = () => {};
  let pauseTrigger: HTMLElement | null = null;
  let restoreFocus: HTMLElement | null = null;
  function restoreOpener() {
    const opener = restoreFocus;
    restoreFocus = null;
    if (
      opener &&
      opener.isConnected &&
      opener.getClientRects().length &&
      document.activeElement === document.body
    )
      opener.focus({ preventScroll: true });
  }
  function ask(
    title: string,
    message: string,
    actions: Record<string, () => void>,
    esc?: () => void,
    kind: "prompt" | "pause" | "result" | "confirm" = "prompt",
  ) {
    const wasOpen = dialog.open;
    suspend();
    // Suspending a final nonogram stroke can itself open the result dialog.
    if (!wasOpen && dialog.open) return;
    dialog.dataset.kind = kind;
    const record = kind === "result" && Boolean(config.record?.());
    $(".gameLabel").textContent = record
      ? "★ 新纪录 · " + config.gameLabel
      : config.gameLabel;
    $(".gameLabel").classList.toggle("newBest", record);
    $(".pauseSettings").hidden = kind !== "pause";
    audio.checked = $("#sound").getAttribute("aria-pressed") === "true";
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
        restoreOpener();
      };
      box.append(btn);
    }
    cancel = esc ?? (() => {});
    if (!dialog.open) {
      restoreFocus =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      dialog.showModal();
    }
    const focus =
      kind === "confirm" ? box.lastElementChild : box.firstElementChild;
    if (focus instanceof HTMLButtonElement) focus.focus();
  }
  dialog.oncancel = (e) => {
    e.preventDefault();
    cancel();
    restoreOpener();
  };
  function close() {
    dialog.close();
  }
  dialog.onclose = () => {
    if (!dialog.open && !document.hidden) {
      if (
        dialog.dataset.kind === "pause" &&
        pauseTrigger &&
        !pauseTrigger.getClientRects().length
      ) {
        const footerPause = $("#pause");
        (footerPause.getClientRects().length
          ? footerPause
          : $(".compactPause")
        ).focus();
      }
      pauseTrigger = null;
      restoreFocus = null;
      stats?.resume();
      config.resume?.();
    }
  };
  window.addEventListener("pagehide", suspend);
  function pause() {
    if (!dialog.open) {
      const trigger = document.activeElement;
      pauseTrigger =
        trigger instanceof HTMLElement &&
        trigger.matches("#pause, .compactPause")
          ? trigger
          : null;
      ask(
        "已暂停",
        "点击「继续游戏」或按 P 键返回。",
        { 继续游戏: close, 返回大厅: () => location.assign(root) },
        close,
        "pause",
      );
      if (dialog.dataset.kind === "pause") stopTone();
    }
  }
  window.addEventListener("keydown", (e) => {
    if (
      e.key.toLowerCase() !== "p" ||
      e.repeat ||
      hasShortcutModifier(e) ||
      e.isComposing ||
      e.target instanceof HTMLSelectElement ||
      (e.target instanceof HTMLInputElement && e.target.type !== "checkbox")
    )
      return;
    if (!dialog.open) pause();
    else if (dialog.dataset.kind === "pause") close();
  });
  $("#pause").onclick = pause;
  $(".compactPause").onclick = pause;
  function confirmSwitch(title: string, message: string, apply: () => void) {
    ask(title, message, { 切换: apply, 取消: close }, close, "confirm");
  }
  function confirmRestart(back: () => void) {
    ask(
      "重新开始？",
      "重新开始会丢失本局进度，已获得的纪录会保留。",
      { 新开一局: restart, 取消: back },
      back,
      "confirm",
    );
  }
  $("#restart").onclick = () => confirmRestart(close);
  $("#help").onclick = () =>
    ask("玩法说明", config.rules, { 知道了: close }, close);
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
    confirmSwitch,
    blocked: () => dialog.open,
    resume: function resume(started = true) {
      function proceed() {
        close();
        track();
        if (started) stats?.start();
      }
      ask(
        "继续上次的游戏？",
        story ? "已保留上次的故事进度和线索。" : "已保留上次的棋盘和成绩。",
        {
          继续游戏: proceed,
          新开一局: () => confirmRestart(() => resume(started)),
        },
        proceed,
      );
    },
  };
}

export function page(
  id: Game,
  tip: string,
  rules: string,
  newGame: () => void,
  options: {
    bestLabel?: string;
    labels?: [string, string];
    practice?: boolean;
    review?: (back: () => void) => void;
    mode?: string;
    suspend?: () => void;
    resume?: () => void;
  } = {},
) {
  const game = gameDetails(id);
  const { title, art } = game;
  const metric = metricFor(game, options.mode);
  const story = metric === "chapters";
  const value = (n: number) => (metric === "time" ? formatTime(n) : String(n));
  const labels =
    options.labels ??
    ({
      levels: [game.metric === "points" ? "得分" : "步数", "已通关"],
      chapters: ["本局进度", "已完成章节"],
      pairs: ["尝试", "最少次数"],
      wins: [
        "本局手数",
        options.mode === "local"
          ? id === "connect-four"
            ? "红棋胜局"
            : "黑棋胜局"
          : "累计胜局",
      ],
      moves: ["步数", "最少步数"],
      points: ["得分", "最高分"],
      time: ["用时", "最快"],
    }[metric] as [string, string]);
  const storageKey = (k: string) => key(id, k, options.mode);

  const openedOn = options.mode === "daily" ? dateKey(new Date()) : null;
  const stats = options.practice ? null : session(id, options.mode);
  let improved = false;
  let best = options.practice ? 0 : read(storageKey("best"), 0);
  const gameLabel = [
    title,
    options.practice ? "练习" : modeName(id, options.mode ?? "classic"),
  ]
    .filter(Boolean)
    .join(" · ");
  const shell = gameShell({
    title,
    art,
    gameLabel,
    labels,
    bestLabel: options.bestLabel,
    metric,
    value,
    best,
    tip,
    rules,
    story,
    practice: Boolean(options.practice),
    storageKey: options.practice ? null : storageKey,
    stats,
    newGame,
    track: () => played(id, options.mode),
    record: () => improved,
    beforeRestart: () => {
      improved = false;
    },
    suspend: options.suspend,
    resume: options.resume,
  });
  const recordBest = (result: number) => {
    if (result <= 0) return false;
    if (!best) return true;
    return metric === "levels" ||
      story ||
      metric === "points" ||
      metric === "wins"
      ? result > best
      : result < best;
  };
  return {
    ...shell,
    update(score: number, state: unknown, record: boolean, result = score) {
      $("#score").textContent = value(score);
      if (options.practice) return;
      if (record) best = read(storageKey("best"), best);
      if (record && recordBest(result)) {
        best = result;
        if (
          write(storageKey("best"), best) &&
          metric !== "wins" &&
          metric !== "levels" &&
          !story
        )
          improved = true;
      }
      if (record && best) $("#best").textContent = value(best);
      // A sleeping tab may close after another tab starts the next daily puzzle.
      if (!openedOn || openedOn === dateKey(new Date()))
        write(storageKey("run"), state);
    },
    end(title: string, text: string, nextMode?: string) {
      stats?.finish();
      const review = options.review;
      function show() {
        shell.ask(
          title,
          text,
          {
            ...(nextMode
              ? {
                  下一关: () => location.assign("?mode=" + nextMode),
                  再玩本关: shell.restart,
                }
              : { 再来一局: shell.restart }),
            ...(review ? { 复盘: () => review(show) } : {}),
            返回大厅: () => location.assign(root),
          },
          undefined,
          "result",
        );
      }
      show();
    },
  };
}
