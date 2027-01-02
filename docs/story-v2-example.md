# 新增文字冒险接入示例

本页以短篇《末班车的失物》为例，列出新增一个分支故事需要哪些文件、怎样从空档走到结局并重新读档，以及哪些存档会被拒绝。它是 [新增与维护游戏](games.md) 的补充，短篇仍只作为边界夹具：入口在 `preview/lost-property/`，不注册清单，因此不会出现在默认大厅、收藏或整站备份中。要发布为正式游戏，再按文末步骤注册。

## 文件

| 文件 | 职责 | 接线要点 |
| --- | --- | --- |
| [rules.ts](../src/stories/lost-property/rules.ts) | 状态、合法选择、结束条件与恢复校验 | 复用 [decision.ts](../src/shared/story/decision.ts) 的 `advanceDecision`、`decisionTrail`、`replayDecisions`；`restore` 先回放 `steps`，再逐字段比对存档中的状态。 |
| [content.ts](../src/stories/lost-property/content.ts) | 场景正文、人物关系、结局分组与图鉴文案 | 只导出数据和纯函数，返回 `StoryScene`、`Bond` 等共享类型；不改写状态。 |
| [archive.ts](../src/stories/lost-property/archive.ts) | 手动档、切换前备份、结局路线与通关数 | 复用 [archive.ts](../src/shared/story/archive.ts) 的 `Archive`、`emptyArchive`、`validBookmark`；存储键为 `lost-property:classic:run`、`:records`、`:archive`，三个手动档位。 |
| [reader.ts](../src/shared/story/reader.ts) · [reader.css](../src/shared/story/reader.css) | 共享阅读组件：正文与大字、选项与锁定项、关系图、图鉴筛选、存档卡片、回溯与切换确认 | 不引用具体游戏、DOM 全局或存储；只被一处调用的 `lockedNote` 留在《三日停航》的 [reader.ts](../src/games/three-days-ashore/reader.ts)，对应 `.guide-lock` 样式也在该游戏样式中。 |
| [game.ts](../src/shared/ui/game.ts) | 公共游戏页外壳 `gameShell` | 提供暂停、重开、续玩、焦点恢复与对话框；页面传 `story: true` 和 `storageKey`。 |
| [preview/lost-property/index.html](../preview/lost-property/index.html) | 独立预览入口 | 与 `play/<id>/index.html` 分开，不出现在默认大厅；由 [vite.config.js](../vite.config.js) 加入多页输入。 |
| [src/preview/lost-property/index.ts](../src/preview/lost-property/index.ts) · [style.css](../src/preview/lost-property/style.css) | 页面交互与样式 | 只保留人物、存档、回溯、图鉴四个面板，海图与行囊等面板省略；面板不推进故事，只读浏览不写进度。 |
| [tests/games/story-example.test.mjs](../tests/games/story-example.test.mjs) | 本页最小序列、坏档样本与大厅/备份隔离 | 由 `npm run check` 运行。 |
| [tests/games/story-reader.test.mjs](../tests/games/story-reader.test.mjs) | 共享阅读组件骨架、短篇内容与共享层隔离 | 同样由 `npm run check` 运行。 |
| [tests/e2e/lost-property.cjs](../tests/e2e/lost-property.cjs) | 浏览器回归 | 在 1280、390、320 宽度走完两条互斥结局、刷新续玩、手动读档、图鉴筛选、暂停、重开与回溯取消焦点。 |
| [tests/fixtures/lost-property-story.mjs](../tests/fixtures/lost-property-story.mjs) | 既有规则用例的再导出入口 | 只转发 `rules.ts`，不放测试逻辑。 |

## 最小行动序列

从空档开始，每个结局都有可重复的最短路线。规则只允许「查票」「问司机」「送还失物」三种行动；查票会把 `driverTrusted` 置为假，司机此后拒绝作证。

