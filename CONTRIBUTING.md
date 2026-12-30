# 小玩岛开发规范

## 分支与权限

- main 只接收已通过检查的 Pull Request。包括维护者和自动化工具在内，所有人都从最新的 origin/main 建分支，在分支上开发、提交和推送。禁止直接提交到 main、强推或删除 main。
- 功能用 feat/简述，修复用 fix/简述，文档用 docs/简述。没有写权限的贡献者从自己的 fork 提交 PR。维护者按需授予写权限，合并由有权限的维护者执行。
- 提交前检查账号和作者邮箱。本项目使用个人 GitHub 身份或该账号的 noreply 地址，禁止使用工作邮箱。使用 vscode.dev 时先确认账号和左下角分支。
- 合并前同步最新 main，解决所有评审讨论，等待 Pages 和 Cloudflare 两组 GitHub Actions 检查全部通过。个人维护阶段允许自合并。修改 CI 作业名或矩阵时须同步更新必需检查，避免阻塞后续 PR。

## 一次改动的流程

1. 执行 `git fetch origin`，再执行 `git switch --no-track -c feat/example origin/main`。一个分支聚焦一项改动。
2. 复用现有游戏入口和平台存储接口。保留已有游戏 ID、模式 ID 和存档键。新增游戏参照[接入指南](docs/games.md)，更新目录、来源与许可证说明、备份校验及对应测试。
3. 执行 `npm ci`、`npm run check`、`npm run build`、`npm run build:pages` 和 `npm run cf:check`。按[部署指南](docs/deployment.md#构建与预览)的预览方法分别检查根路径和 /playisle/，覆盖桌面和触屏。不要提交个人存档、凭证或本机路径。
4. 检查差异后提交到当前分支。PR 写明玩法或行为变化、验证结果、存档影响和已知限制，界面变动附截图。合并后确认 main 的 Pages 部署结果。回滚也通过新分支和 PR 完成。
5. PR 合并后删除原功能分支。GitHub 自动清理仓库内的源分支，维护者核对删除结果。执行 `git fetch origin --prune`，确认功能分支已合入 origin/main、没有额外提交或未保存改动后，切换到最新 main 或下一个功能分支，用 `git branch -d 分支名` 清理本地分支。若仍有独立提交或其他工作树正在使用，保留并核查，禁止强删。

## 目录和代码风格

- 遵循[模块分工和存档兼容约定](docs/architecture.md)。目录名使用小写英文，多个单词以连字符连接。游戏目录名沿用已经发布的 ID。
- 将规则与界面分开。在 TypeScript 中明确标记仅供类型检查的导入。同一条导入声明中的成员按名称排序，保留有副作用的模块加载顺序。公共模块须有实际调用方，避免在多个游戏中复制相同的输入判断。
- `npm run lint` 检查代码，`npm run format:check` 检查格式。`npm run format` 会改写受检文件，执行后检查差异。题库、关卡与历史 JSON 样本保留原有布局。
- `npm run check` 覆盖静态检查和单元测试。两条 CI 路径还会分别执行生产构建和浏览器测试，保留原来的必需检查名称。
