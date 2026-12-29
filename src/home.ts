import { header, read, key, $, games, type Game } from "./base";
function card(id: Game) {
  const cat = id === "catch-cat",
    best = read(key(id, "best"), 0),
    saved = read(key(id, "run"), null);
  return `<a class="card ${cat ? "purple" : "yellow"}" href="/play/${id}/">
 <span class="tag">${saved ? "继续游戏" : cat ? "★ 今日推荐" : "经典益智"}</span>
 <img src="/${cat ? "cat" : "numbers"}.svg" alt="">
 <div><h2>${games[id]}</h2><p>${best ? (cat ? "最少 " + best + " 步" : "最高 " + best + " 分") : cat ? "堵住出路，别让小猫溜走！" : "滑动方块，合成 2048"}</p></div><b>↗</b></a>`;
}
function render() {
  header();
  const recent = read<Game | null>("recent", null);
  $("main").insertAdjacentHTML(
    "beforeend",
    `<section class="wall">${card("catch-cat")}${card("2048")}
 <button class="card dice"><img src="/dice.svg" alt=""><div><h2>手气不错</h2><p>随机选一款</p></div><b>↗</b></button></section>
 <footer>${recent ? `<a href="/play/${recent}/">最近玩过 · ${games[recent]} ↗</a>` : "<span>进度保存在本机浏览器</span>"}<a href="/credits/">关于小玩岛</a></footer>`,
  );
  $(".dice").onclick = () =>
    location.assign(Math.random() < 0.5 ? "/play/2048/" : "/play/catch-cat/");
}
render();
window.onpageshow = (e) => {
  if (e.persisted) render();
};
