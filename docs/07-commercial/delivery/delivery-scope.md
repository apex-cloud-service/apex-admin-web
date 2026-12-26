# 交付范围与基线

> **版本**：v1.0
> **核对日期**：2026-12-24
> **代码基线**：`dev` 分支 · 代码提交 `a0ef3d8` · 版本 `1.3.0`（2026-12-24 FE-042 依赖安全修复后回填）
> **维护者**：Apex Admin Web Team

本文档界定一次前端交付的边界：交付主体、包含的目录与能力、技术基线、依赖的后端契约、以及明确不在范围内的部分。

---

## 1. 交付主体与版本

| 项 | 值 | 证据 |
| --- | --- | --- |
| 工程 | `apex-admin-web`（Vue 3 前端，前后端分离独立工程） | `package.json` `name` |
| 版本 | `1.3.0` | `package.json` `version`、`CHANGELOG.md` |
| 许可 | MIT | `LICENSE`、`package.json` `license` |
| 默认分支 | `dev`（长期分支 `master` / `dev` / `test`，`main` 已删除；远端默认分支 `master`） | 治理规范 §5.3 |
| 远端 | 仓库地址与访问方式由交付渠道提供 | 交付时由业主确认 |
| 运行形态 | 静态站点（Nginx 托管 `dist/`）或容器镜像 `apex-admin-web:<tag>` | `Containerfile`、`container/nginx.conf` |

---

## 2. 交付范围（目录级）

| 目录 / 文件 | 是否交付 | 说明 |
| --- | --- | --- |
| `src/` | 是 | 73 个 `.vue` 页面/组件、16 个业务目录、41 个 API 模块、4 个 store、7 个 composable、17 个工具模块；含低代码可视化设计器、运行期 dataSource 适配器与 403 权限页 |
| `e2e/` | 是 | Playwright 打桩集成测试，10 个 spec / 33 条用例（含低代码可视化设计、运行期真实 mock 数据加载与 CRUD、权限 403） |
| `container/` | 是 | `nginx.conf` 模板（`envsubst` 渲染 `API_PROXY_PASS`）与 `container-entrypoint.sh` |
| `Containerfile` / `.containerignore` | 是 | 多阶段构建：`node:22-alpine` 构建 + `nginx:1.27-alpine` 运行 |
| `scripts/` | 是 | 构建、治理、集成、性能、安全、上线验证脚本（总索引 `scripts/README.md`） |
| `docs/` | 是 | 全量文档（含本交付集），`docs/` 必须全量入库 |
| `index.html`、`components.d.ts` 与构建配置 | 是 | `vite.config.ts`、`tsconfig*.json`、`vitest.config.ts`、`playwright.config.ts`、`package.json`、`package-lock.json` |
| `reports/` | 部分 | 仅机器可读汇总件入库，见 [交付物清单](./deliverables.md) §4 |
| `node_modules/`、`dist/`、`logs/`、`test-results/`、`.env*`（除 `.env.example`） | 否 | 可重建或含环境信息，不入交付包 |

---

## 3. 技术基线

| 项 | 版本 / 约束 | 证据 |
| --- | --- | --- |
| 运行时 | Node `^22.12` / `^24` / `>=26`（Vitest 5 要求）；CI 使用 Node 24；镜像构建使用 Node 22 | `package.json` `engines`、`.github/workflows/ci.yml`、`Containerfile` |
| 框架 | Vue 3.5 + Vite 6 + TypeScript ~5.7 | `package.json` |
| 状态与路由 | Pinia 2 + Vue Router 4（菜单驱动动态路由 + `VIEW_REGISTRY`） | `src/router/`、`MEMORY-CARD.md` §2 |
| UI 与图表 | Element Plus 2（按需引入）+ ECharts 5（按需注册） | `vite.config.ts`、`src/utils/echarts.ts` |
| 请求层 | Axios 统一封装 `src/utils/request.ts`，401 单飞刷新 | `src/utils/request.ts`、`docs/02-architecture/auth-and-routing.md` |
| 构建产物 | `dist/`（含 `stats.html`） | `npm run build`、`npm run analyze` |
| 测试栈 | Vitest + happy-dom、Playwright、Lighthouse、autocannon | `package.json` scripts、`docs/reference/testing.md` |

---

## 4. 依赖的后端契约

前端不定义契约，只消费后端 `apex-scaffold` 的 HTTP 接口。交付范围**包含**对以下前缀的调用，**不包含**其服务端实现：

| 前缀 | 承载 |
| --- | --- |
| `/api/v1/**` | 认证、用户、文件、站内信、办公平台接入、开放应用、知识库用户侧 |
| `/api/v2/**` | 租户与套餐、能力目录与用量、工作流定义、运维健康、文件分享、会议室、统一通知、数据总览 |
| `/admin-api/v1/**` | 管理接口（角色/权限/菜单、消息模板、组织同步、知识库管理、代码生成器） |
| `/integration/v1/**` | 集成中心连接器/凭据与 IoT 设备/规则 |
| `/auth/v1/**`、`/auth/v2/**` | MFA 二步验证、在线会话、密码找回 |
| `/api/workflow/**` | 工作流高级操作 |
| `/api/office/**` | 办公业务接口 |
| `/api/mfa/**`、`/api/ip-access-control/**` | 认证中心安全能力 |
| `/oauth2/authorize`、`/oauth2/token`、`/oauth2/consent` | 标准 OAuth2 与授权同意 |

> `/internal/v1/**` 为内部端点，网关拒绝外部访问，前端**不得**调用。接口与页面映射见 [需求追踪矩阵](./requirements-traceability.md)，完整接口清单见 [API 接口目录](../../03-api/README.md)。

---

## 5. 不在交付范围

| 项 | 责任方 | 说明 |
| --- | --- | --- |
| 后端服务 `apex-scaffold`（Java/WebFlux） | 后端仓 | 含网关路由、权限/菜单种子、数据库迁移 |
| 数据库与迁移脚本 | 后端仓 | 前端无数据库依赖 |
| Nginx / 网关 / K8s 生产配置 | 运维 | 本仓只提供 `container/nginx.conf` 模板与最小配置示例 |
| 第三方平台（飞书/钉钉/企微）凭据与审批流程 | 业主 + 后端 | 前端只做 OAuth 回调与页面 |
| 浏览器端真实全链路联调 | 联调环境 | 本仓 E2E 为接口层打桩，见 [风险登记册](./risk-register.md) R-03 |

---

## 6. 范围变更流程

1. 新增/移除交付范围（目录、能力、报告类型）先修改本文档，并注明理由与影响。
2. 同批更新 [交付物清单](./deliverables.md)、[需求追踪矩阵](./requirements-traceability.md) 与 `docs/README.md` 索引。
3. 在 `docs/records/` 留一条变更记录；涉及契约或路由的改动先在 `docs/specs/` 出方案（治理规范 §7）。
4. 回滚以单次 `git revert` 为单位，禁止用「后续提交覆盖」替代回滚。

---

**最后更新**：2026-12-19
