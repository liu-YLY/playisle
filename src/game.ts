import { header, key, read, write, $, games, type Game } from "./base";
export function page(
  id: Game,
  tip: string,
  rules: string,
  restart: () => void,
) {
  const cat = id === "catch-cat";
  header(true);
  write("recent", id);
  let best = read(key(id, "best"), 0);
  $("main").insertAdjacentHTML(
    "beforeend",
    `<div class="game ${cat ? "cat" : "numbers"}">
 <section class="intro"><h1>${games[id]}</h1><div class="stats"><div>${cat ? "步数" : "得分"}<strong id="score">0</strong></div><div>${cat ? "最少步数" : "最高分"}<strong id="best">${best || "—"}</strong></div></div></section>
 <section id="board" aria-label="${games[id]}棋盘"></section>
 <p id="tip" role="status">${tip}</p>
 <div class="controls">${cat ? '<button id="undo">撤销</button>' : ""}<button id="pause">暂停</button><button id="restart">新开一局</button><button id="help">规则</button><button id="full">全屏</button></div>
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
  function pause() {
    if (!dialog.open)
      ask(
        "已暂停",
        "回来后可以接着这一局玩。",
        { 继续游戏: close, 返回大厅: () => location.assign("/") },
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
    update(score: number, state: unknown, record: boolean) {
      $("#score").textContent = String(score);
      if (record && (!best || (cat ? score < best : score > best))) {
        best = score;
        write(key(id, "best"), best);
        $("#best").textContent = String(best);
      }
      write(key(id, "run"), state);
    },
    end(title: string, text: string) {
      ask(title, text, {
        再来一局: restart,
        返回大厅: () => location.assign("/"),
      });
    },
  };
}
