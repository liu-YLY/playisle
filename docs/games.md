# 新增与维护游戏

可以从[数字华容道](../src/games/fifteen/)入手。它把规则、页面交互、样式和存档校验分开。

1. 在 `src/games/<id>/` 中创建 `manifest.ts`、`index.ts` 和 `storage.ts`，按需添加纯规则、样式和资源。参考[游戏清单类型](../src/platform/game-manifest.ts)填入标题、分类、顺序、插画与成绩类型。插画文件放在 [public/](../public/)。多模式游戏在清单声明模式名称和可选的成绩类型覆盖。已发布的 ID 用于直链及存档。
2. 运行 `npm run games:sync`，自动注册清单、存档校验并为新游戏创建 `play/<id>/index.html`。新页面入口提交到仓库。生成的 TypeScript 注册文件由开发、构建及测试命令更新。
3. 接入[公共游戏页](../src/shared/ui/game.ts)的暂停、续玩、重开和结算。沿用[存档约定](architecture.md#存档兼容)区分各游戏和模式。生成站内链接时使用 [base.ts](../src/shared/ui/base.ts) 的 `root`。
4. 验证规则边界、历史备份与桌面、触屏路径。同步[玩家指南](playing.md)、[来源与致谢](credits.md)和[站内关于页](../src/pages/credits/index.ts)。

## 暂停收录或移除游戏

需要在部署中隐藏游戏时，按[部署指南](deployment.md#选择发布哪些游戏)配置选中的游戏，保留原模块及存档校验。重新启用后可继续原局。

确需删除游戏代码时，还要删除对应 HTML 入口并检查公共页面引用。删除存档校验后，含该游戏数据的备份会被当作不兼容备份拒绝。保留该模块的兼容版本用于恢复，或先实现经过历史样本验证的迁移方案。

## 三消关卡维护

缤纷三消的固定关卡配置见 [规则](../src/games/match3/rules.ts)，每关有一条[通关路线](../tests/fixtures/match3.json)。坐标从左上角 0 开始，逐行到右下角 63，每对数字表示一次交换。追加关卡时保留原关卡的顺序、种子和补子算法，补充对应路线后运行 `npm test`。
