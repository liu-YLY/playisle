import packageInfo from "../../../package.json" with { type: "json" };
import { catalog } from "../../platform/catalog";
import { $, header, root } from "../../shared/ui/base";
const version =
  "V" +
  packageInfo.version.replace(
    /\.0-([a-z])$/,
    (_, stage: string) => "-" + stage.toUpperCase(),
  );
header(true);
$("main").insertAdjacentHTML(
  "beforeend",
  `<article><h1>关于小玩岛</h1><p>${version} · ${catalog.length} 款单机小游戏。进度和成绩保存在当前浏览器。清除网站数据前，请先到<a href="${root}stats/">我的战绩</a>导出备份。</p>
<h2>玩法与算法参考</h2>
<p>《末版之前》和《回声井》是原创中文冒险，玩法分别参考 <a href="https://github.com/inkle/the-intercept">The Intercept</a> 的对话选择和 <a href="https://github.com/the-infocom-files/zork1">Zork I</a> 的地点与物品互动。</p>
<p>《三日停航》是小玩岛原创文字冒险。设计调研参考了 <a href="https://www.inklestudios.com/80days/">80 Days</a>、<a href="https://moralanxietystudio.com/presskit/roadwarden">Roadwarden</a> 和 <a href="https://store.steampowered.com/app/1578650/Citizen_Sleeper/">Citizen Sleeper</a>。</p>
<p>《闭馆之后》是小玩岛原创悬疑调查文字冒险，案件、人物、文本、规则和插画均为原创。</p>
<p>缤纷三消参考 <a href="https://github.com/remarkablegames/match3/tree/a8db5eab23b1a99fe505ba3bc1b57aabfc65ce56">remarkablegames/match3</a> 的交换、消除去重、重力与有效步检测。<a href="https://github.com/remarkablegames/match3/blob/a8db5eab23b1a99fe505ba3bc1b57aabfc65ce56/LICENSE">MIT 声明</a></p>
<p>建站灵感来自 <a href="https://budingu.com/play/trap-pony/">Trap Pony</a> 的围堵玩法。</p><p>围住小猫参考 <a href="https://github.com/ganlvtech/phaser-catch-the-cat/tree/75b67f97a405dd5b0fc8a48d8f647efb72f070a3">ganlvtech/phaser-catch-the-cat</a> 中的六邻格、出口距离与路线数。2048 参考 <a href="https://github.com/gabrielecirulli/2048/tree/478b6ec346e3787f589e4af751378d06ded4cbbc">gabrielecirulli/2048</a> 中的移动、合并与计分规则。本版重新编写游戏逻辑，使用小玩岛原创插画。</p>
<p>贪吃蛇参考 <a href="https://github.com/matiasbeckerle/snake/tree/8b806166f751e6d17f3173ebb8961c8ee59f5f2f">matiasbeckerle/snake</a> 的网格移动、吃食物和加速。<a href="https://github.com/matiasbeckerle/snake/blob/8b806166f751e6d17f3173ebb8961c8ee59f5f2f/js/snake.js">MIT 声明</a></p>
<p>扫雷参考 <a href="https://github.com/BrandonDusseau/minesweeper-classic/tree/53b2b012edd03afdb46462379c00990240a3bb7b">BrandonDusseau/minesweeper-classic</a> 的首击安全、邻雷计数和空白展开。<a href="https://github.com/BrandonDusseau/minesweeper-classic/blob/53b2b012edd03afdb46462379c00990240a3bb7b/LICENSE">MIT 声明</a></p>
<p>数字华容道参考 <a href="https://github.com/krishealty/puzzle/tree/0f14b68170e84c4426b51603f14439883aa4a261">krishealty/puzzle</a> 的合法洗牌与同行同列移动方式。<a href="https://github.com/krishealty/puzzle/blob/0f14b68170e84c4426b51603f14439883aa4a261/LICENSE">MIT 声明</a></p>
<p>记忆翻牌参考 <a href="https://github.com/taniarascia/memory/tree/4c991ddb6b7db2f72945b09d9c8e82af6356482b">taniarascia/memory</a> 的双份卡组、配对和延迟扣回。<a href="https://github.com/taniarascia/memory/blob/4c991ddb6b7db2f72945b09d9c8e82af6356482b/LICENSE">MIT 声明</a></p>
<p>岛屿飞行队参考 <a href="https://github.com/alfredang/spaceship-shooter-game/tree/64408260e2310d0bee419830bdbdef04e0c68dd3">alfredang/spaceship-shooter-game</a> 的波次与触控思路，README 标注 MIT。</p>
<p>打砖块参考 <a href="https://github.com/akshatjain02/Breakout/tree/4acd4fb33ea8e6da74eba53a6e7a4490d267ccf5">akshatjain02/Breakout</a> 的经典挡板玩法与碰撞处理。<a href="https://github.com/akshatjain02/Breakout/blob/4acd4fb33ea8e6da74eba53a6e7a4490d267ccf5/LICENSE">MIT 声明</a></p>
<p>四子棋参考 <a href="https://github.com/BanhmiDev/connect-four-js/tree/ad421c5dc509dea820b743a6cf3cd3adb078e426">BanhmiDev/connect-four-js</a> 的Minimax 与 Alpha-Beta 剪枝。<a href="https://github.com/BanhmiDev/connect-four-js/blob/ad421c5dc509dea820b743a6cf3cd3adb078e426/LICENSE.md">MIT 声明</a></p>
<p>彩虹泡泡参考 <a href="https://github.com/gamelabz/html5-game-bubble-shooter/tree/f4b68a97703447582b5acd85e994e6cd19abed1f">gamelabz/html5-game-bubble-shooter</a> 的交错网格、同色消除与悬空检测。<a href="https://github.com/gamelabz/html5-game-bubble-shooter/blob/f4b68a97703447582b5acd85e994e6cd19abed1f/LICENSE">MIT 声明</a></p>
<p>推箱子参考 <a href="https://github.com/taniarascia/sokoban/tree/23ee71c46566506d85445130c78dfae2b6347792">taniarascia/sokoban</a> 的网格地图与移动处理，关卡由小玩岛独立生成。<a href="https://github.com/taniarascia/sokoban/blob/23ee71c46566506d85445130c78dfae2b6347792/LICENSE">MIT 声明</a></p>
<p>黑白棋参考 Thomas Mattone 的 <a href="https://github.com/Luunynliny/ReversAi/tree/92c73750a82f740eac780f95c2f91a7d58001098">Luunynliny/ReversAi</a> 中的后台搜索、角点和行动力评估。<a href="https://github.com/Luunynliny/ReversAi/blob/92c73750a82f740eac780f95c2f91a7d58001098/LICENSE">MIT 声明</a></p>
<p>五子棋参考 <a href="https://github.com/mx-0-s/Gomoku/tree/669e4ed8b25de510fbe2f682dd5ef25a195d27d8">mx-0-s/Gomoku</a> 的自由五子棋规则、棋型评估与攻防选点。<a href="https://github.com/mx-0-s/Gomoku/blob/669e4ed8b25de510fbe2f682dd5ef25a195d27d8/LICENSE">MIT 声明</a></p>
<p>海岛连连看参考 <a href="https://github.com/gd4Ark/linkup/tree/b8b2585168fafeec35c570fc30bb410f00ccb575">gd4Ark/linkup</a> 的折线路径和死局检测思路。图标与游戏逻辑由小玩岛独立制作。<a href="https://github.com/gd4Ark/linkup/blob/b8b2585168fafeec35c570fc30bb410f00ccb575/LICENSE">MIT 声明</a></p>
<p>数织参考 Timon Kobusch 的 <a href="https://github.com/timonkobusch/nonogram/tree/a00c257f91275901d921f8fd409dbb1aae0452a7">timonkobusch/nonogram</a> 中的行列线索生成与重叠推理。题库和像素图由小玩岛独立制作。<a href="https://github.com/timonkobusch/nonogram/blob/a00c257f91275901d921f8fd409dbb1aae0452a7/LICENSE">MIT 声明</a></p>
<p>数独参考 <a href="https://github.com/memostudycode/sudoku-game/tree/6205001485f7487c49ae15e7ca33fa292b25bf1a">memostudycode/sudoku-game</a> 的唯一解验证与候选数笔记。<a href="https://github.com/memostudycode/sudoku-game/blob/6205001485f7487c49ae15e7ca33fa292b25bf1a/LICENSE">MIT 声明</a></p>
<p>高级棋力搜索参考 <a href="https://arxiv.org/abs/2503.13178">Rapfi 的棋型增量更新</a>与 <a href="https://blog.gamesolver.org/solving-connect-four/06-bitboard/">Pascal Pons 的四子棋位棋盘</a>。</p>
<p><a href="https://github.com/liu-YLY/playisle">小玩岛源码与 MIT 许可</a></p><p>上游项目许可声明</p><a href="${root}cat-license.txt">围住小猫 · MIT</a>&emsp;<a href="${root}2048-license.txt">2048 · MIT</a></article>`,
);
