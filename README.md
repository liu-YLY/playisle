# 小玩岛 · PlayIsle

[**打开游戏大厅**](https://liu-yly.github.io/playisle/) · [游戏列表](#选一款游戏) · [本地运行](#本地运行) · [测试](#测试) · [部署](#部署) · [增加一款游戏](#增加一款游戏) · [来源与致谢](#来源与致谢)

小玩岛收录了 17 款中文单机小游戏。用手机或电脑打开就能玩，无需安装或登录。想不出玩哪款？点大厅里的「手气不错」，随机开一局。

[![小玩岛游戏大厅，上方可继续不同难度的游戏，卡片右上角可收藏](docs/images/lobby.png)](https://liu-yly.github.io/playisle/)

## 选一款游戏

| 点击试玩 | 怎么玩 | 操作提示 |
| --- | --- | --- |
| [围住小猫](https://liu-yly.github.io/playisle/play/catch-cat/) | 你筑一堵墙，小猫走一步。在它跑到边缘前封住所有出口。 | 点棋盘上的空位筑墙，可以撤销上一步。 |
| [2048](https://liu-yly.github.io/playisle/play/2048/) | 把相同数字合成更大的方块。合出 2048 后还能继续挑战。 | 滑动、拖动或按方向键。 |
| [贪吃蛇](https://liu-yly.github.io/playisle/play/snake/) | 在 20 × 20 的棋盘上吃苹果，每吃 5 颗提速一次，吃满 40 颗后速度保持不变。 | 滑动、按方向键或点屏幕箭头，不能直接掉头。 |
| [扫雷](https://liu-yly.github.io/playisle/play/minesweeper/) | 根据数字找出所有安全格。第一次翻开一定安全。 | 右键或长按插旗，也可切换到插旗模式。 |
| [数字华容道](https://liu-yly.github.io/playisle/play/fifteen/) | 按顺序排好 1 到 15，右下角留空。 | 点与空位同行或同列的数字，一次移动多块也只算一步。 |
| [记忆翻牌](https://liu-yly.github.io/playisle/play/memory/) | 入门、经典、进阶、困难共四档，另有三张一组和限错挑战。 | 各档独立续玩，先比尝试次数，再比用时。 |
| [岛屿飞行队](https://liu-yly.github.io/playisle/play/flight/) | 驾机完成五波巡航并击败首领。 | 拖动或按方向键飞行，自动开火。离开后从本波起点恢复。 |
| [打砖块](https://liu-yly.github.io/playisle/play/breakout/) | 用挡板接住小球，在三条命用完前击碎 40 块砖，或挑战独立的[八关模式](https://liu-yly.github.io/playisle/play/breakout/?mode=stages)，击碎特殊砖获得加长和减速效果。 | 点击或按空格发球，拖动或按左右键移动挡板。 |
| [四子棋](https://liu-yly.github.io/playisle/play/connect-four/) | 红先黄后，可与电脑或身边的朋友对弈。横、竖、斜任一方向连成四颗就赢。 | 点击一列或按数字键 1–7。 |
| [彩虹泡泡](https://liu-yly.github.io/playisle/play/bubbles/) | 消除相连的同色泡泡，清空即胜。每六发下降一行。 | 拖动瞄准，松开发射。左右键调角度，空格发射。 |
| [推箱子](https://liu-yly.github.io/playisle/play/sokoban/) | 把所有木箱推上星标。共 30 关，每次只能推一箱。 | 滑动、点箭头、方向键或 WASD 移动，Z 撤销。 |
| [黑白棋](https://liu-yly.github.io/playisle/play/reversi/) | 夹住一条直线上的对方棋子并翻转，终局棋多者胜。 | 点可落点下棋，打开「局势」查看角点和行动力。 |
| [五子棋](https://liu-yly.github.io/playisle/play/gomoku/) | 黑先白后，横竖斜连成至少五子。支持十档人机和同屏双人。 | 点交叉点落子，可开启黑方禁手。 |
| [缤纷三消](https://liu-yly.github.io/playisle/play/match3/) | 交换相邻宝石，横竖连成至少三个即可消除。 | 点选两颗或滑动交换，支持 30 步冲分和 15 关目标闯关。 |
| [海岛连连看](https://liu-yly.github.io/playisle/play/linkup/) | 连接相同图案，最多两次直角转弯，可从外围绕行。 | 点选两块消除，再点同一块取消。死局自动重排。 |
| [数织](https://liu-yly.github.io/playisle/play/nonogram/) | 按行列数字涂出像素画，相邻色块至少隔一格。 | 选择填色、打叉或擦除后滑动，可整笔撤销，放大后用「移动」查看棋盘。 |
| [数独](https://liu-yly.github.io/playisle/play/sudoku/) | 每行、每列、每个九宫格填入 1 到 9。七档练习和每日一题分别存档。 | 选格后点数字，可切换笔记、撤销或检查。 |

### 经典游戏的其他玩法

在棋盘上方切换模式。经典局和其他档位分别保留进度与成绩。固定关卡可以直接选，通关后也可以进入下一关。

| 游戏 | 玩法与操作 |
| --- | --- |
| 围住小猫 | 入门、经典、高手分别从 18、8、5 堵随机墙开始。挑战[海湾](https://liu-yly.github.io/playisle/play/catch-cat/?mode=cove)、礁石、岬角时，分别要在 2、3、4 步内封住出口。 |
| 2048 | 可选 4×4、5×5 和 [6×6](https://liu-yly.github.io/playisle/play/2048/?mode=giant)。[50 步冲分](https://liu-yly.github.io/playisle/play/2048/?mode=sprint)只扣有效移动。练习模式能撤销上一步，刷新后不保留撤销历史。 |
| 贪吃蛇 | 悠闲、经典、极速三档节奏。[穿墙](https://liu-yly.github.io/playisle/play/snake/?mode=wrap)会从对边出现，仍要避开自己。双岛、关隘两张障碍地图需要绕过礁石。 |
| 扫雷 | 初级 9×9 有 10 颗雷，中级 16×16 有 40 颗雷，高级 24×24 有 99 颗雷。[自定义](https://liu-yly.github.io/playisle/play/minesweeper/?mode=custom)支持边长 6–24、雷数 1 至总格数的一半，按配置记录最快用时。变更配置会替换当前自定义进度。旗数与数字相同时，点数字或同时按下左右键快速翻开周围格子。插错旗仍会踩雷。用加减按钮缩放，滑动查看大棋盘。 |
| 数字华容道 | 可选 3×3、4×4 和 [5×5](https://liu-yly.github.io/playisle/play/fifteen/?mode=large)，先比步数再比用时。选本机图片后，按角标还原居中裁剪的方图。图片仅在当前页面处理，不上传、不写入存档。刷新后可重新选图。 |
| 彩虹泡泡 | [浅滩](https://liu-yly.github.io/playisle/play/bubbles/?mode=lagoon)、珊瑚、深海分别限 18、20、22 发，目标为 300、600、900 分。到达目标或提前清空就赢。关卡中每第 5 发是爆破球，会清除落点周围一圈。连续消除增加倍率，可关闭瞄准线。 |

### 想先练一练？

以下四款游戏可以从棋盘上方进入训练。训练会单独开局，不写入进度、纪录或战绩，也不会解锁正式关卡。点「返回正式局」可回到原来的模式。

| 训练 | 可以试试 |
|---|---|
| [岛屿飞行队 · 分波训练](https://liu-yly.github.io/playisle/play/flight/?train=1) | 从第 1–5 波任选起点，每次选波重新起飞。想熟悉首领的弹道，可以从第 5 波开始，先用半速，再切回原速。 |
| [打砖块 · 控球训练](https://liu-yly.github.io/playisle/play/breakout/?mode=stages&train=1) | 任选八关或经典球场，用 0.5、0.75、1 倍速练习挡板边缘反弹。 |
| [记忆翻牌 · 闪记训练](https://liu-yly.github.io/playisle/play/memory/?train=1) | 每次尝试前可看牌 3 秒，暂停会立即盖牌。也可切换到三张一组或限错挑战。 |
| [缤纷三消 · 交换训练](https://liu-yly.github.io/playisle/play/match3/?mode=stages&train=1) | 任选 15 关或 30 步冲分。点「推荐一步」标出首轮消除数量最多的一种交换，再自己试走。推荐不预测后续掉落和连锁。 |

### 解题工具

- **数独**　选空格后点「候选」，按当前行、列和九宫格排除已填数字。它不会校对答案、改写笔记或扣除提示次数。
- **数织**　点「查矛盾」，找出填色和叉号已经无法满足数字的行列。每条线单独检查，仍需自行交叉验证。
- **推箱子**　非目标墙角里的箱子会标红。「撤回上次推箱」回到最近一次推箱之前，保留此前走到箱子旁的路线。普通撤销仍退一步。
- **海岛连连看**　选中图案后点「提示」，优先寻找它的搭档，并显示转弯次数。没有搭档时会推荐其他可连的一对。使用提示仍不计最快纪录。

### 其他模式与每日挑战

缤纷三消的[冲分](https://liu-yly.github.io/playisle/play/match3/?mode=classic)和[闯关](https://liu-yly.github.io/playisle/play/match3/?mode=stages)分别续玩。每颗 10 分，一步内连锁按轮次乘 1、2、3……，交叉点只计一次。无效交换不扣步，死局免费重排。闯关按顺序解锁，切换关卡会替换当前闯关进度。刷新时恢复到本步所有连锁结束后的棋盘。

海岛连连看分为 [6×6 入门](https://liu-yly.github.io/playisle/play/linkup/?mode=classic)、[6×8 普通](https://liu-yly.github.io/playisle/play/linkup/?mode=medium)和 [8×10 困难](https://liu-yly.github.io/playisle/play/linkup/?mode=hard)。首次选牌或使用提示开始计时。提示只展示一条可行路线，使用后不刷新最快纪录。无路可连时只重排剩余图案，自动重排不影响纪录。各档独立保存局面和用时。

**[连连看每日加赛](https://liu-yly.github.io/playisle/play/linkup/?mode=daily)** 使用当天固定的 6×8 棋盘，不影响 2/2。点「分享同局」复制题号链接，朋友从相同的初始棋盘开始练习，链接不含进度，练习不改动本机成绩和存档。加赛备份需使用 V1.4-B 或后续兼容版本恢复。

**今日挑战** 每天各有一道[数织](https://liu-yly.github.io/playisle/play/nonogram/?mode=daily)和数独。当天每种挑战只点亮一次，重试仍计入游戏局数，展示当天较快的用时。数独优先显示独立完成的成绩。使用提示也可点亮挑战，成绩会标注提示。挑战按设备本地日期更新，练习进度独立保留。

数织有 5×5、10×10、15×15 三档，每档 20 幅原创图案。线索为 0 表示整行或整列留空，叉号是辅助标记。每档保留一份进行中的练习，切换题目会替换本档进度，通关纪录按题保存。每日数织按固定的 60 天顺序轮换。

[每日数独](https://liu-yly.github.io/playisle/play/sudoku/?mode=daily) 按设备当地日期选题。同一天重新开始仍是同一题，跨日后重新进入会切换新题。七档练习共 84 道基础题，每档有 12 个独立生成的基础题面，通过数字重排与镜像、转置产生变体。分档参考空格数和回溯分支数。每局有三次提示，使用后不刷新最快纪录。

五子棋、四子棋和黑白棋都可以选择人机对战或同屏双人。人机对战默认先手，点「执黑」或「执红」可换到后手。换边或切换禁手规则会重新开局，同一难度下的战绩合并统计。双人对局按颜色分别记录胜局。

- **悔棋与复盘**　人机悔棋退到自己上次落子前，双人每次撤回一手。对局中或结算时点「复盘」，拖动滑块查看每一步。离开结算页后不保留棋谱。旧版四子棋只存了棋盘，悔棋和复盘从恢复时的局面开始。
- **残局练习**　[五子棋](https://liu-yly.github.io/playisle/play/gomoku/?puzzle=1)、[四子棋](https://liu-yly.github.io/playisle/play/connect-four/?puzzle=1)、[黑白棋](https://liu-yly.github.io/playisle/play/reversi/?puzzle=1) 各有三道题。可以反复试走、查看解法，练习不覆盖对局，也不计入战绩。
- **五子棋禁手**　默认采用自由规则。开启后黑方禁止长连、不同方向的双四和双活三。判定只看当前棋型，未递归排除假三，适合休闲练习。

黑白棋采用 8 × 8 棋盘，提供七档人机对战。入门随机落子，简单优先多翻子，休闲至专家使用 1–5 层搜索，评估角点、棋盘位置和双方可选落点。无合法落点时自动跳过，双方都不能落子即结算。打开「局势」可对照双方的棋子数、可落点和占角数，查看哪些落点可能让对手抢角。

五子棋采用六级至一级、初段至四段的十档陪练。级位逐步收窄随机选点范围并考虑对方反击，段位采用 3–6 层候选搜索。段级只表示游戏内难度，未经正式棋力标定。分档设计参考 [PiliApp](https://cn.piliapp.com/game/gomoku/) 和 [OneSolve](https://apps.apple.com/jp/app/id6799017008)。原简单、普通、困难的进度分别保留在五级、三级、二级。

四子棋从入门到专家分别搜索 1–7 层，旧存档沿用普通档的 4 层搜索。三款棋类和数独均可用左右箭头或下拉菜单切换难度，进度按档位独立保存。

### 下次怎么接着玩？

- **继续游戏** 在大厅顶部显示最近的三份有效进度。超过三份时点「全部进度」展开，同一游戏的不同难度分开显示。推箱子显示关卡，每日挑战跨日后自动从续玩列表隐藏。
- **收藏** 点卡片右上角的爱心，再点「收藏」查看。再次点爱心可取消收藏，进度和纪录会保留。
- **最近** 按实际游玩或确认续玩的顺序排列。每款游戏只显示一次，点击进入上次玩的模式。旧版只记录了最近打开的一款游戏，其余旧进度按目录顺序排列。

记忆翻牌默认保留原来的 4×4 经典局。普通配对从 6 对到 15 对可选。「三张一组」每次翻满三张才判定，找齐 8 组获胜。「限错挑战」要在第 8 次失误前找齐 8 对，失败不更新纪录。

游戏中按 **P** 暂停或继续。暂停面板可以切换音效和「减少动画」，大厅底部也可以调整动画。开启系统减少动态效果后会自动遵循系统设置。动画偏好只保存在当前浏览器，不随游戏备份迁移。

切换标签页时游戏会暂停。记忆翻牌只保留已配对的牌面，贪吃蛇恢复后会先倒数。

**存档和成绩只保存在当前浏览器的本地存储里。** 如果另一标签页已更新同一游戏和难度的进度，旧页面会停止写入并提示刷新。清除站点数据会删除记录。换设备、换浏览器，或从本地预览切换到线上站点，进度不会自动同步。

### 战绩与备份

在[我的战绩](https://liu-yly.github.io/playisle/stats/)查看最近七天的时长、连续游玩天数和分模式成绩。游戏暂停或进入后台时停止计时，正常结算才增加局数。V1.0 的纪录和进度保留，完整时长和局数从 V1.1-A 起统计。

换设备时先暂停游戏，从「备份与恢复」导出 JSON。导入前核对预览，确认后**整体替换**本机存档，文件中没有的局面也会被移除。可以撤回最近一次导入。V1.5-D3 沿用 V1.5-D2 的存档结构，保留 V1.0 本机存档，兼容 V1.1 至 V1.5-D2 的备份。含四子棋双人局、落子记录、后手或禁手设置的备份，请用 V1.5-D2 或后续兼容版本恢复。包含新增模式、玩法偏好或自定义雷区纪录的备份请用 V1.5-D1 或后续兼容版本恢复。含飞行队数据的备份至少需要 V1.4-A。含数织或今日挑战数据的备份至少需要 V1.2-C。含海岛连连看或记忆翻牌玩法设置、新档位进度的备份请用 V1.3-A 或后续兼容版本恢复。含缤纷三消数据的备份至少需要 V1.3-B。

## 本地运行

开发前可先看[目录与存档约定](docs/architecture.md)和[贡献指南](CONTRIBUTING.md)。

项目使用 TypeScript 和 Vite，每款游戏都有独立的 HTML 入口。游戏逻辑在浏览器里运行，开发时无需配置数据库、后端服务或密钥。

使用 Node.js 24 和 npm，在终端运行以下命令，然后打开 Vite 输出的本地地址。

```sh
git clone https://github.com/liu-YLY/playisle.git
cd playisle
npm ci
npm run dev
```

## 测试

提交前运行 `npm run check`，依次检查 ESLint、Prettier、TypeScript 和自动化用例。只跑规则、平台与存档兼容测试时使用 `npm test`。用例覆盖合并顺序、扫雷首击、华容道可解性、碰撞判定和四子棋回合等行为。

要跑浏览器回归测试，先在第一个终端构建并启动预览。

```sh
npm run build
npm run preview
```

保持预览运行，在第二个终端进入项目目录，首次运行时安装 Chromium。

```sh
npx playwright install chromium
npm run test:browser
```

需要比较版本性能时，在已启动预览的情况下运行 `npm run test:performance`。它使用独立浏览器和固定测试存档，统计大厅与战绩页的脚本请求、数独连续选格的 DOM 变化、计时刷新和贪吃蛇倒计时暂停时的局面写入次数。计时采样会受机器调度影响。

[浏览器测试](tests/e2e/check.cjs)默认访问 [本地预览](http://127.0.0.1:4173/)，在 1280、390 和 320 像素宽的 Chromium 窗口中检查十七款游戏、触控、存档恢复和站内链接。后两种宽度使用手机模拟。截图保存在 `qa/`，部分局面使用固定测试数据。已有测试浏览器时，可用 `CHROME_PATH` 指定可执行文件。

## 部署

| 目标 | 构建命令 | 产物目录 | 本地验证 |
| --- | --- | --- | --- |
| GitHub Pages 主站 | `npm run build:pages` | `dist-pages/` | `npm run preview:pages` · [打开预览](http://127.0.0.1:4174/playisle/) |
| Cloudflare Workers 静态资源 | `npm run build` | `dist/` | `npm run cf:local` · [打开预览](http://127.0.0.1:8796/) |

两种构建都会先做 TypeScript 类型检查。[Vite 配置](vite.config.js)为 GitHub Pages 添加 `/playisle/` 前缀，Cloudflare 则从 `/` 提供文件。发布时请使用对应的产物目录。

### GitHub Pages

在仓库的 **Settings → Pages → Source** 选择 **GitHub Actions**。[发布工作流](.github/workflows/pages.yml)会并行检查两种构建，包含规则测试、浏览器回归和 Cloudflare 部署预检。

- 以 `main` 为目标分支的拉取请求只运行检查。
- 推送到 `main` 或在 `main` 手动运行工作流时，两组检查都通过后才会发布 GitHub Pages。可在 [Actions](https://github.com/liu-YLY/playisle/actions/workflows/pages.yml) 查看结果。
- 如果需要回滚，在 `main` 上还原有问题的提交，重新走同一发布流程。

如果 Fork 后修改了仓库名，记得同步更新 [Vite 配置](vite.config.js)中的路径前缀和工作流里的 Pages 测试地址。

### Cloudflare 静态托管

[Wrangler 配置](wrangler.jsonc)只发布静态文件。各游戏直链对应独立目录，不需要单页应用回退。未知路径返回 404。

构建后运行 `npm run cf:check` 做部署预检。工作流不会发布到 Cloudflare。需要手动发布时，先确认目标账号和 Worker 名称，保留上一版产物，再执行 `npx wrangler deploy`。

<details>
<summary>对其他预览地址运行浏览器测试</summary>

先按上表启动对应的预览服务，再在另一个终端运行相应命令。以下示例适用于 Bash 和 Zsh。

```sh
# GitHub Pages 子路径
PLAYISLE_URL=http://127.0.0.1:4174/playisle/ npm run test:browser

# Cloudflare 本地模拟
PLAYISLE_URL=http://127.0.0.1:8796/ npm run test:browser
```

</details>

[兼容性样本](tests/fixtures/v1.json) 来自 V1.0 的独立测试浏览器，包含八款游戏的九份进行中存档。另有[模拟 V1.1-C 备份](tests/fixtures/v11c.json)，覆盖多难度、推箱子关卡纪录和彩虹泡泡。[V1.4-C 测试备份](tests/fixtures/v14c.json)覆盖 17 款游戏的 61 个模式，用于验证恢复、重新导出和撤回。浏览器回归在隔离环境中检查旧版续玩、真实文件导出、导入预览、取消、替换和撤回。运行两种构建时均会包含 stats/ 页面。

打砖块的八关挑战独立记录通关数、双层砖状态和道具剩余时间，经典存档仍使用原键。含打砖块新模式数据的备份需在 V1.4-C 或后续兼容版本恢复。

## 三消关卡维护

缤纷三消的固定关卡配置见 [规则](src/games/match3/rules.ts)，每关有一条[通关路线](tests/fixtures/match3.json)。坐标从左上角 0 开始，逐行到右下角 63，每对数字表示一次交换。追加关卡时保留原关卡的顺序、种子和补子算法，补充对应路线后运行 `npm test`。

## 增加一款游戏

可以从 [数字华容道](src/games/fifteen/) 入手。它把棋盘规则、页面交互和样式分开，适合参考如何接入计时和存档。

1. 在 [游戏清单](src/platform/catalog.ts) 登记 ID、名称、分类、插画、配色和成绩类型。大厅、收藏、模式进度、随机入口和构建流程共用这份清单，第一项是推荐游戏。已发布的 ID 会用于直链和存档，改名会影响老玩家。游戏默认使用 `metric`，各模式可通过 `metrics` 覆盖。大厅、游戏页和战绩页统一调用 `metricFor` 读取。
2. 创建 `play/<id>/index.html` 和 `src/games/<id>/`。将纯规则放进 `rules.ts`，在 `index.ts` 处理输入和渲染，用 `style.css` 定义样式。插画放在 [public/](public/)，动态生成站内链接时使用 [base.ts](src/shared/ui/base.ts) 导出的 `root`。
3. 接入 [游戏页](src/shared/ui/game.ts)的暂停、续玩、重开和结算。用 `suspend` 和 `resume` 管理动画与[计时器](src/shared/clock.ts)，按游戏和模式区分存档。首次有效操作调用 `ui.start()`，只浏览页面不记入游玩顺序。未开始或已结算的局面向 `ui.update` 传入空进度。现有存档键使用 `arcade:v1:` 前缀。
4. 在游戏目录的 `storage.ts` 实现局面校验，并加入[存档注册表](src/games/storage.ts)。额外存储键的处理见[存档约定](docs/architecture.md#存档兼容)。默认按游戏和模式处理 run、best、stats。首次有效操作调用 ui.start()，正常结算走 ui.end()。新增难度时同时更新 [modeLabels](src/platform/catalog.ts)。[统计模块](src/platform/statistics.ts) 只按天汇总时长、按模式累计局数，不保存每次操作。
5. 在 [tests/](tests/) 添加规则测试，在 [tests/e2e/](tests/e2e/) 补充桌面和触屏场景，并更新浏览器测试中的游戏数量断言。将参考资料和素材许可同时写入下方表格和[游戏内关于页](src/pages/credits/index.ts)。

## 来源与致谢

[budingu.com 的 Trap Pony](https://budingu.com/play/trap-pony/) 是项目最初的围堵玩法灵感。十七款游戏的规则都由小玩岛独立实现。[大厅和游戏插画](public/)均为原创 SVG，提示音由浏览器实时合成。项目没有使用该站或参考仓库的图片、字体、音频及打包文件。

| 游戏 | 参考仓库与作者 | 借鉴的玩法或算法 | 上游许可 |
| --- | --- | --- | --- |
| 围住小猫 | [ganlvtech/phaser-catch-the-cat](https://github.com/ganlvtech/phaser-catch-the-cat/tree/75b67f97a405dd5b0fc8a48d8f647efb72f070a3) · Ganlv | [六个相邻格子的计算和筑墙顺序](https://github.com/ganlvtech/phaser-catch-the-cat/blob/75b67f97a405dd5b0fc8a48d8f647efb72f070a3/src/scenes/mainScene.ts)、[按出口距离和路线数选路](https://github.com/ganlvtech/phaser-catch-the-cat/blob/75b67f97a405dd5b0fc8a48d8f647efb72f070a3/src/solvers/nearestSolver.ts) | [MIT](public/cat-license.txt) |
| 2048 | [gabrielecirulli/2048](https://github.com/gabrielecirulli/2048/tree/478b6ec346e3787f589e4af751378d06ded4cbbc) · Gabriele Cirulli | [移动、合并、计分和新方块的生成规则](https://github.com/gabrielecirulli/2048/blob/478b6ec346e3787f589e4af751378d06ded4cbbc/js/game_manager.js) | [MIT](public/2048-license.txt) |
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

## 许可

小玩岛的代码及原创 SVG 以 [MIT](LICENSE) 发布。复制或分发时请保留版权和许可声明。各依赖遵循各自的许可。也可在[关于小玩岛](https://liu-yly.github.io/playisle/credits/)查看参考项目和上游许可。

## 参与开发

请先阅读[开发规范](CONTRIBUTING.md)。从最新的 origin/main 建分支，通过 PR 和两组自动检查后合并。
