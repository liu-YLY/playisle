# 新增与维护游戏

可以从 [数字华容道](../src/games/fifteen/) 入手。它把棋盘规则、页面交互和样式分开，适合参考如何接入计时和存档。

1. 在 [游戏清单](../src/platform/catalog.ts) 登记 ID、名称、分类、插画、配色和成绩类型。大厅、收藏、模式进度、随机入口和构建流程共用这份清单，第一项是推荐游戏。已发布的 ID 会用于直链和存档，改名会影响老玩家。游戏默认使用 `metric`，各模式可通过 `metrics` 覆盖。大厅、游戏页和战绩页统一调用 `metricFor` 读取。
2. 创建 `play/<id>/index.html` 和 `src/games/<id>/`。将纯规则放进 `rules.ts`，在 `index.ts` 处理输入和渲染，用 `style.css` 定义样式。插画放在 [public/](../public/)，动态生成站内链接时使用 [base.ts](../src/shared/ui/base.ts) 导出的 `root`。
3. 接入 [游戏页](../src/shared/ui/game.ts)的暂停、续玩、重开和结算。用 `suspend` 和 `resume` 管理动画与[计时器](../src/shared/clock.ts)，按游戏和模式区分存档。首次有效操作调用 `ui.start()`，只浏览页面不记入游玩顺序。未开始或已结算的局面向 `ui.update` 传入空进度。现有存档键使用 `arcade:v1:` 前缀。
4. 在游戏目录的 `storage.ts` 实现局面校验，并加入[存档注册表](../src/games/storage.ts)。额外存储键的处理见[存档约定](architecture.md#存档兼容)。默认按游戏和模式处理 run、best、stats。正常结算走 `ui.end()`。新增难度时同时更新 [modeLabels](../src/platform/catalog.ts)。[统计模块](../src/platform/statistics.ts) 只按天汇总时长、按模式累计局数，不保存每次操作。
5. 在 [tests/](../tests/) 添加规则测试，在 [tests/e2e/](../tests/e2e/) 补充桌面和触屏场景，并更新浏览器测试中的游戏数量断言。将参考资料和素材许可写入[来源与致谢](credits.md)和[游戏内关于页](../src/pages/credits/index.ts)。

## 暂停收录或移除游戏

现有目录、入口、模式标签、存档注册和备份规则需要配合变更。先检查大厅、续玩、每日挑战、战绩和两种构建对该游戏的引用。保留已发布的游戏与模式 ID，并验证包含该游戏的旧备份在变更后的行为。暂停收录时保留玩家数据，相关游戏恢复后应能继续原局。可选的游戏组合和缺失模块的备份策略在模块解耦阶段单独验收。

## 三消关卡维护

缤纷三消的固定关卡配置见 [规则](../src/games/match3/rules.ts)，每关有一条[通关路线](../tests/fixtures/match3.json)。坐标从左上角 0 开始，逐行到右下角 63，每对数字表示一次交换。追加关卡时保留原关卡的顺序、种子和补子算法，补充对应路线后运行 `npm test`。
