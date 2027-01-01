# 小玩岛 · PlayIsle

20 款中文单机小游戏。手机和电脑打开即玩，无需安装或登录。

[**打开游戏大厅**](https://liu-yly.github.io/playisle/) · [玩家指南](docs/playing.md) · [部署指南](docs/deployment.md) · [参与开发](CONTRIBUTING.md)

[![小玩岛大厅，可继续游戏、收藏或随机开一局](docs/images/lobby.png)](https://liu-yly.github.io/playisle/)

## 选一款游戏

| 分类 | 点击试玩 |
| --- | --- |
| 益智 | [围住小猫](https://liu-yly.github.io/playisle/play/catch-cat/)、[2048](https://liu-yly.github.io/playisle/play/2048/)、[扫雷](https://liu-yly.github.io/playisle/play/minesweeper/)、[数字华容道](https://liu-yly.github.io/playisle/play/fifteen/)、[记忆翻牌](https://liu-yly.github.io/playisle/play/memory/)、[推箱子](https://liu-yly.github.io/playisle/play/sokoban/)、[数织](https://liu-yly.github.io/playisle/play/nonogram/)、[数独](https://liu-yly.github.io/playisle/play/sudoku/) |
| 棋类 | [五子棋](https://liu-yly.github.io/playisle/play/gomoku/)、[四子棋](https://liu-yly.github.io/playisle/play/connect-four/)、[黑白棋](https://liu-yly.github.io/playisle/play/reversi/) |
| 街机与消除 | [贪吃蛇](https://liu-yly.github.io/playisle/play/snake/)、[岛屿飞行队](https://liu-yly.github.io/playisle/play/flight/)、[打砖块](https://liu-yly.github.io/playisle/play/breakout/)、[彩虹泡泡](https://liu-yly.github.io/playisle/play/bubbles/)、[缤纷三消](https://liu-yly.github.io/playisle/play/match3/)、[海岛连连看](https://liu-yly.github.io/playisle/play/linkup/) |

棋类支持人机对战、同屏双人和残局练习。大厅可继续上次的游戏，也可以通过「手气不错」随机开一局。

进度与战绩保存在当前浏览器。换设备或清除站点数据前，请在[我的战绩](https://liu-yly.github.io/playisle/stats/)导出备份。

## 本地运行

使用 Node.js 24 和 npm，打开 Vite 输出的本地地址。

```sh
git clone https://github.com/liu-YLY/playisle.git
cd playisle
npm ci
npm run dev
```

## 部署

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/liu-YLY/playisle)

使用按钮在自己的 Cloudflare Free 账号部署。已有仓库或希望使用 GitHub Pages 时，按[部署指南](docs/deployment.md)配置。两种构建的游戏逻辑都在浏览器运行。

| 目标 | 构建 | 产物 |
| --- | --- | --- |
| GitHub Pages | `npm run build:pages` | `dist-pages/` |
| Cloudflare Workers | `npm run build` | `dist/` |

## 文档

- 玩法、训练和备份见[玩家指南](docs/playing.md)。
- 分支、提交与 PR 流程见[贡献指南](CONTRIBUTING.md)，Agent 从 [AGENTS.md](AGENTS.md) 开始。
- [游戏页面与交互](docs/game-design.md)、[音频规范](docs/audio.md)和[后续路线](docs/roadmap.md)记录产品约定。
- [文字游戏 V2 迭代计划](docs/story-v2-plan.md)列出从引擎复用到专区上线的 20 项任务、验收条件和发版步骤。
- [模块分工和存档兼容](docs/architecture.md)、[游戏接入](docs/games.md)与[测试和验收](docs/testing.md)供开发时查阅。

## 许可

小玩岛的代码及原创 SVG 以 [MIT](LICENSE) 发布。复制或分发时请保留版权和许可声明。玩法参考与上游许可见[来源与致谢](docs/credits.md)。