| 结局 ID | 行动序列 | 结局标题 | 说明 |
| --- | --- | --- | --- |
| `ticketClaim` | 查票 → 送还失物 | 半张剪口票 | 核对车票使 `ticketUsed` 为真，再送还。 |
| `driverWitness` | 问司机 → 送还失物 | 值班簿上的签名 | 司机先作证，再送还；送还时没有查票才判给司机作证。 |
| `returned` | 送还失物 | 失物簿上的第一行 | 不查票也不问司机。 |
| `leftOnBus` | 问司机 → 查票 | 空着的值班室窗口 | 两次行动都没送还，超过两次行动即错过末班。 |

两个互斥结局是 `ticketClaim` 与 `driverWitness`：查票后 `askDriver` 被锁定为「司机已经失信，拒绝担保」，同一局无法再请司机作证；先问司机再查票仍可拿到 `ticketClaim`，但要求送还时没有查票，所以一局只会按其中一个结局记录。空档分别走两条序列后，图鉴记录同时保留 `ticketClaim` 与 `driverWitness`，重复达成同一结局不追加记录。

重新读档：第一步后把当前状态写入手动档（`bookmark(state, time)`，经 `JSON.stringify` 往返后仍通过 `validBookmark` 与 `validArchive`），重开页面或刷新后续读该槽位，`restore` 得到相同 `steps`，继续「送还失物」仍到达 `ticketClaim`。每局结束清空自动进度 `run`，手动档与图鉴保留。

## 坏档样本

以下样本与 [story-example.test.mjs](../tests/games/story-example.test.mjs) 一一对应，均不改变有效存档：

| 样本 | 拒绝位置 | 结果 |
| --- | --- | --- |
| `null`、`[]`、`"checkTicket"`、`{}` | `restore` | 非对象、数组或缺少状态字段，返回 `null`。 |
| `{"steps":["wait"]}` | `restore` → `replayDecisions` | 未知行动，回放失败。 |
| `{"steps":["checkTicket","askDriver"]}` | `restore` → `replayDecisions` | 查票后问司机已锁定，顺序不合法。 |
| `{"steps":["checkTicket"]}` | `restore` | 缺少布尔状态字段，与回放结果不一致。 |
| `{"steps":["checkTicket"],"ticketUsed":false,"driverTrusted":false,"driverVouched":false,"returned":false}` | `restore` | 字段与决定推导出的状态不符。 |
| 手动档槽位只有 2 个或 4 个（空槽位用 `null` 合法） | `validArchive` | 槽位数量必须等于 `slotCount`（3）。 |
| 手动档 `save` 为非法状态或 `time` 为负数 | `validArchive` → `validBookmark` | 书签必须带合法时间与可恢复状态。 |
| `rounds: -1`、`previous: null`、`routes` 含未知结局 | `validArchive` | 通关数、切换前备份或路线 ID 非法。 |
| 整站备份的 `data` 含 `lost-property:classic:run` | [backup.ts](../src/platform/storage/backup.ts) `parseBackup` | 报「文件含有无法识别或损坏的存档」，因为预览键不在平台的存档校验表中。 |

## 做成正式游戏时

1. 把目录迁到 `src/games/<id>/`，补 `manifest.ts`、`index.ts` 与 `storage.ts`，按 [存档约定](architecture.md#存档兼容) 提交 `GameStorage` 的 `run` 与 `records` 校验。
2. 运行 `npm run games:sync` 生成 `play/<id>/index.html` 与注册文件；`vite.config.js` 不再需要单独的预览入口。
3. 对照 [schema.ts](../src/platform/storage/schema.ts) 与生成的存档校验表，验证备份导入、导出与撤回；同步[玩家指南](playing.md)、[来源与致谢](credits.md)和[站内关于页](../src/pages/credits/index.ts)。
4. 沿用本页的最小序列、坏档样本与浏览器场景，改指向 `play/<id>/` 并补首屏与触屏回归。示例目录与预览入口保留为边界夹具，不随正式游戏注册。

《闭馆之后》已按上述步骤完成正式接入，可对照 `src/games/closing-time/` 与[首案记录](story-v2-closing-time.md)的接入、存档校验与校对记录。
