import { gamePath } from "../../platform/library";
import { hasRun as canContinue } from "../../platform/storage/progress";
import { $, header, root } from "../../shared/ui/base";
import { key, prefix, read } from "../../platform/storage/local";
import { dateKey, overview, totals } from "../../platform/statistics";
import {
  formatTime,
  type Game,
  gameDetails,
  metricFor,
  modeName,
} from "../../platform/catalog";
import "./style.css";

function duration(ms: number) {
  const seconds = Math.floor(ms / 1000);
  if (!seconds) return ms > 0 ? "不足 1 秒" : "0 秒";
  if (seconds < 60) return seconds + " 秒";
  if (seconds < 3600)
    return Math.floor(seconds / 60) + " 分 " + (seconds % 60) + " 秒";
  return (
    Math.floor(seconds / 3600) +
    " 小时 " +
    (Math.floor(seconds / 60) % 60) +
    " 分"
  );
}
function result(id: Game, metric: string, mode: string) {
  if (metric === "wins") {
    const { win, draw, loss } = read(key(id, "results", mode), {
      win: 0,
      draw: 0,
      loss: 0,
    });
    const all = win + draw + loss;
    if (mode === "local" && id === "connect-four")
      return all ? `红 ${win} 胜 · 黄 ${loss} 胜 · ${draw} 平` : "暂无对局";
    if (mode === "local")
      return all ? `黑 ${win} 胜 · 白 ${loss} 胜 · ${draw} 平` : "暂无对局";
    return all
      ? `${win} 胜 ${draw} 平 ${loss} 负 · 胜率 ${Math.round((win * 100) / all)}%`
      : "暂无对局";
  }
  const best = read(key(id, "best", mode), 0);
  if (id === "minesweeper" && mode === "custom") return "按雷区分别计时";
  if (!best) return "暂无纪录";
  const record = gameDetails(id).record;
  if (record) return record.replace("{n}", String(best));
  if (metric === "levels") return "已通关 " + best + " 关";
  if (metric === "chapters") return "已完成 " + best + " 章";
  if (metric === "time") return "最快 " + formatTime(best);
  if (metric === "points") return "最高 " + best + " 分";
  const ms = read(key(id, "bestTime", mode), 0);
  return (
    "最少 " +
    best +
    (metric === "moves" ? " 步" : " 次") +
    (ms ? " · " + formatTime(Math.ceil(ms / 1000)) : "")
  );
}
header(true);
const { days, rows, rounds, ms } = overview();
const now = new Date();
function day(offset: number) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
}
let streak = 0;
for (let i = days[dateKey(now)] ? 0 : -1; days[dateKey(day(i))]; i--) streak++;
const week = Array.from({ length: 7 }, (_, i) => day(i - 6));
const times = week.map((d) => days[dateKey(d)] ?? 0);
const peak = Math.max(...times, 1);
const most = rows.reduce((a, b) => (a.ms >= b.ms ? a : b));
function entry(g: (typeof rows)[number]) {
  const modes = g.modes
    .map((m) => {
      const { mode, rounds } = m;
      const hasRun = canContinue(g.id, mode);

      const label = modeName(g.id, mode);
      const link = root + gamePath(g.id, mode);
      return `<a class="record" href="${link}"><div><strong>${label} ${result(g.id, metricFor(g, mode), mode)}</strong><small>${rounds} 局 · ${duration(totals(m))}</small></div><span class="${hasRun ? "resume" : ""}">${hasRun ? "继续" : "开玩"} ↗</span></a>`;
    })
    .join("");
  return `<section class="gameRow"><div class="label"><img loading="lazy" decoding="async" src="${root}${g.art}.svg" alt=""><h3>${g.title}</h3></div><div>${modes}</div></section>`;
}
$("main").insertAdjacentHTML(
  "beforeend",
  `
<div class="pageTitle"><h1>我的战绩</h1><button id="backup">备份与恢复</button></div>
<p id="backupError" role="alert"></p>
<div class="summary">
 <section class="passport"><img src="${root}cat.svg" alt=""><p>累计游玩</p><strong id="totalTime">${duration(ms)}</strong>
 <div class="figures"><div>已完成<b id="rounds">${rounds} 局</b></div><div>连续游玩<b>${streak} 天</b></div><div>玩得最久<b>${ms ? most.title : "—"}</b></div></div></section>
 <section class="chart"><h2>最近七天 <span>${duration(times.reduce((a, b) => a + b, 0))}</span></h2>
 <div class="week">${week.map((d, i) => `<button data-day="${i}" aria-label="${dateKey(d)}，${duration(times[i])}" aria-pressed="${i === 6}"><span><i style="height:${times[i] ? Math.max(9, (times[i] * 100) / peak) : 0}%"></i></span>${i === 6 ? "今天" : d.getMonth() + 1 + "/" + d.getDate()}</button>`).join("")}</div>
 <p role="status" id="day"></p></section>
</div>
<div class="subtitle"><h2>游戏纪录</h2><details><summary>统计说明</summary>
 <p>游玩时长和完成局数从 V1.1-A 开始统计，原有最佳纪录和四子棋胜平负继续保留。点击「继续」可接着上次的棋局或进度玩。</p>
 <p>有效操作或续玩后开始计时，暂停、看规则和切到后台不计时。中途重开只累计时长，正常结算才算一局。2048 合出目标后选择继续挑战仍算同一局。</p>
 <p>按设备当地日期统计。今天还没玩时，连续天数算到昨天。战绩只保存在本机浏览器，换设备前请先导出备份。</p>
 </details></div>
<div class="records">${rows.map(entry).join("")}</div>
<p class="note">局数与时长从 V1.1-A 开始记录，保留旧版最佳成绩。存档仅保存在本机浏览器。</p>
`,
);
function focusDay(index: number) {
  document
    .querySelectorAll(".week button")
    .forEach((b, i) => b.setAttribute("aria-pressed", String(index === i)));
  $("#day").textContent =
    dateKey(week[index]) +
    " · " +
    (times[index] ? duration(times[index]) : "还没有游玩记录");
}
focusDay(6);
document
  .querySelectorAll<HTMLButtonElement>(".week button")
  .forEach((b, i) => (b.onclick = () => focusDay(i)));
const backup = $<HTMLButtonElement>("#backup");
async function openBackup() {
  $("#backupError").textContent = "";
  backup.disabled = true;
  backup.textContent = "正在加载…";
  let panel;
  try {
    panel = await import("./backup-panel");
  } catch {
    $("#backupError").textContent = "备份工具加载失败，请刷新页面后重试。";
    return;
  } finally {
    backup.disabled = false;
    backup.textContent = "备份与恢复";
  }
  const open = panel.mountBackup();
  backup.onclick = open;
  open();
}
backup.onclick = openBackup;
if (history.state?.restored) void openBackup();
window.addEventListener("storage", (e) => {
  if (!document.querySelector("#manage[open]") && e.key?.startsWith(prefix))
    location.reload();
});
window.onpageshow = (e) => {
  if (e.persisted) location.reload();
};
