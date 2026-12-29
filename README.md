# 小玩岛 · PlayIsle

V0.1 包含围住小猫和 2048。无需登录，可在电脑和手机浏览器里玩。

## 本地运行

中文单机游戏大厅。使用 Node.js 24、TypeScript、Vite。没有外部运行时服务。

- 首次安装执行 `npm ci`，开发执行 `npm run dev`。
- 执行 `npm test` 验证规则，执行 `npm run build` 做类型检查并生成 dist。
- 本地体验执行 `npm run preview`，访问 http://127.0.0.1:4173/ 。进度保存在当前浏览器和站点，切换域名或端口不会共享。
- 浏览器检查使用独立的 Playwright 配置。保持预览运行，安装 Chromium 后执行 `node qa/check.cjs`，也可用 CHROME_PATH 指定测试浏览器可执行文件。截图保存在 qa，2048 截图使用固定测试局面。
- 围住小猫支持点击落墙、撤销一次。2048 支持方向键、触摸滑动或鼠标拖动。两款会在开局和每次有效操作后保存，结束后清除本局。切换标签暂停，返回时手动继续。
- 公共样式和偏好位于 src/style.css、src/base.ts。共享游戏页位于 src/game.ts，规则位于 src/rules.ts，游戏入口位于 src/cat.ts 和 src/numbers.ts。

## 来源与致谢

[budingu.com 的 Trap Pony](https://budingu.com/play/trap-pony/) 是项目最初的围堵玩法灵感。没有从该站提取代码、图片或音频。

| 游戏 | 参考仓库与作者 | 参考内容 | 本项目实现 | 上游许可 |
| --- | --- | --- | --- | --- |
| 围住小猫 | [ganlvtech/phaser-catch-the-cat](https://github.com/ganlvtech/phaser-catch-the-cat/tree/75b67f97a405dd5b0fc8a48d8f647efb72f070a3) · Ganlv | [六邻格和落墙回合](https://github.com/ganlvtech/phaser-catch-the-cat/blob/75b67f97a405dd5b0fc8a48d8f647efb72f070a3/src/scenes/mainScene.ts)、[按出口距离和路线数选路](https://github.com/ganlvtech/phaser-catch-the-cat/blob/75b67f97a405dd5b0fc8a48d8f647efb72f070a3/src/solvers/nearestSolver.ts) | 从边界向内做广度优先搜索，用按钮网格和 SVG 显示棋盘与角色 | [MIT](public/cat-license.txt) |
| 2048 | [gabrielecirulli/2048](https://github.com/gabrielecirulli/2048/tree/478b6ec346e3787f589e4af751378d06ded4cbbc) · Gabriele Cirulli | [方向移动、单回合合并、计分和随机出生规则](https://github.com/gabrielecirulli/2048/blob/478b6ec346e3787f589e4af751378d06ded4cbbc/js/game_manager.js) | 按方向逐行压缩和合并，支持键盘和指针手势 | [MIT](public/2048-license.txt) |

两个游戏均在 [rules.ts](src/rules.ts) 中重新实现规则。大厅、角色、图标均为本项目绘制的 SVG，见 [public](public/)。没有引入上游角色图片、字体、音效或打包文件。提示音由浏览器实时合成。

Ganlv 在原项目中将围猫玩法和上游猫咪图片追溯至 [GameDesign 的 Chat Noir](https://www.gamedesign.jp/)。2048 原作者在 README 中介绍了 1024、Saming 的 2048 与 Threes 的影响。这里记录玩法来源，原作者及各自项目保留其作品的权利。

## 许可

小玩岛的代码及原创 SVG 以 [MIT](LICENSE) 发布。复制或分发时请保留版权和许可声明。各依赖遵循各自的许可。游戏中的[关于页](src/credits.ts)也提供来源和上游许可全文链接。
