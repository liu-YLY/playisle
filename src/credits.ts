import { header, $ } from "./base";
header(true);
$("main").insertAdjacentHTML(
  "beforeend",
  `<article><h1>关于小玩岛</h1><p>V0.2 · 五款单机小游戏。进度和成绩保存在当前浏览器，清除网站数据会移除记录。</p>
<h2>玩法与算法参考</h2>
<p>建站灵感来自 <a href="https://budingu.com/play/trap-pony/">Trap Pony</a> 的围堵玩法。</p><p>围住小猫参考 <a href="https://github.com/ganlvtech/phaser-catch-the-cat/tree/75b67f97a405dd5b0fc8a48d8f647efb72f070a3">ganlvtech/phaser-catch-the-cat</a> 中的六邻格、出口距离与路线数。2048 参考 <a href="https://github.com/gabrielecirulli/2048/tree/478b6ec346e3787f589e4af751378d06ded4cbbc">gabrielecirulli/2048</a> 中的移动、合并与计分规则。本版重新编写游戏逻辑，使用小玩岛原创插画。</p>
<p>贪吃蛇参考 <a href="https://github.com/matiasbeckerle/snake/tree/8b806166f751e6d17f3173ebb8961c8ee59f5f2f">matiasbeckerle/snake</a> 的网格移动、吃食物和加速。<a href="https://github.com/matiasbeckerle/snake/blob/8b806166f751e6d17f3173ebb8961c8ee59f5f2f/js/snake.js">MIT 声明</a></p>
<p>扫雷参考 <a href="https://github.com/BrandonDusseau/minesweeper-classic/tree/53b2b012edd03afdb46462379c00990240a3bb7b">BrandonDusseau/minesweeper-classic</a> 的首击安全、邻雷计数和空白展开。<a href="https://github.com/BrandonDusseau/minesweeper-classic/blob/53b2b012edd03afdb46462379c00990240a3bb7b/LICENSE">MIT 声明</a></p>
<p>数字华容道参考 <a href="https://github.com/krishealty/puzzle/tree/0f14b68170e84c4426b51603f14439883aa4a261">krishealty/puzzle</a> 的通过合法移动洗牌、同行同列移动。<a href="https://github.com/krishealty/puzzle/blob/0f14b68170e84c4426b51603f14439883aa4a261/LICENSE">MIT 声明</a></p>
<p><a href="https://github.com/liu-YLY/playisle">小玩岛源码与 MIT 许可</a></p><p>上游项目许可声明</p><a href="/cat-license.txt">围住小猫 · MIT</a>　<a href="/2048-license.txt">2048 · MIT</a></article>`,
);
