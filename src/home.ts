import { header, read, key, $ } from "./base";
import { catalog, formatTime, type Game } from "./catalog";
import "./home.css";
function card(game: (typeof catalog)[number], index: number) {
  const { id, title, art, color, metric } = game;
  const mode = read<string>(id + ":mode", "classic");
  const best = read(key(id, "best", mode), 0);
  const saved = read(key(id, "run", mode), null);
  const record =
    metric === "time"
      ? (mode === "medium" ? "中级 " : "初级 ") + formatTime(best)
      : metric === "moves"
        ? "最少 " + best + " 步"
        : "最高 " + best + " 分";
  const tag = saved ? "继续游戏" : index === 0 ? "★ 本期推荐" : "";
  return `<a class="card ${color}" href="/play/${id}/">${tag ? '<span class="tag">' + tag + "</span>" : ""}
 <img src="/${art}.svg" alt=""><div><h2>${title}</h2>${best ? "<p>" + record + "</p>" : index === 0 ? "<p>吃掉苹果，挑战更长的自己！</p>" : ""}</div><b>↗</b></a>`;
}
function render() {
  header();
  const recent = catalog.find(
    (g) => g.id === read<Game | null>("recent", null),
  );
  $(".tools").insertAdjacentHTML(
    "afterbegin",
    '<button class="dice"><img src="/dice.svg" alt="">随机玩</button>',
  );
  $("main").insertAdjacentHTML(
    "beforeend",
    `<section class="wall">${catalog.map(card).join("")}</section>
 <footer>${recent ? `<a href="/play/${recent.id}/">最近玩过 · ${recent.title} ↗</a>` : "<span>进度保存在本机浏览器</span>"}<a href="/credits/">关于小玩岛</a></footer>`,
  );
  $(".dice").onclick = () =>
    location.assign(
      "/play/" + catalog[Math.floor(Math.random() * catalog.length)].id + "/",
    );
}
render();
window.onpageshow = (e) => {
  if (e.persisted) render();
};
