import { $ } from "../../shared/ui/base";
import { isProgress } from "../../platform/storage/progress";
import { slots } from "../../platform/library";
import { allGames, catalog } from "../../platform/catalog";
import { dateKey } from "../../platform/statistics";
import {
  type Backup,
  parseBackup,
  previousBackup,
  restore,
  snapshot,
} from "../../platform/storage/backup";
export function mountBackup() {
  $("main").insertAdjacentHTML(
    "beforeend",
    `<dialog id="manage" aria-labelledby="dialogTitle">
<div class="pageTitle"><h2 id="dialogTitle">备份与恢复</h2><button id="close" aria-label="关闭">×</button></div>
<section id="actions"><p>将所有游戏的进度、纪录、统计和偏好保存为 JSON 文件。文件只在你的设备上处理。</p>
<button id="download">导出本机存档</button>
<button id="upload">从文件导入</button><input hidden type="file" id="file" accept=".json,application/json">
<button id="undo" hidden>恢复导入前的存档</button>
</section>
<section id="preview" hidden>
<p id="meta"></p><div id="comparison"></div>
<p>确认后将替换本机所有小玩岛存档，文件里没有的进度也会清除。导入前会自动保留一份本机备份，仅可撤回最近一次操作。</p>
<div class="choices"><button id="cancel">取消</button><button id="apply">确认替换</button></div></section>
<p id="message" role="alert"></p>
</dialog>`,
  );
  const modal = $<HTMLDialogElement>("#manage"),
    file = $<HTMLInputElement>("#file"),
    message = $("#message");
  function actions() {
    $("#actions").hidden = false;
    $("#preview").hidden = true;
    message.textContent = "";
    $("#dialogTitle").textContent = "备份与恢复";
    try {
      $("#undo").hidden = !previousBackup(localStorage);
    } catch {
      $("#undo").hidden = true;
    }
  }
  $("#close").onclick = () => modal.close();
  $("#cancel").onclick = actions;
  function showError(e: unknown) {
    message.textContent =
      e instanceof Error && e.constructor === Error
        ? e.message
        : "无法读取或保存数据，请检查存档文件和浏览器存储权限。";
  }
  $("#download").onclick = () => {
    try {
      const b = snapshot(localStorage);
      if (!Object.keys(b.data).length) throw Error("还没有可导出的存档。");
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(b, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "playisle-" + dateKey(new Date()) + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      message.textContent = "已生成备份，请妥善保管下载的文件。";
    } catch (e) {
      showError(e);
    }
  };
  function describe(b: Backup, title: string) {
    const ids = new Set<string>();
    let runs = 0,
      completed = 0;
    for (const { slot, game, mode } of slots) {
      if (isProgress(game.id, mode, b.data[slot])) {
        runs++;
        ids.add(game.id);
      }
    }
    for (const [k, v] of Object.entries(b.data)) {
      if (k.endsWith(":stats")) completed += (v as { rounds: number }).rounds;
    }
    const games = allGames.filter((g) => ids.has(g.id)).map((g) => g.title);
    const scores = Object.keys(b.data).filter((k) =>
      k.endsWith(":best"),
    ).length;
    const hidden = allGames
      .filter(
        (game) =>
          !catalog.includes(game) &&
          Object.keys(b.data).some((key) => key.startsWith(game.id + ":")),
      )
      .map(({ title }) => title);
    const note = hidden.length
      ? "<small>未启用的游戏也会恢复存档：" + hidden.join("、") + "</small>"
      : "";
    return `<div><b>${title}</b> · ${runs} 份进度 · ${scores} 项纪录 · ${completed} 局<small>${games.join("、") || "没有进行中的游戏"}</small>${note}</div>`;
  }
  function preview(b: Backup, undo = false) {
    const before = snapshot(localStorage);
    $("#dialogTitle").textContent = undo ? "恢复导入前的存档" : "导入预览";
    $("#actions").hidden = true;
    $("#preview").hidden = false;
    message.textContent = "";
    $("#meta").textContent =
      "备份时间 · " + new Date(b.createdAt).toLocaleString("zh-CN");
    $("#comparison").innerHTML =
      describe(before, "当前") + describe(b, "替换后");
    $("#cancel").focus();
    $("#apply").onclick = () => {
      try {
        restore(localStorage, b, before);
        history.replaceState({ restored: true }, "", location.href);
        location.reload();
      } catch (e) {
        showError(e);
      }
    };
  }
  $("#upload").onclick = () => {
    file.value = "";
    file.click();
  };
  file.onchange = async () => {
    const input = file.files?.[0];
    if (!input) return;
    try {
      const b = parseBackup(await input.text());
      if (modal.open) preview(b);
    } catch (e) {
      showError(e);
    }
  };
  $("#undo").onclick = () => {
    try {
      const b = previousBackup(localStorage);
      if (b) preview(b, true);
    } catch (e) {
      showError(e);
    }
  };
  return function open() {
    actions();
    modal.showModal();
    if (history.state?.restored) {
      message.textContent =
        "存档已恢复。可以关闭窗口查看战绩，或恢复上一次备份。";
      history.replaceState(null, "", location.pathname);
    }
  };
}
