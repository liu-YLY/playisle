# 来源与致谢

[budingu.com 的 Trap Pony](https://budingu.com/play/trap-pony/) 是项目最初的围堵玩法灵感。各款游戏的规则都由小玩岛独立实现。[大厅和游戏插画](../public/)均为原创 SVG，提示音由浏览器实时合成。项目没有使用该站或参考仓库的图片、字体、音频及打包文件。

| 游戏 | 参考仓库与作者 | 借鉴的玩法或算法 | 上游许可 |
| --- | --- | --- | --- |
| 围住小猫 | [ganlvtech/phaser-catch-the-cat](https://github.com/ganlvtech/phaser-catch-the-cat/tree/75b67f97a405dd5b0fc8a48d8f647efb72f070a3) · Ganlv | [六个相邻格子的计算和筑墙顺序](https://github.com/ganlvtech/phaser-catch-the-cat/blob/75b67f97a405dd5b0fc8a48d8f647efb72f070a3/src/scenes/mainScene.ts)、[按出口距离和路线数选路](https://github.com/ganlvtech/phaser-catch-the-cat/blob/75b67f97a405dd5b0fc8a48d8f647efb72f070a3/src/solvers/nearestSolver.ts) | [MIT](../public/cat-license.txt) |
| 2048 | [gabrielecirulli/2048](https://github.com/gabrielecirulli/2048/tree/478b6ec346e3787f589e4af751378d06ded4cbbc) · Gabriele Cirulli | [移动、合并、计分和新方块的生成规则](https://github.com/gabrielecirulli/2048/blob/478b6ec346e3787f589e4af751378d06ded4cbbc/js/game_manager.js) | [MIT](../public/2048-license.txt) |
| 贪吃蛇 | [matiasbeckerle/snake](https://github.com/matiasbeckerle/snake/tree/8b806166f751e6d17f3173ebb8961c8ee59f5f2f) · Matias Beckerle | 网格移动、吃食物和加速 | [MIT](https://github.com/matiasbeckerle/snake/blob/8b806166f751e6d17f3173ebb8961c8ee59f5f2f/js/snake.js) |
| 扫雷 | [BrandonDusseau/minesweeper-classic](https://github.com/BrandonDusseau/minesweeper-classic/tree/53b2b012edd03afdb46462379c00990240a3bb7b) · Brandon Dusseau | 首击安全、邻雷计数和空白展开 | [MIT](https://github.com/BrandonDusseau/minesweeper-classic/blob/53b2b012edd03afdb46462379c00990240a3bb7b/LICENSE) |
| 数字华容道 | [krishealty/puzzle](https://github.com/krishealty/puzzle/tree/0f14b68170e84c4426b51603f14439883aa4a261) · Krish Lalwani | 通过合法移动洗牌、同行同列移动 | [MIT](https://github.com/krishealty/puzzle/blob/0f14b68170e84c4426b51603f14439883aa4a261/LICENSE) |
| 记忆翻牌 | [taniarascia/memory](https://github.com/taniarascia/memory/tree/4c991ddb6b7db2f72945b09d9c8e82af6356482b) · Tania Rascia | 洗牌、配对和延迟翻回 | [MIT](https://github.com/taniarascia/memory/blob/4c991ddb6b7db2f72945b09d9c8e82af6356482b/LICENSE) |
| 岛屿飞行队 | [alfredang/spaceship-shooter-game](https://github.com/alfredang/spaceship-shooter-game/tree/64408260e2310d0bee419830bdbdef04e0c68dd3) | 参考波次与触屏操作思路，独立实现代码及美术 | README 标注 MIT |
| 打砖块 | [akshatjain02/Breakout](https://github.com/akshatjain02/Breakout/tree/4acd4fb33ea8e6da74eba53a6e7a4490d267ccf5) · Akshat Jain | 经典挡板玩法与碰撞处理 | [MIT](https://github.com/akshatjain02/Breakout/blob/4acd4fb33ea8e6da74eba53a6e7a4490d267ccf5/LICENSE) |
| 四子棋 | [BanhmiDev/connect-four-js](https://github.com/BanhmiDev/connect-four-js/tree/ad421c5dc509dea820b743a6cf3cd3adb078e426) · Son Nguyen | Minimax 与 Alpha-Beta 剪枝 | [MIT](https://github.com/BanhmiDev/connect-four-js/blob/ad421c5dc509dea820b743a6cf3cd3adb078e426/LICENSE.md) |
| 彩虹泡泡 | [gamelabz/html5-game-bubble-shooter](https://github.com/gamelabz/html5-game-bubble-shooter/tree/f4b68a97703447582b5acd85e994e6cd19abed1f) · gamelabz | 交错网格、同色消除与悬空检测 | [MIT](https://github.com/gamelabz/html5-game-bubble-shooter/blob/f4b68a97703447582b5acd85e994e6cd19abed1f/LICENSE) |
| 推箱子 | [taniarascia/sokoban](https://github.com/taniarascia/sokoban/tree/23ee71c46566506d85445130c78dfae2b6347792) · Tania Rascia | 网格地图与移动处理，关卡由小玩岛独立生成 | [MIT](https://github.com/taniarascia/sokoban/blob/23ee71c46566506d85445130c78dfae2b6347792/LICENSE) |
| 黑白棋 | [Luunynliny/ReversAi](https://github.com/Luunynliny/ReversAi/tree/92c73750a82f740eac780f95c2f91a7d58001098) · Thomas Mattone | 后台搜索、角点与行动力评估 | [MIT](https://github.com/Luunynliny/ReversAi/blob/92c73750a82f740eac780f95c2f91a7d58001098/LICENSE) |
| 五子棋 | [mx-0-s/Gomoku](https://github.com/mx-0-s/Gomoku/tree/669e4ed8b25de510fbe2f682dd5ef25a195d27d8) · mx-0-s | 自由五子棋规则、棋型评估与攻防选点 | [MIT](https://github.com/mx-0-s/Gomoku/blob/669e4ed8b25de510fbe2f682dd5ef25a195d27d8/LICENSE) |
| 缤纷三消 | [remarkablegames/match3](https://github.com/remarkablegames/match3/tree/a8db5eab23b1a99fe505ba3bc1b57aabfc65ce56) · Menglin “Mark” Xu | 参考相邻交换、消除去重、重力与有效步检测，独立实现计分和关卡 | [MIT](https://github.com/remarkablegames/match3/blob/a8db5eab23b1a99fe505ba3bc1b57aabfc65ce56/LICENSE) |
| 海岛连连看 | [gd4Ark/linkup](https://github.com/gd4Ark/linkup/tree/b8b2585168fafeec35c570fc30bb410f00ccb575) · gd4Ark | 直连、转弯与死局检测，原创海岛图案 | [MIT](https://github.com/gd4Ark/linkup/blob/b8b2585168fafeec35c570fc30bb410f00ccb575/LICENSE) |
| 数织 | [timonkobusch/nonogram](https://github.com/timonkobusch/nonogram/tree/a00c257f91275901d921f8fd409dbb1aae0452a7) · Timon Kobusch | 行列线索与候选排列推理，独立制作题库 | [MIT](https://github.com/timonkobusch/nonogram/blob/a00c257f91275901d921f8fd409dbb1aae0452a7/LICENSE) |
| 数独 | [memostudycode/sudoku-game](https://github.com/memostudycode/sudoku-game/tree/6205001485f7487c49ae15e7ca33fa292b25bf1a) · memostudycode | 唯一解验证与候选数笔记 | [MIT](https://github.com/memostudycode/sudoku-game/blob/6205001485f7487c49ae15e7ca33fa292b25bf1a/LICENSE) |

Ganlv 在原项目中说明，围猫玩法和原版猫咪图片来自 [GameDesign 的 Chat Noir](https://www.gamedesign.jp/)。2048 原作者在 [README](https://github.com/gabrielecirulli/2048/tree/478b6ec346e3787f589e4af751378d06ded4cbbc#readme) 中介绍了 1024、Saming 的 2048 与 Threes 的影响。

## 文字冒险

《末版之前》参考 [The Intercept](https://github.com/inkle/the-intercept) 的对话选择，《回声井》参考 [Zork I](https://github.com/the-infocom-files/zork1) 的地点和物品互动。两款游戏的故事、人物、谜题、插画与代码均为小玩岛原创。

《三日停航》的世界、文本、规则和插画由小玩岛原创。设计调研参考了 [80 Days](https://www.inklestudios.com/80days/) 的行程取舍、[Roadwarden](https://moralanxietystudio.com/presskit/roadwarden) 的探索与对话，以及 [Citizen Sleeper](https://store.steampowered.com/app/1578650/Citizen_Sleeper/) 的时间分配。

《闭馆之后》的案件、人物、文本、规则和插画由小玩岛原创。

## 棋类搜索

- 五子棋的棋型增量更新参考 [Rapfi 论文](https://arxiv.org/abs/2503.13178) 与 [Rapfi 引擎](https://github.com/dotb1ue/rapfi)，小玩岛以 TypeScript 实现适配本站规则的棋型表。
- 四子棋的位棋盘搜索参考 Pascal Pons 的[位棋盘](https://blog.gamesolver.org/solving-connect-four/06-bitboard/)、[候选顺序](https://blog.gamesolver.org/solving-connect-four/10-better-move-ordering/)与[开源解题器](https://github.com/PascalPons/connect4)，小玩岛以 TypeScript 实现适合浏览器的位运算。
