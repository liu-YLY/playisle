import { completion, dailySeed, refreshAtMidnight } from "../../platform/daily";
import { dateKey } from "../../platform/statistics";
import { gamePath, library, type Slot } from "../../platform/library";
import { $, header, key, read, root, write } from "../../shared/ui/base";
import {
  catalog,
  defaultMode,
  formatTime,
  type Game,
  metricFor,
  modeName,
} from "../../platform/catalog";
import { motionControl } from "../../shared/ui/motion";
import "./style.css";
function card(
  game: (typeof catalog)[number],
  index: number,
  favorites: Game[],
  progress: Slot[],
  selected?: string,
) {
  const { id, title, art, color } = game;
  const mode = selected ?? read<string>(id + ":mode", defaultMode(id));
  const metric = metricFor(game, mode);
  const best = read(key(id, "best", mode), 0);
  const saved = progress.some((s) => s.game.id === id && s.mode === mode);
  const record = game.record
    ? game.record.replace("{n}", String(best))
    : metric === "chapters"
      ? "已完成 " + best + " 章"
      : metric === "levels"
        ? "通关 " + best + " 关"
        : metric === "pairs"
          ? "最少 " + best + " 次"
          : metric === "wins"
            ? (mode === "local"
                ? id === "connect-four"
                  ? "红棋 "
                  : "黑棋 "
                : modeName(id, mode) + " 赢了 ") +
              best +
              " 局"
            : metric === "time"
              ? modeName(id, mode) + " " + formatTime(best)
              : metric === "moves"
                ? "最少 " + best + " 步"
                : "最高 " + best + " 分";
  const tag = saved ? "继续游戏" : index === 0 ? "★ 本期推荐" : "";
  const favorite = favorites.includes(id);
  return `<div class="card ${color}"><a href="${root}${gamePath(id, selected)}">${tag ? '<span class="tag">' + tag + "</span>" : ""}
 <img ${index >= 6 ? 'loading="lazy"' : ""} decoding="async" src="${root}${art}.svg" alt=""><div><h2>${title}</h2>${best ? "<p>" + record + "</p>" : index === 0 && game.featuredNote ? "<p>" + game.featuredNote + "</p>" : ""}</div><b>↗</b></a>
 <button data-favorite="${id}" aria-pressed="${favorite}" aria-label="收藏${title}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21S2 15 2 8.5C2 3 9 1 12 6c3-5 10-3 10 2.5C22 15 12 21 12 21Z"/></svg></button></div>`;
}
function shortcut({ game, mode, slot }: Slot) {
  const { title, id, art, color } = game;
  const label =
    metricFor(game, mode) === "levels"
      ? "第 " + (read(slot, { level: 0 }).level + 1) + " 关"
      : modeName(id, mode);
  return `<a href="${root}${gamePath(id, mode)}"><span class="${color}"><img alt="" src="${root}${art}.svg"></span><strong>${title}</strong>${label ? "<small>" + label + "</small>" : ""}<b aria-hidden="true">▶</b></a>`;
}
function dailyPanel(progress: Slot[]) {
  const seed = dailySeed(dateKey(new Date()));
  const challenges = catalog
    .filter((game) => typeof game.daily === "number")
    .sort((a, b) => Number(a.daily) - Number(b.daily));
  const bonus = catalog.filter((game) => game.daily === "bonus");
  if (!challenges.length && !bonus.length) return "";
  function item(game: (typeof catalog)[number], extra = false) {
    const { id, title, art, bonusLabel } = game;
    const done = completion(id, seed);
    const active = progress.some((s) => s.game.id === id && s.mode === "daily");
    const status = done
      ? "✓ " + formatTime(done.seconds) + (done.assisted ? " · 提示" : "")
      : active
        ? "继续"
        : extra
          ? "选玩"
          : "开始";
    return `<a href="${root}${gamePath(id, "daily")}" data-daily="${id}" class="${extra ? "extra" : ""} ${done ? "completed" : ""}"><img src="${root}${art}.svg" alt=""><strong>${extra ? (bonusLabel ?? title) : title}</strong><span>${status}</span></a>`;
  }
  const count = challenges.filter(({ id }) => completion(id, seed)).length;
  const progressLabel = challenges.length
    ? `<small>${count}/${challenges.length}</small>`
    : "";
  return `<section class="dailyPanel" aria-label="今日挑战"><h2>今日挑战 ${progressLabel}</h2>${challenges.map((game) => item(game)).join("")}${bonus.map((game) => item(game, true)).join("")}</section>`;
}
function render() {
  header();
  $(".tools").insertAdjacentHTML(
    "afterbegin",
    `<a class="profileLink" href="${root}stats/">我的战绩</a>`,
  );
  const { recent, progress } = library();
  let favorites = read<Game[]>("favorites", []);
  $(".tools").insertAdjacentHTML(
    "beforebegin",
    '<nav aria-label="游戏分类"></nav>',
  );
  $("main").insertAdjacentHTML(
    "beforeend",
    `
 ${dailyPanel(progress)}
 ${progress.length ? `<section class="shelf"><div class="shelfHead"><h2>继续游戏</h2><button id="expand" aria-expanded="false" aria-controls="runs">全部进度 (${progress.length}) ↓</button></div><div id="runs">${progress.map(shortcut).join("")}</div></section>` : ""}
 <section class="wall"></section>
 <footer><span>进度保存在本机浏览器</span><label class="motionSetting"><input id="motion" type="checkbox">减少动画</label><a href="${root}credits/">关于小玩岛</a></footer>`,
  );
  motionControl($<HTMLInputElement>("#motion"));
  const wall = $(".wall");
  const shelf = document.querySelector<HTMLElement>(".shelf");
  if (shelf) {
    const expand = $("#expand");
    expand.hidden = progress.length <= 3;
    expand.onclick = () => {
      const open = shelf.classList.toggle("expanded");
      expand.setAttribute("aria-expanded", String(open));
      expand.textContent = open
        ? "收起 ↑"
        : "全部进度 (" + progress.length + ") ↓";
    };
  }
  function show(name: string) {
    const all = name === "全部",
      isRecent = name === "最近";
    const daily = document.querySelector<HTMLElement>(".dailyPanel");
    if (daily) daily.hidden = !all;
    if (shelf) shelf.hidden = !all;
    const games = isRecent
      ? recent.map((s) => s.game)
      : catalog.filter(
          (g) =>
            all ||
            g.category === name ||
            (name === "收藏" && favorites.includes(g.id)),
        );
    wall.classList.toggle("featured", all);
    wall.innerHTML = games
      .map((g, i) =>
        card(
          g,
          all ? i : -1,
          favorites,
          progress,
          isRecent ? recent[i].mode : undefined,
        ),
      )
      .join("");
    if (!games.length) {
      wall.innerHTML = `<div class="empty"><h2>${isRecent ? "还没有游玩记录" : "还没有收藏"}</h2><p>${isRecent ? "玩过的游戏会按最近游玩的顺序出现在这里。" : "点游戏卡片右上角的爱心，就能在这里找到它。"}</p><button>去选游戏</button></div>`;
      $(".empty button").onclick = () => show("全部");
    }
    if (all) {
      wall.insertAdjacentHTML(
        "beforeend",
        `<button class="card dice" aria-label="随机玩一款"><img src="${root}dice.svg" alt=""><div><h2>手气不错</h2></div><b>↗</b></button>`,
      );
      $(".dice").onclick = () =>
        location.assign(
          root +
            gamePath(catalog[Math.floor(Math.random() * catalog.length)].id),
        );
    }
    wall.querySelectorAll<HTMLButtonElement>("[data-favorite]").forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.favorite as Game;
        favorites = read<Game[]>("favorites", []);
        const add = !favorites.includes(id);
        favorites = add
          ? [id, ...favorites]
          : favorites.filter((g) => g !== id);
        write("favorites", favorites);
        b.setAttribute("aria-pressed", String(add));
        if (name === "收藏") show(name);
      };
    });
    document
      .querySelectorAll("nav button")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.textContent === name)),
      );
  }
  for (const name of [
    "全部",
    ...new Set(catalog.map((g) => g.category)),
    "收藏",
    "最近",
  ]) {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = () => show(name);
    $("nav").append(b);
  }
  show("全部");
}
refreshAtMidnight();
render();
window.onpageshow = (e) => {
  if (e.persisted) location.reload();
};
