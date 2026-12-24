# FE-042 生产依赖安全修复记录（2026-12-24）

> 任务：FE-042 · 触发：2026-12-23 全量评审 P3-F2（依赖审计报告归档）落地后本地复跑 `npm audit --omit=dev` 发现真实生产依赖漏洞。
> 代码提交：`a0ef3d8`（仅 `package-lock.json`）；分支：`dev`。

## 1. 范围

- 仅修复 `dependencies`（生产依赖）中可 semver 兼容升级的高危漏洞：`axios`、`follow-redirects`、`source-map-js`。
- 不修改 `package.json` 声明范围、不改业务代码、不改接口契约、不改构建配置。
- `echarts` 5.6.0 的 moderate 公告（GHSA-fgmj-fm8m-jvvx）仅 6.1.0 修复，涉及跨主版本默认主题/行为变更，本任务不擅自升级，登记为风险 R-17 后续专项评估。

## 2. 改动清单

- `package-lock.json`：`npm audit fix --omit=dev` 更新锁定版本：
  - `axios` 1.20.0 → 1.23.0（修复 GHSA-6746-99mh-37fc high、GHSA-26pv-57r2-4g6r moderate）
  - `follow-redirects` 1.16.0 → 1.16.3（修复 GHSA-q3jh-wrc6-jgq8 / GHSA-8r9p-f939-6h3c / GHSA-mrwp-f3q8-3g9p，均为 high）
  - `source-map-js` 1.2.1 → 1.3.0（修复 GHSA-68fv-2mgg-jv7q high）
- 审计前后对比：生产依赖漏洞 4 项（3 high + 1 moderate）→ 1 项（0 high / 0 critical / 1 moderate `echarts`）。
- 风险登记册新增 R-17 记录剩余 moderate 项与缓解措施；质量计划更新当前覆盖率与依赖审计基线。

## 3. 验证证据

- `npm ci`：通过（按更新后的 lockfile 完整安装）。
- `npm audit --omit=dev --audit-level=high --registry=https://registry.npmjs.org`：退出码 0，漏洞统计 `high=0 / critical=0 / moderate=1（echarts）`。
- `npm run check:registry`：通过；`npm run lint`：0 errors（32 存量 warnings）；`npm run check:comments`：298 文件通过；`npm run format:check`：通过。
- `npm run build`：通过（vue-tsc + vite）。
- `npm run test:report`：90 文件 / 798 用例全绿，覆盖率行 77.62% / 语句 75.87% / 分支 68.15% / 函数 67.14%。
- E2E（`--workers=2`）：Chromium 33 passed、Firefox 11 passed、WebKit 11 passed。

## 4. 未验证项与残余风险

- 本机默认 npm registry 为只读镜像（`registry.npmmirror.com` 不支持 audit 端点），本地审计需显式 `--registry=https://registry.npmjs.org`；CI 默认 npmjs 不受影响。
- GitHub Actions 的 `dependency-audit` job 未在远端实跑；本地以同命令验证产物结构并归档到 `reports/audit/audit.json`（不入库，CI artifact `frontend-dependency-audit`）。
- `echarts` 5.6.0 moderate XSS 风险见风险登记册 R-17；当前图表配置均为静态可控选项，未直接渲染不可信 HTML。

## 5. 影响面

- 仅影响前端运行时依赖版本锁定；无 API、路由、组件 props 或后端契约变化。
- 依赖体积与构建产物无显著变化（构建通过，分块哈希变化属依赖版本更新）。

## 6. 回滚方式

- `git revert a0ef3d8` 后执行 `npm ci`，即可恢复原锁定版本；回滚后生产依赖将重新暴露上述 3 个 high 公告，需同步登记例外。
