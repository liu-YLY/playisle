# 悬疑调查选型记录（V2.1-A）

本记录对应 [文字游戏 V2 迭代计划](story-v2-plan.md#v21) 的 V2.1-A。调研与试玩日期为 2027-01-02。目标是先确认能否直接迁移一款可静态部署、授权可核实的悬疑调查作品；若候选不满足「调查顺序引起下游差异」等准入条件，则用同一张评估表评估原创方案。候选评估表与评分口径来自[工作表](story-v2-worksheets.md#selection)。

结论先行：**没有候选同时满足授权可证实、纯静态运行、中文与触屏可用，并能展示至少两处由调查顺序引起的下游差异。** 因此按计划选择**原创方案**，候选只保留可借鉴的交互思路，不复制其文本、图片、音频或代码。

## 候选与授权核实

检索途径包括 GitHub 仓库搜索、公开网页检索和仓库直接克隆；每个入围仓库以 `--depth 1` 固定提交，并在本地读取 `LICENSE`、`README` 与源码。只在第三方创作平台页面看到、找不到可核验仓库与许可证原文的中文作品（例如平台页提到的古风探案工程）未计入候选。

| 候选 | 仓库与固定提交 | 许可证原文与范围 | 运行方式与依赖 | 语言与入口 | 初筛结果 |
| --- | --- | --- | --- | --- | --- |
| 隐私推理游戏 | [anoni-net/privacy-mystery](https://github.com/anoni-net/privacy-mystery) `e533ae2` | `LICENSE`：MIT（Copyright 2026 anoni.net 匿名網路社群）；`LICENSE-CONTENT`：剧本、人物、对话、提示、图片及加密解答为 CC BY 4.0，并列出署名方式；代码与页面 HTML/CSS/JS 为 MIT | `node scripts/build.mjs` 输出 `dist/mystery/`，无 `package.json` 与 npm 依赖；互动版纯静态 HTML/CSS/JS，进度存 `localStorage`，默认不请求外部资源 | 正体中文、简体中文、英文；简体版 `/zh-cn/` | 通过，进入试玩 |
| Desktop Detective | [KitsuneTech1/DesktopDetective](https://github.com/KitsuneTech1/DesktopDetective) `a4c07e5` | `LICENSE` 与 `desktop-detective/package.json` 均为 MIT（Copyright 2026 Kitsune Technologies LLC）；图标使用 emoji，截图功能从 CDN 加载 `html2canvas`（README 明示，离线会失效） | 无构建步骤，静态 HTML/CSS/JS；本地可用 `npm start` 内置 Node 静态服务；存档与笔记用 `localStorage` | 英文；单案件「The CEO's Last Meeting」，另有两个锁定占位案件 | 通过，进入试玩 |
| House of Flies | [metalgearsnake427-lgtm/House-Of-flies-](https://github.com/metalgearsnake427-lgtm/House-Of-flies-) `6ef8346` | `LICENSE`：MIT（Copyright 2026 Dunkyatchkovesh） | 单个 `index.html`（170,920 字节）内联 HTML/CSS/JS、内联 SVG 肖像与 Web Audio；无框架、无外部资源；四个本地存档位 | 英文；5 个案件与 200 卷档案，每个案件 5 条结局路线 | 通过，进入试玩 |
| El Gran Misteri | [danielmoronyo/el-gran-misteri](https://github.com/danielmoronyo/el-gran-misteri) `b3dc4f6` | `LICENSE`：MIT（Copyright 2026 El Gran Misteri）；README 列出 Google Fonts 的 Bangers、Nunito、Yusei Magic，字体单项授权原文未逐项核验 | 单个 `index.html`（8,329,968 字节），内联脚本与素材；`localStorage` 自动存档；可离线运行 | 西班牙语、英语、瓦伦西亚语；两个短案件，无中文 | 通过，进入试玩 |
| 未明旧案柜 | [momozi1996/awesome-chinese-folk-game](https://github.com/momozi1996/awesome-chinese-folk-game) `e9b0c54` | README 徽章与「许可」段声称代码 MIT、内容 CC BY-NC-SA 4.0 并链接 `LICENSE`，但仓库根目录没有 `LICENSE` 文件；`NOTICE.md` 明确写「本仓库尚未选定统一开源许可证」，并说明参考主题未完成第三方权利核验、系统 TTS 语音的再分发权利尚未核验 | 纯 Python 标准库本地启动或直接打开 `src/forum_system/index.html`；原生 JS 与本地 `localStorage` | 中文；9 个可玩案卷，调查机制最贴近目标 | 排除：授权声明自相矛盾且缺少许可证原文，不进入实现与试玩 |
| SQLNoir | [hristo2612/SQLNoir](https://github.com/hristo2612/SQLNoir)（GitHub 元数据标注 MIT） | 仓库元数据 MIT；未进一步试用 | `package.json` 依赖 Next.js、Supabase、Stripe、PostHog，不是纯静态构建 | 英文；用 SQL 查案 | 初筛排除：需要服务端与外部服务，不满足静态部署约定 |

### 授权范围与替换安排

- **privacy-mystery**：代码 MIT、内容和图片 CC BY 4.0，允许修改、翻译与再发布；若直接复用需要保留版权与许可证文本、标注作者 anoni.net 与改动说明。本地构建未设置 `CASE_KEY` / `CASE_KEY_02`，因此只生成互动版；静态版与 PDF 版需要密钥解开结局页，这是接入时必须替换或自管的答案加密环节。字体只用系统字体栈，不加载网络字体。
- **Desktop Detective**：代码与案件数据为 MIT；emoji 图标若保留需接受平台字体差异，截图依赖 CDN 的 `html2canvas`，移植时需改为本地打包或移除。
- **House of Flies**：单文件 MIT；全部 5 个案件、200 卷档案文本与内联 SVG、Web Audio 均为作者原创内容，授权允许再发布，但英译中与内容量是主要成本。
- **El Gran Misteri**：MIT；若迁移，需逐项核对或替换字体，并将西/英/瓦三语内容整理为中文。
- **未明旧案柜**：在作者补齐许可证与权利说明前不能作为素材来源。

## 试玩记录

试玩均在本地静态 HTTP 服务、隔离 Chromium 1280×850 窗口中完成；只记录实际观察到的界面与文本，未完成的路线标为未测。

| 候选 | 开局 | 关键分歧 | 结局与观察 | 顺序差异结论 |
| --- | --- | --- | --- | --- |
| privacy-mystery | 简体大厅点「开始调查」进入《夜鹭事件》；加密通信里夜鹭请求匿名协助，首个回复可选「是，我是今晚值班的志愿者」或「先确认设备和网络安全」，两分支给出不同对白后汇合到同一主线；随后依次出现 6 处回复选择 | 论坛回帖建议把爆料照片传到线上 EXIF 工具；源码中上传原始照片会触发 `mistakes=1` 与阿雾的警告，而下载后用本地 `exiftool` 读取不会记失误，这是方法选择的代价 | 未达结局。试玩推进到第 6 个对话选择；源码层结案报告按 `need` / `deny` / `exact` 校验证据组合与指认对象，错误报告会增加 `wrong` 并下调整体评等，资深模式三次错误结束案件 | 否。`AWU_BASE` 给出固定的「建议顺序」，自由探索只会改变获得线索的先后，报告判定与后续对话取决于证据集合与是否踩陷阱，不因调查顺序改变访问权或证词 |
| Desktop Detective | 启动过场后进入案件列表，点案件卡看到简报（死者、死因、时间窗与任务），再点「BEGIN INVESTIGATION」进入模拟桌面；桌面有 My Files、Email、Messages、Photos、Calendar、Browser、Recycle Bin 七个应用，双击打开文件资源管理器可见目录 | 无门槛：README 明示即使未收集 3 条支持证据也可随时点 Accuse；实际测试中对 Maya Gupta 指认与对 Tyler Ross 指认走同一入口 | 错误指认 Maya Gupta 进入「WRONG ACCUSATION」结局页，正确指认 Tyler Ross 进入「CASE CLOSED」并展示真相；错误页只有返回菜单，没有 README 所称的继续重试入口，属于文档与实现不一致 | 否。打开应用和文件只增加笔记素材，指认结果只由嫌疑人 ID 决定，查看顺序不影响任何后续状态 |
| House of Flies | 首屏「ENTER THE HOUSE」→ 四个本地存档位 → 案件目录选「01//R THE WHITE RATION」→ 3 幕对话；逐行推进后场景 1、2 各选择一个行动，选项会写入证据、`flags` 并改动清晰度、压力、信任、时间四项数值 | 选择「查扣留配给卡」类行动会归档证据并提高清晰度，选择放弃问讯会扣信任并占用时间；源码中每案 5 条结局由嫌疑人是否正确、拼图是否解开及清晰度 / 压力 / 信任阈值共同决定 | 实际走完三幕并在证据未集齐、拼图未解时于指认界面选择正确嫌疑人 VERA LYE，得到「ENDING 2/5 // FILE CLOSED?」及「用配给卡只能证明短缺，不能证明谋杀」的结局文本；指认前数值为 CLARITY 52、PRESSURE 22、TRUST 52、TIME 2 | 未证实。场景是固定顺序推进，分支在数值与结局路线上；换序、换线索先后带来的下游差异没有在首轮试玩中出现，需完整解谜才能进一步确认 |
| El Gran Misteri | 选择英语 → PLAY → 选「The Missing Penguin」→ 阅读案情卡并「START INVESTIGATING」→ 地图只有 Deli counter 可进，其余三处锁定；执行 SEARCH 获得第一条线索（收银小票 6:25 PM 与火腿碎屑），线索进度 1/4 | 地点按主线逐步解锁，无跳序入口；ACCUSE 按钮要求至少 5 条线索与 1 条矛盾才可用 | 未达结局。源码的 `accuse` 分支只比较所选 `suspectId` 与案件 `culprit`，正确进入 win、错误累加 `failedAccusations`；矛盾是固定的线索与证词配对 | 否。固定解锁顺序加集合式线索/矛盾，不存在调查顺序导致的不同访问权或证词 |

## 评分

权重取自工作表：决策后果 30、内容与重玩 25、中文和触屏 15、本地运行与存档 20、持续维护 10。每项 0–5 分，加权总分为各项分数乘权重之和除以 5。未测或未核实的部分不计入高分依据。

| 候选 | 决策后果 30 | 内容与重玩 25 | 中文和触屏 15 | 本地运行与存档 20 | 持续维护 10 | 加权总分 | 取舍 |
| --- | --- | --- | --- | --- | --- | ---: | --- |
| 隐私推理游戏 | 2 | 4 | 4 | 5 | 4 | 72 | 授权最清晰、静态与中文最完整；但证据集合式判定，调查顺序不改变下游，不满足 V2.1 核心目标 |
| Desktop Detective | 1 | 2 | 1 | 4 | 3 | 41 | 无证据门槛、单案件英文、结论只看嫌疑人 ID；适合作为桌面取证界面参考，不进入实现 |
| House of Flies | 2 | 4 | 1 | 4 | 1 | 53 | 分支、数值和结局路线丰富；但场景顺序固定、全英文长篇、单人维护、翻译与解谜回归成本最高 |
| El Gran Misteri | 1 | 2 | 1 | 4 | 1 | 37 | 固定解锁顺序、短案件、无中文；单文件 8.3 MB 不利于按需加载 |
| **原创方案** | 5 | 4 | 5 | 5 | 4 | **93** | 以三地点、三证人、两条矛盾证词和有限行动构成调查顺序差异，直接接入现有共享故事层 |

各项评分依据：

- **隐私推理游戏**：决策 2 分——错误报告与线上工具陷阱有真实代价，但顺序无关；内容 4 分——两案各约 45–75 分钟、三语与资深模式，但案件数少；中文与触屏 4 分——简中完整、README 说明移动端为单屏 App 布局，本次只实测桌面 1280；本地 5 分——Node 标准库构建、无网络请求、`localStorage`；维护 4 分——2026-12-27 仍更新、有测试与构建脚本，社区规模尚小。
- **Desktop Detective**：决策 1 分——任意时刻可指认且无证据校验；内容 2 分——仅一个完整案件，另两个为锁定占位；中文与触屏 1 分——仅英文、桌面模拟界面不是触屏优先；本地 4 分——静态无构建、笔记本地存储，截图依赖外网 CDN；维护 3 分——2026-12 有 CI 与测试，单人小仓库。
- **House of Flies**：决策 2 分——对话选择改变数值与结局路线，但顺序差异未证实；内容 4 分——5 案、200 卷档案、每案 5 结局；中文与触屏 1 分——仅英文，触屏有专门控制但中文缺失；本地 4 分——单文件离线可玩、四个存档位，首屏加载全部 170 KB 脚本；维护 1 分——0 star、单作者、2026-06 后无更新，回归依赖手工。
- **El Gran Misteri**：决策 1 分——固定解锁与集合判定；内容 2 分——两个流程较短的案件；中文与触屏 1 分——无中文、界面偏点击对话；本地 4 分——单文件离线自动存档，但 8.3 MB 单文件违背正文分包目标；维护 1 分——0 star、无测试，2026-09 后无更新。

## 原创方案与两项顺序差异

原创方案暂名《闭馆之后》：闭馆夜珍本失窃，三个地点（借阅厅、修复室、夜间值班室）、三名证人（管理员罗青、修书人沈砚、保安老顾）、两条互相矛盾的证词（罗青称沈砚 21:10 前已离馆；老顾称 21:30 看见修复室亮灯），玩家有四次行动（走访或出示证物），闭馆铃响前必须结案。关键证物为借阅登记卡副本与修复室门禁单副本。设计直接复用 [共享故事层](architecture.md) 的 `decisionTrail`、`archive` 与阅读组件，不引入第三方文本或素材。

### 差异一：同一证物先交给不同人，改变后续访问权

| 顺序 | 第一步 | 第二步 | 后续可访问与证据 |
| --- | --- | --- | --- |
| A | 把门禁单副本交给修复师沈砚 | 沈砚承认 21:20 进过修复室，交出工作台钥匙，修复室开启 | 可取得修复室里的第二件物证；门禁单留在沈砚处，之后老顾处缺原件 |
| B | 把门禁单副本交给保安老顾 | 老顾按规程封存原件并要求馆方授权，沈砚得知后拒绝开门 | 修复室当晚不可进入，缺少修复室物证；只能改走「保留疑点」或基于借阅卡的较弱结案 |

同一份证物在两种顺序下分别开启修复室或触发封存，后续可访问地点与可取得的证据不同；读档回到「出示证物」决定前仍能改走另一条路。

### 差异二：先问哪名证人，改变另一人的后续证词

| 顺序 | 第一次询问 | 后续证词 | 可结案路线 |
| --- | --- | --- | --- |
| C | 先问罗青 | 罗青借故离开并用内线电话提醒老顾；之后问老顾只得到「按登记簿，21:20 后无人进出」，不提供 21:30 灯光证词 | 两条证词被对齐，只能凭物证保留疑点或误判 |
| D | 先问老顾 | 老顾尚未被提醒，说出 21:30 修复室亮灯并同意作证；再问罗青时无法串供，改口承认没有亲自核对门禁 | 证词矛盾成立，可在结案报告里查明真相，也可只公开部分事实保护证人 |

两种顺序造成不同的证人配合状态、可获得的证词和可结案类型，且没有任何关键证据时仍允许以「保留疑点」结束，符合 V2.1 目标与「没有关键证据仍可结束本局」的方向；V2.1-B 将用第一段可玩内容验证这两处差异并补上存档与回溯用例。

### 保留、替换与成本

- **保留的玩法思路**（只借鉴交互模式，不复制实现）：privacy-mystery 的「线索自动归档 + 可钉选调查板 + 结案报告分项校验与评等代价」；House of Flies 的「选择消耗有限时间并改变结局路线」；Desktop Detective 的「按地点切换查看资料」。这些与现有共享阅读组件、`archive.ts`、平台 `GameStorage` 的兼容性最好。
- **需要替换的资产**：若未来直接采用任一候选，其全部界面文案、剧本、人物、插图、图标、音频、字体与构建脚本都需替换或按许可证署名；本次选择原创，因此不引入任何候选文本、图片、音频或依赖，只使用 PlayIsle 现有 SVG 与 UI 体系。字体沿用系统字体与现有站点字体；音效沿用现有 Web Audio 点击音。
- **预估成本**（相对工作量，非时间承诺）：剧情整理中（原创约 5–8 个场景，3 证人 × 2 次询问 + 结案分支）；规则改写小（复用 `DecisionRules` 与 `decisionTrail`，新增「次数/出示」状态）；资源替换小（无需新图片或音频）；翻译校对无（原生中文）；回归中（顺序反例、回溯、存档与触屏需按 V2.1-B 验收补用例）。若改选 privacy-mystery 直接移植，需要重构接入 Vite 多页、替换答案加密与工程脚本、补齐触屏回归，约为大。
- **不采用候选实现的原因**：最接近的 privacy-mystery 授权允许改造，但它的核心是固定证据集推理，改造成顺序驱动需要重写剧本和状态机，且不能证明两项顺序差异；其余候选在授权、语言、静态拆分或维护度上至少一项明显不满足。按工作表规则「授权未明确、关键依赖无法替换或无法静态部署时暂不入选」，未明旧案柜与 SQLNoir 直接排除。

## 参考与核实记录

- [anoni-net/privacy-mystery](https://github.com/anoni-net/privacy-mystery) `e533ae2`：`LICENSE`、`LICENSE-CONTENT`、`README.md`、`engine/index.src.html`、`cases/01-night-heron/case.js`、`cases/01-night-heron/web/game.js`；本地以 `node scripts/build.mjs` 构建成功，源码中 `uploadPeek` 设置 `mistakes`，`INTRO` 给出开场分支，报告校验在 `engine/index.src.html`。
- [KitsuneTech1/DesktopDetective](https://github.com/KitsuneTech1/DesktopDetective) `a4c07e5`：`LICENSE`、`README.md`、`desktop-detective/js/main.js`、`desktop-detective/js/game-manager.js`、`desktop-detective/js/case-data.js`；本地 HTTP 服务下实际走通错误与正确两种指认结局。
- [metalgearsnake427-lgtm/House-Of-flies-](https://github.com/metalgearsnake427-lgtm/House-Of-flies-) `6ef8346`：`LICENSE`、`README.md`、`index.html`；实际完成第一案三幕、一次行动选择与一条「ENDING 2/5」路线，结局路由逻辑在 `accusation` 函数中。
- [danielmoronyo/el-gran-misteri](https://github.com/danielmoronyo/el-gran-misteri) `b3dc4f6`：`LICENSE`、`README.md`、`index.html`；实际完成开局、选案与一次地点搜索，`accuse` 与线索/矛盾数据结构在 `index.html` 内联脚本中。
- [momozi1996/awesome-chinese-folk-game](https://github.com/momozi1996/awesome-chinese-folk-game) `e9b0c54`：`README.md`、`NOTICE.md`，根目录无 `LICENSE` 文件；未进入试玩。
- [hristo2612/SQLNoir](https://github.com/hristo2612/SQLNoir)：`package.json` 与 GitHub 仓库元数据；未进入试玩。
