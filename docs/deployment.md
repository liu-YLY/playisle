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

构建后运行 `npm run cf:check` 做部署预检。工作流不会发布到 Cloudflare。需要手动发布时，先确认目标账号和 Worker 名称，保留上一版产物，再执行 `npx wrangler deploy`。

## 发布前核对

- 在登录账号下核对目标 Worker、域名和构建目录。PR 中的 `cf:check` 是部署预检。
- 从上线地址打开大厅、战绩页和至少一个游戏的独立链接。确认资源路径正确，未知的 Cloudflare 路径返回 404。
- 自定义域名、不同端口及预览地址使用各自的浏览器存储。迁移前参考[战绩与备份](playing.md#战绩与备份)导出备份。
- 新增大文件或服务端功能前，核对[静态资源计费与限制](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)和[Workers 平台限制](https://developers.cloudflare.com/workers/platform/limits/)。
- 浏览器回归的运行方法见[测试双路径](testing.md#测试双路径)。
