# 文字游戏 V2.0-A 基线记录

本节记录 [V2.0 文字冒险引擎](story-v2-plan.md#v20) 的 V2.0-A：固定 V1.9-L 的行为、固定四类旧档样本，并用兼容性用例锁定恢复位置、可选项、下一步和通关次数。本轮不修改游戏业务代码。

## 基线环境

- 分支：`feat/story-v2-baseline`，从 `origin/main` 建立。
- 基线提交：`37420c6`（`Merge pull request #59 from liu-YLY/docs/story-v2-plan`）。V1.9-L 游戏代码与计划指定的 `6d0fe34` 一致，`37420c6` 只在其后增加了计划文档（`2492b14`）。
- 环境：Node.js `v24.9.0`、npm `11.6.0`。首次运行前执行 `npm ci`，安装 231 个包。
- 样本生成：V1.9-L 生产构建的独立 Chromium 153 无头上下文，未使用个人浏览器数据。

| 命令 | 结果 |
| --- | --- |
| `git status -sb` | `## feat/story-v2-baseline` |
| `git log -1 --oneline` | `37420c6 Merge pull request #59 from liu-YLY/docs/story-v2-plan` |
| `node --version` | `v24.9.0` |
| `npm ci` | 成功，`added 231 packages` |
| `npm run games:sync` | 生成 `src/games/*.generated.ts`。全新检出后直接运行下一行会因缺少注册文件报 `ERR_MODULE_NOT_FOUND`，因此基线命令已补上这一步。 |
| `node --test tests/games/three-days-ashore*.test.mjs` | 34 个用例全部通过，覆盖全结局路线、回溯、备份和终章核验 |
| `npm run check` | 退出码 0；ESLint、Prettier、TypeScript 通过，Node 测试 179 个全部通过 |
| `npm run build` | 退出码 0，3.14 秒；`dist/` 137 个文件、569,055 字节；最大文件 `assets/checkpoints-*.js` 83,790 字节 |
| `npm run build:pages` | 退出码 0，2.60 秒；`dist-pages/` 137 个文件、571,233 字节 |
| `npm run cf:check` | 退出码 0，`wrangler deploy --dry-run` 读取资源目录成功 |

`three-days-ashore-routes.test.mjs` 从空图鉴开始重放全部路线，确认全剧结局、首章交班和 v1 备份往返均可通过；固定样本加入后重新运行结果不变。

## 固定样本

样本位于 [story-v2-baseline.json](../tests/fixtures/story-v2-baseline.json)，由独立测试局实际游玩生成后一次性固定，只保留 `three-days-ashore:classic:*` 键，不含个人备份。每个样本自身是完整 v1 备份，可单独导入、撤回。

| 样本键 | 场景与恢复位置 | 可点选项 | 不可点选项（规则层） | 下一步结果 | 通关次数 |
| --- | --- | --- | --- | --- | --- |
| `legacyRecords` | 仅有交班与结局名：无进行中存档，图鉴记录 `relay`、`hold` 两次交班和 `mutual`、`watch` 两个结局，无手动档与证物来源；开局「雾中的交班单」 | 首日 `cot`、`knot`、`dispatch`、`clinic`、`wharf`、`tower`、`wait`；归档交班 `archive-relay`、`archive-hold` | 13 项：`pilot`、`survey`、`repair`、`shelter`、`audit`、`shore`、`parcel`、`promise`、`report`、`bellhouse`、`landHorn`、`bowHorn`、`reserve` | 沿用归档交班 `relay` 进入第二章 `storm`，可点 `signal`、`shelterCheck`、`standby` | 2（`stats.rounds`） |
| `councilBorrowedOil` | 借油后议事途中：第三章议事 `2 / 3`，`council` 为 `["doctor"]`，已用 1 轮，`owesOil` 为真 | `caretaker`、`repay`、`vote`、`listen` | 8 项：`captains`、`chart`、`doctor`、`openLedger`、`keeper`、`clerk`、`shoreVoice`、`boatVoice` | 补还 `repay` 后 `council` 为 `["doctor","repay"]`，欠油解除且仍算已用 1 轮；`caretaker` 保留欠油进入下一轮；`doctor`、`essential` 均不可推进 | 0（尚无 `stats` 键，按默认 0 计） |
| `weaveSingleMaterial` | 合卷只选一份材料：最后一页 `0 / 4`，`weave` 为 `["cloth"]`，五份终章材料齐全；`checkpoints` 含 15 条路线、`proofs` 三件证物与 `bonds` 三位证人，手动档为空 | `cloth`（放回）、`air` | 3 项：`stub`、`window`、`shift`，原因均为「这两份材料没有共同的记号。谁提到穿走了三十八码的鞋？」 | 选 `air` 得到 `["cloth","air"]`；放回 `cloth` 得到 `[]`；点 `window` 不可推进 | 15（`stats.rounds`） |
| `decadeTwoStopsWithSlot` | 十年后已访两站且含手动档：`decade.steps` 为 `["inlet","pier"]`，交接 `doorClass`、毕业 `satchel`、冬班 `reserveBoat`；手动档 1 与当前自动进度相同；`checkpoints` 含 19 条路线、三件证物与三位证人 | `homeEarly` | 0 项 | 选 `homeEarly` 后 `steps` 为 `["inlet","pier","homeEarly"]`，仍在十年后阶段 | 19（`stats.rounds`） |

在隔离浏览器按备份恢复后核对的首屏与按钮：

- `legacyRecords`：标题「雾中的交班单」，显示 `archive-relay`、`archive-hold` 与首日选项。
- `councilBorrowedOil`：标题「医师念出两列名字」，时钟「第三章 · 议事 2 / 3」，只显示 `caretaker`、`repay`、`vote`、`listen`，另列出 3 条当前可见的未满足安排。
- `weaveSingleMaterial`：标题「门后的鞋袋」，时钟「最后一页 · 已核实 0 / 4」，显示五份材料按钮；规则层仅 `cloth` 与 `air` 可推进。
- `decadeTwoStopsWithSlot`：标题「给下一个来上班的人」，时钟「十年后 · 落潮 · 末船」，只显示 `homeEarly`。

规则层的可点与不可点以 `choices()` 为准；界面会隐藏尚未取得对应线索的物品栏、人物栏行动以及已经办过的行动，因此可见的锁定条数可能更少。

## 兼容性测试与反例

[story-v2-baseline.test.mjs](../tests/compatibility/story-v2-baseline.test.mjs) 加载四份样本并固定上表的位置、可选项、下一步、通关次数、证物/证人来源和手动档内容，同时验证恢复、导出与撤回往返。运行结果：6 个用例全部通过。

| 被改动的样本 | 去掉的必要前置 | 结果 |
| --- | --- | --- |
| `councilBorrowedOil` | 从 `history` 去掉借油 `reserve` | `parseBackup` 与 `restore` 均拒绝，原数据不变 |
| `weaveSingleMaterial` | 从图鉴记录去掉终章结局 `homecoming` | 合卷材料不齐且路线来源失效，导入被拒，原数据不变 |
| `decadeTwoStopsWithSlot` | 从图鉴记录去掉交接结局 `doorClass` | 十年后路线缺少归档来源，导入被拒，原数据不变 |

反例以已恢复的 `legacyRecords` 为当前数据，确认拒绝导入后当前快照逐项不变。

遗留：生成样本的一次性脚本未提交，固定样本只保留在 `tests/fixtures/`；V2.0-B 起才抽取共享引擎，后续改动必须先保持本用例通过。

## V2.0-E 复核：首屏、正文分包与备份加载

V2.0-E 在本地把 V2.0-A 的构建重新产出并测量，作为同机对照。V2.0-A 工作树为提交 `7b46e86`，在 Node.js `v22.23.4`、npm `11.6.0` 下重建得到 137 个文件、569,055 字节、最大文件 83,790 字节，与上表一致；本轮分支 `feat/story-v2-verify`（`c1b72e8`，合并为 `6224369`）在相同环境构建。测量使用隔离 Chromium 上下文（Playwright 1.63），每次新开页面，读取 Resource Timing 的 `encodedBodySize`；资源请求按脚本、样式和图片分列。时间只作量级参考。

| 构建 | 文件数与总字节 | 最大文件 |
| --- | --- | --- |
| V2.0-A `7b46e86` | 137 个文件、569,055 字节 | `assets/checkpoints-*.js` 83,790 字节 |
| V2.0-E `feat/story-v2-verify` | 143 个文件、588,629 字节 | `assets/checkpoints-*.js` 83,791 字节 |

净增 6 个文件、19,574 字节，来自短篇预览入口、共享阅读组件（`reader-*.js` 3,914 字节、`reader-*.css` 6,337 字节、`decision-*.js` 1,342 字节）及预览自身的入口脚本和样式；《三日停航》的 `checkpoints-*.js` 只增加 1 字节。

| 页面与操作 | V2.0-A | V2.0-E | 说明 |
| --- | --- | --- | --- |
| 大厅 `/` 首屏 | 4 个脚本 8,987 字节，2 个样式 5,072 字节 | 4 个脚本 8,987 字节，2 个样式 5,072 字节 | 完全一致；大厅不加载 `checkpoints`、短篇预览或共享阅读组件，也不显示「末班车」入口。总请求数随懒加载 SVG 时机波动，不计入对照。 |
| 战绩页 `/stats/` 首屏 | 5 个脚本 10,011 字节 | 5 个脚本 10,029 字节 | 首屏不加载备份面板；`index-*.js` 增加 18 字节。 |
| 战绩页打开「备份与恢复」 | 新增 20 个请求 61,498 字节 | 新增 21 个请求 62,177 字节 | 按需加载备份面板与全部游戏校验；增加 1 个 `decision-*.js`（664 字节），`checkpoints-*.js` 由 34,894 增至 35,029 字节。 |
| 战绩页导入 `v14c.json` 并显示预览 | 5 次中位 30 ms | 5 次中位 30 ms | 导入预览不再请求新资源；解析与校验行为由平台测试覆盖。 |
| 《三日停航》游戏页 | 6 个脚本 79,108 字节，9 个资源 84,428 字节 | 8 个脚本 81,258 字节，12 个资源 86,937 字节 | 正文与校验仍在进入游戏页时才加载；新增 `reader-*.js` 1,880 字节、`reader-*.css` 1,813 字节、`decision-*.js` 664 字节，入口脚本由 34,948 降至 34,141 字节。 |
| 短篇预览 `/preview/lost-property/` | 无此入口 | 7 个脚本 18,852 字节，3 个样式 5,003 字节，共 11 个请求 24,242 字节 | 独立入口脚本 6,764 字节；只用共享阅读与外壳代码，不加载《三日停航》的正文分包。 |

共享层审计：`src/shared/story/` 的函数导出均有至少两处实际调用方；原本只被《三日停航》调用的 `lockedNote` 与其 `.guide-lock` 样式已迁回 `src/games/three-days-ashore/`，`Bond` 改为复用共享类型。短篇继续留在 `preview/lost-property/`，不进入注册表，因此大厅、收藏与整站备份都不包含它。
