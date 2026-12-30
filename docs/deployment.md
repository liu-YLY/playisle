# 部署小玩岛

小玩岛以纯静态站点发布。对局、存档、音效和棋类计算都在浏览器运行。Cloudflare 默认以 Free 账号为目标，使用 Workers 静态资源托管。默认安装无需外部数据库、对象存储或 AI 服务。

## 构建与预览

在项目目录用 Node.js 24 执行 npm ci，再按目标构建。

| 目标 | 构建命令 | 产物目录 | 本地验证 |
| --- | --- | --- | --- |
| GitHub Pages 主站 | `npm run build:pages` | `dist-pages/` | `npm run preview:pages` · [打开预览](http://127.0.0.1:4174/playisle/) |
| Cloudflare Workers 静态资源 | `npm run build` | `dist/` | `npm run cf:local` · [打开预览](http://127.0.0.1:8796/) |

两种构建都会先做 TypeScript 类型检查。[Vite 配置](../vite.config.js)为 GitHub Pages 添加 `/playisle/` 前缀，Cloudflare 则从 `/` 提供文件。发布时请使用对应的产物目录。

## GitHub Pages

在仓库的 **Settings → Pages → Source** 选择 **GitHub Actions**。[发布工作流](../.github/workflows/pages.yml)会并行检查两种构建，包含规则测试、浏览器回归和 Cloudflare 部署预检。

- 以 `main` 为目标分支的拉取请求只运行检查。
- 推送到 `main` 或在 `main` 手动运行工作流时，两组检查都通过后才会发布 GitHub Pages。可在 [Actions](https://github.com/liu-YLY/playisle/actions/workflows/pages.yml) 查看结果。
- 如果需要回滚，从最新 `main` 建回滚分支，还原对应提交，通过 PR 重新发布。

如果 Fork 后修改了仓库名，记得同步更新 [Vite 配置](../vite.config.js)中的路径前缀和工作流里的 Pages 测试地址。

## Cloudflare Workers 静态资源

[Wrangler 配置](../wrangler.jsonc)只发布静态文件。各游戏直链对应独立目录，不需要单页应用回退。未知路径返回 404。

### 首次部署到 Cloudflare Free

1. 点击 [README 中的 Deploy to Cloudflare 按钮](../README.md#部署)，登录并选择自己的 Cloudflare Free 账号，再按提示授权 GitHub。按钮流程会在你选择的 GitHub 账号下新建一份仓库，并将其连接到 Workers Builds。
2. 确认新仓库名称和 Worker 名称。检查构建命令为 `npm run build`，部署命令为 `npx wrangler deploy`，然后开始部署。构建从仓库根目录运行，静态文件目录 `dist/` 已在 Wrangler 配置中设置。
3. 构建成功后打开分配的 `*.workers.dev` 地址，按[发布前核对](#发布前核对)检查。后续向连接的生产分支推送会触发部署。

如果已经有自己的 fork，可在 Cloudflare 的 **Workers & Pages → Create application** 选择 **GitHub** 并连接该仓库，将 Worker 名称与 `wrangler.jsonc` 中的 `name` 保持一致。填写相同的构建和部署命令，选择 **Save and Deploy**。参见 [Deploy to Cloudflare 官方指南](https://developers.cloudflare.com/workers/platform/deploy-buttons/)和 [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/#connect-a-new-worker)。

### 资源预算与本地发布

`npm run build` 在生成 `dist/` 后输出文件数、总字节数和最大文件。可以用 `npm run cf:budget` 单独检查已有产物。当前预检统计 `dist/` 中的文件，超过 Workers Free 每版本 20,000 个静态文件或单文件 25 MiB 时构建失败。总大小用于跟踪构建体积。参见 [Workers 平台限制](https://developers.cloudflare.com/workers/platform/limits/#static-assets)。

构建后执行 `npm run cf:check` 做 Wrangler 部署预检。GitHub Actions 的 Cloudflare 路径也会检查预算和 Wrangler 配置。手动发布时，先确认目标账号、`wrangler.jsonc` 中的 Worker 名称和上一版部署记录，再执行 `npx wrangler deploy`。

### 回退部署

在 Cloudflare 的 **Workers & Pages → 对应 Worker → Deployments** 中，找到上一版已验证的部署，通过该条目的菜单选择 **Rollback**。回退后重新查验大厅、游戏直链以及当前版本。如果问题来自仓库改动，同时在生产分支修正相应提交，供后续构建使用。参见 [Cloudflare 回退文档](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/)。

## 选择发布哪些游戏

默认发布已注册的全部游戏。需要精简站点时，在仓库根目录创建 `games.config.json`，列出至少一个游戏 ID。

```json
{
  "include": ["gomoku", "snake", "2048", "sudoku"]
}
```

ID 与 `src/games/` 下含有 `manifest.ts` 的目录名一致。构建保持目录的原有展示顺序。修改列表后重新构建并发布。删除配置文件即可恢复完整站点。

构建仅生成选中游戏的页面入口与交互资源。为兼容全量备份，关卡验证所需的规则和数据仍可随备份模块加载。停用游戏会隐藏其大厅卡片、续玩和战绩入口，已保存的局面与成绩仍可备份，重新启用后恢复展示。导入仍遵循[整体替换](playing.md#战绩与备份)约定。

## 发布前核对

- 在登录账号下核对目标 Worker、域名和构建目录。PR 中的 `cf:check` 是部署预检。
- 从上线地址打开大厅、战绩页和至少一个游戏的独立链接。确认资源路径正确，未知的 Cloudflare 路径返回 404。
- 自定义域名、不同端口及预览地址使用各自的浏览器存储。迁移前参考[战绩与备份](playing.md#战绩与备份)导出备份。
- 新增大文件或服务端功能前，核对[静态资源计费与限制](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)和[Workers 平台限制](https://developers.cloudflare.com/workers/platform/limits/)。
- 浏览器回归的运行方法见[测试双路径](testing.md#测试双路径)。
