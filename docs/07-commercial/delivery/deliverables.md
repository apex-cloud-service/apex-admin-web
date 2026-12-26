# 交付物清单

> **版本**：v1.0
> **核对日期**：2026-12-24
> **代码基线**：`dev` 分支 · 代码提交 `a0ef3d8` · 版本 `1.3.0`（2026-12-24 FE-042 依赖安全修复后回填）
> **维护者**：Apex Admin Web Team

本文档列出一次前端交付应包含的产物、生成方式与校验方法。**产物必须能从仓库基线重新生成**，只存在于本地的文件不计入交付物。

---

## 1. 源码交付物

| 产物 | 路径 | 说明 |
| --- | --- | --- |
| 页面与组件 | `src/views/`、`src/components/`、`src/layouts/` | 73 个 `.vue` 页面/组件（16 个业务目录）；含低代码设计器、SchemaPage 数据源适配器、403 页 |
| 接口封装 | `src/api/` | 41 个类型化 API 模块（另有 32 个契约测试） |
| 路由与权限 | `src/router/`、`src/directives/` | 静态路由 + `dynamic.ts` 菜单转路由 + `VIEW_REGISTRY` |
| 状态与组合式 | `src/stores/`、`src/composables/` | 4 个 store、7 个 composable |
| 工具层 | `src/utils/` | 17 个模块（`request.ts`、`auth.ts`、`api-base.ts`、`echarts.ts` 等） |
| 测试 | `e2e/`、`src/**/__tests__/`、`src/api/*.test.ts` | 单测 90 文件 / 798 用例；E2E 10 spec / 33 用例（2026-12-23 复跑） |
| 构建配置 | `vite.config.ts`、`tsconfig*.json`、`vitest.config.ts`、`playwright.config.ts` | 与 `package.json` 一致 |
| 文档 | `docs/` | 全量入库，含本交付文档集 |

---

## 2. 构建产物

### 2.1 静态站点

```bash
npm ci                      # 严格按 package-lock.json 安装
npm run build               # vue-tsc --noEmit + vite build → dist/
```

| 产物 | 路径 | 校验 |
| --- | --- | --- |
| 站点静态文件 | `dist/` | `dist/index.html` 存在；`dist/assets/*.js\|css` 带内容哈希 |
| 构建分析 | `dist/stats.html` | `npm run analyze` 生成（可选，不入交付包） |

### 2.2 容器镜像

```bash
./scripts/build/build-image.sh --tag v1.3.0
# 等价：podman build -f Containerfile --build-arg VITE_API_BASE_URL= -t apex-admin-web:v1.3.0 .
```

| 产物 | 说明 | 校验 |
| --- | --- | --- |
| 镜像 `apex-admin-web:<tag>` | 多阶段构建；运行阶段仅含 Nginx + `dist/` | `podman run -e API_PROXY_PASS=http://<网关>:8080 -p 8080:80 apex-admin-web:v1.3.0`，访问 `/` 返回 200 |
| 镜像标签 | 与 `package.json` `version` 一致（`v1.3.0`） | 交付时显式传 `--tag` |

> 构建期注入 `VITE_API_BASE_URL`（同域部署留空）；运行期 `API_PROXY_PASS` 默认 `http://apex-gateway:8080`，由 `container-entrypoint.sh` 用 `envsubst` 渲染模板。
> **独立运行注意**：Nginx 在启动时解析 upstream，若 `apex-gateway` 不可解析会直接 `[emerg] host not found` 退出（本批实测）。单容器验证或非 Compose 部署必须显式传 `-e API_PROXY_PASS=http://<可达网关>:8080`。

---

## 3. 部署与运维资产

| 资产 | 路径 | 用途 |
| --- | --- | --- |
| Nginx 配置模板 | `container/nginx.conf` | 静态站点 + 反向代理（安全头、20m 请求体、SSE/WS、consent 分流） |
| 容器入口 | `container/container-entrypoint.sh` | 渲染 `API_PROXY_PASS` 后启动 Nginx |
| 镜像定义 | `Containerfile`、`.containerignore` | 构建/排除规则 |
| 环境变量模板 | `.env.example` | 唯一入库模板；`.env.production`/`.env.development` 为本地生成文件，不入库、不随源码包 |
| 上线后自检 | `scripts/test/verify/post-deploy-check.sh` | C1–C13 自动化核验（`npm run verify:deploy`） |
| 镜像构建脚本 | `scripts/build/build-image.sh` | 参数化 `--tag` / `--api-base-url` / `--no-cache` |
| 镜像签名脚本 | `scripts/build/sign-image.sh` | 按 digest 签名/验签，默认 Rekor 透明日志，`--no-tlog` 显式降级（tag 后新增，随 HEAD/文档包交付） |
| 源码打包脚本 | `scripts/build/package-release.sh` | `git archive` 生成源码包 + SHA-256 校验 |
| 安全扫描 | `scripts/ci/security/security-scan.sh` | `npm audit` + 过期依赖 + 可选 Snyk |

---

## 4. 测试与报告产物

