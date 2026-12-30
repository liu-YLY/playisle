import { hasRun } from "./platform/daily";
import { root, header, read, key, $ } from "./base";
import {
  catalog,
  modeName,
  defaultMode,
  formatTime,
  type Game,
} from "./catalog";
import "./home.css";
function card(game: (typeof catalog)[number], index: number) {
  const { id, title, art, color, metric } = game;
  const mode = read<string>(id + ":mode", defaultMode(id));
  const best = read(key(id, "best", mode), 0);
  const saved = hasRun(id, mode);
  const record =
    metric === "levels"
      ? "通关 " + best + " 关"
      : metric === "pairs"
        ? "最少 " + best + " 次"
        : metric === "wins"
          ? (mode === "local" ? "黑棋 " : modeName(id, mode) + " 赢了 ") +
            best +
            " 局"
          : metric === "time"
            ? modeName(id, mode) + " " + formatTime(best)
            : metric === "moves"
              ? "最少 " + best + " 步"
              : "最高 " + best + " 分";
  const tag = saved ? "继续游戏" : index === 0 ? "★ 本期推荐" : "";
  return `<a class="card ${color}" href="${root}play/${id}/">${tag ? '<span class="tag">' + tag + "</span>" : ""}
 <img src="${root}${art}.svg" alt=""><div><h2>${title}</h2>${best ? "<p>" + record + "</p>" : index === 0 ? "<p>堵住出路，别让小猫溜走！</p>" : ""}</div><b>↗</b></a>`;
}
function render() {
  header();
  $(".tools").insertAdjacentHTML(
    "afterbegin",
    `<a class="profileLink" href="${root}stats/">我的战绩</a>`,
  );
  const recent = catalog.find(
    (g) => g.id === read<Game | null>("recent", null),
  );
  $(".tools").insertAdjacentHTML(
    "beforebegin",
    '<nav aria-label="游戏分类"></nav>',
  );
  $("main").insertAdjacentHTML(
    "beforeend",
    `<section class="wall"></section>
  <footer>${recent ? `<a href="${root}play/${recent.id}/">最近玩过 · ${recent.title} ↗</a>` : "<span>进度保存在本机浏览器</span>"}<a href="${root}credits/">关于小玩岛</a></footer>`,
  );
  const wall = $(".wall");
  function show(category: string) {
    const all = category === "全部";
    wall.classList.toggle("featured", all);
    const list = catalog.filter((g) => all || g.category === category);
    wall.innerHTML = list.map((g, i) => card(g, all ? i : -1)).join("");
    if (all) {
      wall.insertAdjacentHTML(
        "beforeend",
        `<button class="card dice" aria-label="随机玩一款"><img src="${root}dice.svg" alt=""><div><h2>手气不错</h2></div><b>↗</b></button>`,
      );
      $(".dice").onclick = () =>
        location.assign(
          root +
            "play/" +
            catalog[Math.floor(Math.random() * catalog.length)].id +
            "/",
        );
    }
    document
      .querySelectorAll("nav button")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.textContent === category)),
      );
  }
  for (const name of ["全部", ...new Set(catalog.map((g) => g.category))]) {
    const button = document.createElement("button");
    button.textContent = name;
    button.onclick = () => show(name);
    $("nav").append(button);
  }
  show("全部");
}
render();
window.onpageshow = (e) => {
  if (e.persisted) render();
};
