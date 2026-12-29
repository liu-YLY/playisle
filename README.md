# 小玩岛 · PlayIsle

V0.2 包含贪吃蛇、围住小猫、2048、扫雷和数字华容道。无需登录，可在电脑和手机浏览器里玩。

## 本地运行

中文单机游戏大厅。使用 Node.js 24、TypeScript、Vite。没有外部运行时服务。

- 首次安装执行 `npm ci`，开发执行 `npm run dev`。
- 执行 `npm test` 验证规则，执行 `npm run build` 做类型检查并生成 dist。
- 本地体验执行 `npm run preview`，访问 http://127.0.0.1:4173/ 。进度保存在当前浏览器和站点，切换域名或端口不会共享。
- 浏览器检查使用独立的 Playwright 配置。保持预览运行，安装 Chromium 后执行 `node qa/check.cjs`，也可用 CHROME_PATH 指定测试浏览器可执行文件。截图保存在 qa，2048 截图使用固定测试局面。
- 围住小猫支持点击落墙、撤销一次。2048 支持方向键、触摸滑动或鼠标拖动。两款会在开局和每次有效操作后保存，结束后清除本局。切换标签暂停，返回时手动继续。
- 贪吃蛇在 20×20 棋盘中吃苹果，方向键、滑动和屏幕按钮均可转向。每 5 颗提速。暂停、隐藏页面和离开时保存蛇身和方向。重新进入需确认续玩。
- 扫雷初级为 9×9、10 雷，中级为 16×16、40 雷。首次翻开不踩雷。中级可在棋盘内滚动，右键、长按或插旗模式标记。两种难度分别保存。
- 数字华容道可点击与空格同行同列的数字，一次移动多个方块只记一步。先比步数，再比用时。计时从首次有效操作开始，暂停期间不计时。

## 增加一款游戏

1. 在 [catalog.ts](src/catalog.ts) 登记稳定的 id、名称、插画、颜色和成绩类型。大厅、随机选择和 Vite 多页构建都读取该清单。首项为推荐位。
2. 创建 play/游戏ID/index.html 和 src/游戏ID/ 下的 index.ts、rules.ts、style.css。页面只加载自己的入口，规则层不依赖 DOM。游戏插画放在 public 中。不要重命名已发布的 id，以免影响链接或本机进度。
3. 使用 [game.ts](src/game.ts) 处理暂停、续玩、新开与结算。通过 suspend 和 resume 管理时钟及事件。用 [base.ts](src/base.ts) 按游戏和模式隔离存档，沿用 arcade:v1 的键，计时游戏使用 [clock.ts](src/clock.ts)。
4. 添加规则测试、触屏回归场景及素材来源，并核对下方致谢和游戏内关于页。

## Cloudflare 静态托管

执行 npm ci 和 npm run build，发布目录仅为 dist。[wrangler.jsonc](wrangler.jsonc) 使用 Workers Static Assets 的目录索引，不依赖服务端函数、KV 或数据库。每个游戏有独立路径，未匹配路径返回 404。无需 SPA 回退。

- npm run cf:check 在本地执行部署预检，不发布。
- npm run cf:local 在 http://127.0.0.1:8796/ 启动 Workers 本地模拟。另开终端运行 PLAYISLE_URL=http://127.0.0.1:8796/ node qa/check.cjs 做浏览器回归。
- 正式发布需在目标账号确认后运行 npx wrangler deploy。当前没有自动部署工作流。发布前记录现有版本并保留上一版 dist 以备回滚。浏览器按来源隔离数据，本地试玩进度不会迁移到正式域名。

## 来源与致谢

[budingu.com 的 Trap Pony](https://budingu.com/play/trap-pony/) 是项目最初的围堵玩法灵感。没有从该站提取代码、图片或音频。

| 游戏 | 参考仓库与作者 | 参考内容 | 本项目实现 | 上游许可 |
| --- | --- | --- | --- | --- |
| 围住小猫 | [ganlvtech/phaser-catch-the-cat](https://github.com/ganlvtech/phaser-catch-the-cat/tree/75b67f97a405dd5b0fc8a48d8f647efb72f070a3) · Ganlv | [六邻格和落墙回合](https://github.com/ganlvtech/phaser-catch-the-cat/blob/75b67f97a405dd5b0fc8a48d8f647efb72f070a3/src/scenes/mainScene.ts)、[按出口距离和路线数选路](https://github.com/ganlvtech/phaser-catch-the-cat/blob/75b67f97a405dd5b0fc8a48d8f647efb72f070a3/src/solvers/nearestSolver.ts) | 从边界向内做广度优先搜索，用按钮网格和 SVG 显示棋盘与角色 | [MIT](public/cat-license.txt) |
| 2048 | [gabrielecirulli/2048](https://github.com/gabrielecirulli/2048/tree/478b6ec346e3787f589e4af751378d06ded4cbbc) · Gabriele Cirulli | [方向移动、单回合合并、计分和随机出生规则](https://github.com/gabrielecirulli/2048/blob/478b6ec346e3787f589e4af751378d06ded4cbbc/js/game_manager.js) | 按方向逐行压缩和合并，支持键盘和指针手势 | [MIT](public/2048-license.txt) |
| 贪吃蛇 | [matiasbeckerle/snake](https://github.com/matiasbeckerle/snake/tree/8b806166f751e6d17f3173ebb8961c8ee59f5f2f) · Matias Beckerle | 网格移动、吃食物和加速 | 独立编写 Canvas 绘制、触控转向和暂停倒数 | [MIT](https://github.com/matiasbeckerle/snake/blob/8b806166f751e6d17f3173ebb8961c8ee59f5f2f/js/snake.js) |
| 扫雷 | [BrandonDusseau/minesweeper-classic](https://github.com/BrandonDusseau/minesweeper-classic/tree/53b2b012edd03afdb46462379c00990240a3bb7b) · Brandon Dusseau | 首击安全、邻雷计数和空白展开 | 首次翻开时布雷，支持长按插旗和分难度存档 | [MIT](https://github.com/BrandonDusseau/minesweeper-classic/blob/53b2b012edd03afdb46462379c00990240a3bb7b/LICENSE) |
| 数字华容道 | [krishealty/puzzle](https://github.com/krishealty/puzzle/tree/0f14b68170e84c4426b51603f14439883aa4a261) · Krish Lalwani | 通过合法移动洗牌、同行同列移动 | 数字棋盘、计时和步数纪录 | [MIT](https://github.com/krishealty/puzzle/blob/0f14b68170e84c4426b51603f14439883aa4a261/LICENSE) |

五款游戏均按玩法独立编写。大厅、角色、图标均为本项目绘制的 SVG，见 [public](public/)。没有引入上游角色图片、字体、音效或打包文件。提示音由浏览器实时合成。

Ganlv 在原项目中将围猫玩法和上游猫咪图片追溯至 [GameDesign 的 Chat Noir](https://www.gamedesign.jp/)。2048 原作者在 README 中介绍了 1024、Saming 的 2048 与 Threes 的影响。这里记录玩法来源，原作者及各自项目保留其作品的权利。

## 许可

小玩岛的代码及原创 SVG 以 [MIT](LICENSE) 发布。复制或分发时请保留版权和许可声明。各依赖遵循各自的许可。游戏中的[关于页](src/credits.ts)也提供来源和上游许可全文链接。
