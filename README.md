# Environment 2.0 展示版

双击 `Preview.cmd`，浏览器会打开 [展示版首页](http://127.0.0.1:8758/)。保持预览窗口打开，按 Ctrl+C 退出。网站使用相对路径读取 JSON，请通过静态 HTTP 服务浏览。

## 日常使用

| 双击脚本 | 功能 |
|---|---|
| UpdatePublic.cmd | 只读导出、构建、整站校验、13 页浏览器检查，再同步替换 dist 和 release |
| Preview.cmd | 核对 SHA-256 清单，仅在 127.0.0.1 的 8758 端口提供 dist 内文件 |
| Verify.cmd | 独立复查字段、日期、静态资源、部署包和浏览器 |
| Export.cmd | 只导出并校验数据，结果在 snapshot/dist/data |
| Build.cmd | 执行与一键更新相同的完整流程 |

在 Windows 的本地 NTFS 磁盘上将 `Environment-Public` 与 `environment2.0` 放在同一级。构建使用原项目的便携 Python 和公开统计计算函数，浏览器检查使用 Node.js 22 或更高版本与 Chrome 或 Edge。支持用环境变量 `CHROME_PATH` 指定浏览器。日常先在原项目完成采集，再双击更新。正式网站只需一个静态文件服务器。

## 可交付文件

- `dist/` 是完整静态网站，入口为 `index.html`。可整体交给静态托管平台。
- `release/public-site.zip` 可解压为干净的 GitHub 仓库，包含 dist、文件摘要、换行设置和手动触发的 Pages 工作流。
- `release/sha256.txt` 列出经过检查的每份网站文件及其 SHA-256。替换内容时请用完整新包，避免遗留旧分片。
- `src/`、`exporter/`、`config/`、`tests/`、`reports/`、`work/` 和 `snapshot/` 均留在本机。测试日志中可能包含本机信息。发布范围以部署包为准。

## 数据和日期

更新使用一个 SQLite 只读事务，按 `batches.status = 'ok'` 且 `run_details.complete = 1` 选择最新累计归档时点。原系统把日报、补录和辅助任务分批提交。该时点包含此前已经入库的历史日报和补录。网页中各日的日报时间独立显示，较新的失败或部分完成批次留待下次成功归档。缺少合格批次或字段、文件、日期、浏览器检查失败时，保留上一次有效站点。失败详情写入 `reports/failure.json`。

日期选择器切换研究日。统计月报还可选择披露日，回到市场模块时选取当日或此前最近的交易日。历史日历支持两日比较、版本固定和上海时间回放。发布日期、采集时间、统计月份、日度数据所属日期和网站更新时间分别保留。历史重构可使用已补录资料，严格回放取截至指定时刻已归档的版本。缺测显示横杠或状态说明。

## 验收与发布

- [功能范围及排除项](AUDIT.md) · [公开字段白名单](FIELDS.md) · [数据来源](RIGHTS.md)
- [实测结果](ACCEPTANCE.md) · [数据一致性](COMPARE.md) · [原版兼容核验](COMPAT.md)
- [GitHub Pages、Google Firebase Hosting、Cloudflare Pages 部署](DEPLOY.md)

一键更新只在本机生成文件。访问者可下载网站内全部 JSON。
