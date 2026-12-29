import { header, $ } from "./base";
header(true);
$("main").insertAdjacentHTML(
  "beforeend",
  `<article><h1>关于小玩岛</h1><p>V0.1 · 两款单机小游戏。进度和成绩保存在当前浏览器，清除网站数据会移除记录。</p>
<h2>玩法与算法参考</h2>
<p>建站灵感来自 <a href="https://budingu.com/play/trap-pony/">Trap Pony</a> 的围堵玩法。</p><p>围住小猫参考 <a href="https://github.com/ganlvtech/phaser-catch-the-cat/tree/75b67f97a405dd5b0fc8a48d8f647efb72f070a3">ganlvtech/phaser-catch-the-cat</a> 中的六邻格、出口距离与路线数。2048 参考 <a href="https://github.com/gabrielecirulli/2048/tree/478b6ec346e3787f589e4af751378d06ded4cbbc">gabrielecirulli/2048</a> 中的移动、合并与计分规则。本版重新编写游戏逻辑，使用小玩岛原创插画。</p>
<p><a href="https://github.com/liu-YLY/playisle">小玩岛源码与 MIT 许可</a></p><p>上游项目许可声明</p><a href="/cat-license.txt">围住小猫 · MIT</a>　<a href="/2048-license.txt">2048 · MIT</a></article>`,
);
