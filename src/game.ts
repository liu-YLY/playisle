import { root, header, key, read, write, $ } from "./base";
import { catalog, formatTime, type Game } from "./catalog";
export function page(
  id: Game,
  tip: string,
  rules: string,
  restart: () => void,
  options: { mode?: string; suspend?: () => void; resume?: () => void } = {},
) {
  const { title, art, metric } = catalog.find((g) => g.id === id)!;
  const value = (n: number) => (metric === "time" ? formatTime(n) : String(n));
  const labels = {
    pairs: ["尝试", "最少次数"],
    wins: ["本局手数", "累计胜局"],
    moves: ["步数", "最少步数"],
    points: ["得分", "最高分"],
    time: ["用时", "最快"],
  }[metric];
  const storageKey = (k: string) => key(id, k, options.mode);

  header(true);
  write("recent", id);
  let best = read(storageKey("best"), 0);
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
    options.suspend?.();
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
    if (!dialog.open && !document.hidden) options.resume?.();
  };
  window.addEventListener("pagehide", () => options.suspend?.());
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
    board: $("#board"),
    ask,
    blocked: () => dialog.open,
    resume() {
      ask(
        "继续上次的游戏？",
        "已保留上次的棋盘和成绩。",
        { 继续游戏: close, 新开一局: restart },
        close,
      );
    },
    update(score: number, state: unknown, record: boolean, result = score) {
      $("#score").textContent = value(score);
      if (
        record &&
        (!best ||
          (metric === "points" || metric === "wins"
            ? result > best
            : result < best))
      ) {
        best = result;
        write(storageKey("best"), best);
        $("#best").textContent = value(best);
      }
      write(storageKey("run"), state);
    },
    end(title: string, text: string) {
      ask(title, text, {
        再来一局: restart,
        返回大厅: () => location.assign(root),
      });
    },
  };
}