报告落点与入库边界以 [reports/README.md](../../../reports/README.md) 为唯一正文，这里只列交付时需要随附的汇总件：

| 子目录 | 文件 | 生成命令 | 是否随交付 |
| --- | --- | --- | --- |
| `reports/unit/` | `test-results.xml`、`test-results.json` | `npm run test:report` | 是 |
| `reports/coverage/` | `coverage-summary.json` | `npm run test:report` | 是（汇总件） |
| `reports/e2e/` | `e2e-results.xml` | `npm run test:e2e` | 是 |
| `reports/lighthouse/` | `report.report.json` / `.html` | `npm run test:perf` | 否（可重建，按需附） |
| `reports/stress/` | `stress-results.json` | `npm run test:stress` | 否（可重建，按需附） |
| `reports/audit/` | `audit.html` | `npm run audit` | 否（可重建，按需附） |

---

## 5. 文档包

| 类别 | 文档 | 交付必要性 |
| --- | --- | --- |
| 入口 | [README.md](../../../README.md)、[文档中心](../../README.md) | 必需 |
| 交付管理 | 本目录八件套 + [版本发布说明 1.3.0](./release-notes-1.3.0.md) | 必需（内部与客户交接共用） |
| 部署 | [部署使用指南](../../01-guides/deployment.md) | 必需 |
| 接口 | [API 接口目录](../../03-api/README.md) | 必需 |
| 架构 | [总体架构](../../02-architecture/overview.md)、[认证与路由](../../02-architecture/auth-and-routing.md) | 必需 |
| 规范 | [项目治理规范](../../specs/project-governance.md)、[AGENTS.md](../../../AGENTS.md) | 必需（内部） |
| 测试与参考 | [测试指南](../../reference/testing.md)、[工具库参考](../../reference/toolkit.md) | 必需 |
| 合规 | `CODE_OF_CONDUCT.md`、`SECURITY.md`、`CONTRIBUTING.md`、`LICENSE` | 必需（对外） |
| 变更日志 | [CHANGELOG.md](../../../CHANGELOG.md) | 必需 |

> **交付包边界（2026-12-05）**：
> - **内部交付包**：`docs/` 全量（含 tasks/records/reviews/archived 内部留痕）+ 根门面 + 源码/镜像。
> - **客户交付包**：上述「文档包」清单 + `docs/07-commercial/delivery` 全部；**不包含** `docs/tasks/`、`docs/records/`、`docs/reviews/`、`docs/archive/legacy-docs`（内部任务、执行留痕与历史评审，其中可能含本地测试口令等内部信息）。
> - 客户包内 `SECURITY.md` 已启用 GitHub 私有漏洞报告（`/security/advisories/new`），并保留「无法访问 GitHub 时走交付渠道」的备用说明，不再依赖未填写的邮箱占位。

---

## 6. 完整性与安全校验

交付前逐项核对，全部通过方可放行：

| # | 校验项 | 方法 | 判定 |
| --- | --- | --- | --- |
| 1 | 依赖可复现安装 | `npm ci` 退出码 0 | 通过 / 不通过 |
| 2 | 类型检查与构建 | `npm run build` 0 error | 通过 / 不通过 |
| 3 | 路由注册表一致 | `npm run check:registry` | 通过 / 不通过 |
| 4 | 单测 | `npx vitest run` 全绿 | 通过 / 不通过 |
| 5 | E2E | `npm run test:e2e` 全绿 | 通过 / 不通过 |
| 6 | 治理自检 | 六个治理脚本 `--strict` 均 0 项 + `governance-selftest.sh` 通过 | 通过 / 不通过 |
| 7 | 静态产物完整 | `dist/index.html` + 带哈希资源存在 | 通过 / 不通过 |
| 8 | 镜像可运行 | 启动后 `GET /` 200、安全头存在 | 通过 / 不通过 |
| 9 | 无环境凭据 | 交付包内无 `.env`（仅 `.env.example`）、无 `node_modules/`、无 `dist/` 之外的构建残渣 | 通过 / 不通过 |
| 10 | 校验和 | 源码包/镜像摘要（SHA-256）随交付渠道提供 | 已提供 / 未提供 |

---

## 7. 命名与版本约定

| 项 | 约定 |
| --- | --- |
| 源码包 | `apex-admin-web-<版本>.tar.gz`（`scripts/build/package-release.sh` 用 `git archive` 生成，只含受控文件） |
| 镜像 | `apex-admin-web:<tag>`，`tag` 与 `package.json` `version` 一致（`v1.3.0`） |
| 版本标签 | Git annotated tag `v<版本>`（与 `package.json` 版本一致） |
| 校验文件 | `<产物名>.sha256`，与产物同渠道分发 |
| 版本日志 | `CHANGELOG.md` 按 Keep a Changelog；发版时把 `Unreleased` 归入版本段 |
| 版本说明 | `docs/07-commercial/delivery/release-notes-<版本>.md`（范围、验证、已知限制、升级说明） |

---

**最后更新**：2026-12-05
