# 小玩岛模块分工

小玩岛使用 Vite 多页面构建。对外路径由 HTML 入口决定，源码按职责组织。根路径和 GitHub Pages 的 `/playisle/` 共用同一份游戏逻辑。

| 修改目标 | 入口 | 约定 |
| --- | --- | --- |
| 游戏列表和模式 | [platform/catalog.ts](../src/platform/catalog.ts) | 各游戏的 manifest.ts 由 games:sync 收集。目录只加载清单，备份模块按需加载校验代码。 |
| 玩法与交互 | [games](../src/games/) 下对应游戏 | `rules.ts` 处理局面和胜负，`index.ts` 绑定输入和渲染，`style.css` 维护样式，`storage.ts` 校验旧局面。AI、关卡和题库按需独立。 |
| 大厅、战绩、关于页 | [pages](../src/pages/) | 每页通过自己的 `index.ts` 启动。备份弹窗位于战绩页。 |
| 暂停、续玩与结算 | [shared/ui/game.ts](../src/shared/ui/game.ts) | 游戏用 `page` 注册暂停与恢复回调，首次有效操作调用 `start`，结算时清除进行中的局面并结束统计。 |
| 复用交互 | [shared](../src/shared/) | 键盘快捷键过滤在 `input`，音效在 `audio`，模式栏和选关在 `ui`，公共样式在 `styles`。故事的选择校验、序列回放与选择前快照在 `shared/story/decision.ts`，书签、结局路线、记录追加与跨标签冲突保护在 `shared/story/archive.ts`；两者都不依赖具体游戏或界面，读写仍走平台存储。故事正文、选项、关系图、图鉴和面板交互在 `shared/story/reader.ts`，公共游戏页与短篇预览共用 `shared/ui/game.ts` 的暂停、重开、续玩和焦点恢复外壳。 |
| 每日题和战绩 | [platform](../src/platform/) | `daily.ts` 管理日期与挑战完成状态，`statistics.ts` 管理时长和局数，`library.ts` 组合最近游玩与续玩列表。 |

## 存档兼容

1. [local.ts](../src/platform/storage/local.ts) 管理本地读写、跨标签页冲突和恢复版本。沿用 `arcade:v1:` 前缀，局面示例为 `arcade:v1:snake:classic:run`。移动文件时保持游戏 ID、模式 ID、默认难度和存储键不变。
2. [progress.ts](../src/platform/storage/progress.ts) 决定哪些旧局面算作已开始。旧版可能在第一次绘制时就写入初始棋盘。调整保存时机要同时检查大厅可见性。
3. 每款游戏实现 [GameStorage](../src/platform/storage/validation.ts)，与清单放在同一目录。games:sync 根据目录生成[存档注册表](../src/games/storage.ts)，已注册而暂未启用的游戏也保留校验。`run` 接收局面、模式和整份数据，后者用于核对关卡解锁进度。按需声明 `records`、`stageCount` 和 `bestTime`。
4. [schema.ts](../src/platform/storage/schema.ts) 为各模式登记进度、纪录、统计和其他允许导入的键。新增存储类型时，同时补充合法备份和损坏备份用例。
5. [backup.ts](../src/platform/storage/backup.ts) 管理格式版本 1 的解析、快照、恢复与撤回。恢复前重新比对预览时的本地数据，写入失败时回滚。不要在单款游戏里直接执行整份备份替换。

## 验证改动

| 场景 | 验证方法 |
| --- | --- |
| 规则变化 | 在 [tests/games](../tests/games/) 下按游戏 ID 查找测试，覆盖能改变结果的边界。 |
| 读写或统计变化 | 检查 [tests/platform](../tests/platform/) 和 [tests/compatibility](../tests/compatibility/)，对比恢复后的数据和撤回前的快照。 |
| 新增历史样本 | 在 [tests/fixtures](../tests/fixtures/) 添加独立测试数据，固定旧样本。V1.4-C 样本由历史提交 `a47c7a5` 的备份模块和模拟局面生成，包含 61 个模式。 |
| 页面交互或路径变化 | 按 [测试指南](testing.md#测试双路径) 分别运行两套预览及 [浏览器回归](../tests/e2e/check.cjs)，检查触屏、桌面和资源请求。 |

执行 `npm run check` 可运行静态检查与 Node 测试。新增测试文件放在 `tests/<分组>/*.test.mjs`。浏览器场景通过 `tests/e2e/check.cjs` 调用，测试产生的截图写入仓库根目录的 `qa/`，不纳入版本控制。

## 交互和性能回归

- 暂停、继续、重开和结算由 `shared/ui/game.ts` 协调。放弃进度前调用 `confirmSwitch`，保留取消操作和键盘焦点。棋类使用 `platform/computer-turn.ts`，在暂停、离开或重开时取消任务，避免旧回合写入新局。
- [training.ts](../src/shared/ui/training.ts) 为支持训练的游戏提供 `?train=1` 入口。训练复用正式规则，单独初始化内存局面。传给 `selectMode`、`modeBar` 的练习标记负责保护模式偏好和切档链接，传给 `page` 的 `practice` 跳过正式进度、战绩和最近游玩记录。游戏自行写入的字段（如翻牌最佳用时）也要跳过。变速只改变累积到模拟循环的时间，保留固定物理步长。
- [board-match.ts](../src/shared/ui/board-match.ts) 管理棋类的执子设置、练习入口和复盘面板。各游戏按自己的规则生成复盘帧，复盘只读。结算后返回结果时只重绘弹窗，避免重复记分。残局用 `?puzzle=序号` 进入练习，不读取正式棋局，也不写入战绩。
- 棋局沿用原模式键。`second`、五子棋的 `restricted` 缺省时分别表示玩家先行、自由规则。四子棋的 `drops` 只记录已知的落子列，导入时逆推并校验起始局面。旧档缺少历史时从当前棋盘开始记录。
- 战绩页首次打开备份弹窗时才加载 `backup-panel.ts` 及游戏校验依赖。恢复后刷新页面时依据 `history.state.restored` 自动打开，保留立即撤回入口。
- 减少动画优先遵循设备的系统设置。浏览器偏好 `arcade:v1:reduceMotion` 独立于备份，导入和撤回不改变当前设备上的选择。
- 在相同浏览器、生产构建和测试数据下运行 `npm run test:performance`。脚本仅在隔离的测试上下文中统计资源、DOM 变化与存档写入。用 `PLAYISLE_URL` 切换预览地址，避免把开发服务器的模块数量同生产构建比较。
