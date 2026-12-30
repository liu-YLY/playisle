# PlayIsle 开发指南

先读 [CONTRIBUTING.md](CONTRIBUTING.md)，确认当前分支、工作区和 GitHub 身份。项目维护使用个人账号或相应的 GitHub noreply 地址。从最新 `main` 开分支，通过 PR 提交。

| 修改范围 | 先阅读 |
| --- | --- |
| 游戏规则、注册或存档 | [模块分工](docs/architecture.md) · [游戏接入](docs/games.md) |
| 布局、输入、动效和反馈 | [游戏页面与交互](docs/game-design.md) · [音频](docs/audio.md) |
| 构建、站点路径或发布 | [部署](docs/deployment.md) |
| 回归或验收 | [测试与验收](docs/testing.md) |

## 实现约定

- 保持游戏逻辑、本机存档、音效和棋类分析在浏览器端。默认可部署到 Cloudflare Free 和 GitHub Pages，验证根路径和 Pages 子路径。
- 游戏规则放在各自目录，通过公共游戏页接入暂停、续玩、重开和结算。大厅目录保持轻量，按需加载关卡、引擎和备份校验。
- 已发布的游戏 ID、模式 ID、固定关卡和存档键是兼容接口。变更存档时用历史样本验证读取、续玩和备份恢复。练习和复盘应保护正式进度与战绩。
- 游戏玩法变化更新[玩家指南](docs/playing.md)。新增外部参考、素材或依赖时，同步[致谢](docs/credits.md)和[站内关于页](src/pages/credits/index.ts)。
- 选择覆盖实际回归的用例。PR 记录行为变化、验证结果、存档影响与未覆盖的场景。发布遵循贡献指南。

阶段目标见[路线图](docs/roadmap.md)。改变部署、兼容性或游戏规则的决定，应同步对应文档。
