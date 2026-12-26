# 质量与验证计划

> **版本**：v1.0
> **核对日期**：2026-12-24
> **代码基线**：`dev` 分支 · 代码提交 `a0ef3d8` · 版本 `1.3.0`（2026-12-24 FE-042 依赖安全修复后回填）
> **维护者**：Apex Admin Web Team

本文档定义判定「前端交付是否合格」的门禁、范围与证据要求。命令与覆盖率口径的完整说明见 [测试指南](../../reference/testing.md)，报告落点见 [reports/README.md](../../../reports/README.md)。

---

## 1. 质量门禁

| # | 门禁 | 命令 | 判据 | 证据 |
| --- | --- | --- | --- | --- |
| 1 | 类型检查 + 生产构建 | `npm run build` | `vue-tsc --noEmit` 0 error，`vite build` 成功 | 命令输出、`dist/` |
| 2 | 路由注册表一致性 | `npm run check:registry` | `VIEW_REGISTRY` 与 `src/views` 一致 | 命令输出 |
| 3 | 单元/组件测试 | `npx vitest run` | 全部通过 | `reports/unit/test-results.xml`、`.json` |
| 4 | 覆盖率 | `npm run test:report` | 无强制阈值；以双口径实测登记 | `reports/coverage/coverage-summary.json` |
| 5 | 端到端测试 | `npm run test:e2e` | 全部通过（接口层打桩） | `reports/e2e/e2e-results.xml` |
| 6 | 性能基线 | `npm run test:perf` | 产出 Lighthouse 报告，分数不劣化到需登记的阈值以下 | `reports/lighthouse/report.report.json` |
| 7 | 压力基线 | `npm run test:stress` | 产出 autocannon 结果供对照 | `reports/stress/stress-results.json` |
| 8 | 依赖安全 | `bash scripts/ci/security/security-scan.sh`；`npm run audit` | 无高危可利用漏洞；有例外须登记风险 | `reports/audit/audit.html` |
| 9 | 文档治理 | `verify-docs.sh --strict`、`check-doc-refs.sh --strict`、`check-doc-layout.sh --strict`、`check-diagram-assets.sh --strict`；`check-memory-sync.sh --strict --worktree`；`governance-selftest.sh` | 均为 0 项 / 自测通过 | 命令输出 |
| 10 | 前端红线 | `bash scripts/governance/audit-frontend-rules.sh --strict` | 无越权 Axios、无绕过 `auth.ts`、无新增 `any` | 命令输出 |
| 11 | 注释规范 | `npm run check:comments` | 全绿 | 命令输出 |

---

## 2. CI 结构与触发

`.github/workflows/ci.yml` 四个门禁 job（另含信息性 `dependency-audit`）：

| Job | 内容 | 说明 |
| --- | --- | --- |
| `docs-and-rules` | 文档治理自检、断链检查、红线扫描、治理脚本自测、记忆台账校验（按提交范围） | 全部以 `--strict` 运行，命中即失败；CI 覆盖 `verify-docs` / `check-doc-refs` / `audit-frontend-rules` / `selftest` / `check-memory-sync`，`check-doc-layout` 与 `check-diagram-assets` 由本地/交付前门禁（`apex-preflight.sh` 与验收 A5）承担 |
| `build` | `npm ci` → `npm run check:registry` → `npm run build` | Node 24（Vitest 5 要求） |
| `test` | `npm ci` → `npm run test:report` → 上传 artifact `frontend-test-reports` | 单测门禁并归档机器可读报告（`reports/unit`、`reports/coverage`，不入库） |
| `e2e` | `npx playwright install --with-deps chromium firefox webkit` → Chromium 全量 + Firefox/WebKit 冒烟 → 上传 artifact `frontend-e2e-report` | 浏览器矩阵已纳入 CI；Firefox/WebKit 冒烟 `--workers=2` |
| `dependency-audit`（信息性） | `npm audit --omit=dev --audit-level=high` → 生成 `reports/audit/audit.json` → 上传 artifact `frontend-dependency-audit` | 漏洞报告归档供人工评估，不阻断合并（`continue-on-error: true`） |

触发：`push` 到 `master` / `test` / `dev`；`pull_request` 到 `master` / `test`；支持手动 `workflow_dispatch`。

---

## 3. 当前基线（2026-12-24 复核）

| 项 | 值 | 证据 |
| --- | --- | --- |
| 单元/组件测试 | 90 文件 / 798 用例全绿（2026-12-24 复跑） | `npm run test:report` 本地生成 `reports/unit/test-results.json`（不入库，CI artifact 归档） |
| E2E | Chromium 全量 10 spec / 33 用例 + Firefox/WebKit 冒烟各 11 用例（接口层打桩；2026-12-24 复跑） | `e2e/`（CI artifact `frontend-e2e-report`） |
| 覆盖率（默认 `src` 口径） | 行 77.62% / 语句 75.87% / 分支 68.15% / 函数 67.14%（2026-12-24 复跑） | `reports/coverage/coverage-summary.json` |
| 覆盖率（全量口径） | 行 20.83% | [测试指南](../../reference/testing.md) §覆盖率；[测试报告（2026-12-03）](../../archive/project-reports/test-report-2026-12-03.md)（`coverage-summary.json` 为默认口径，不含全量统计） |
| 构建 | `npm run build` 成功（约 35.92s，2026-12-24 实测） | 本批执行记录 |
| 依赖审计 | 生产依赖 0 high / 0 critical；1 moderate（`echarts` 5.6.0，登记 R-17） | `npm audit --omit=dev --audit-level=high --registry=https://registry.npmjs.org`；CI artifact `frontend-dependency-audit`（`reports/audit/audit.json`） |
| 治理自检 | 7 个治理脚本 0 项 + `governance-selftest.sh` 33/0 | `docs/specs/project-governance.md` §9.4；`docs/records/2026-12-05-delivery-readiness-remediation.md` §7 |

> 数值随基线变化；复核时以当次命令输出与 `reports/` 汇总件为准，不在本文档长期冻结。

---

## 4. 环境矩阵

| 环境 | 节点版本 | 用途 | 说明 |
| --- | --- | --- | --- |
| 本地开发 | Node `^22.12` / `^24` / `>=26` | `npm run dev`、单测 | 代理目标 `VITE_API_PROXY_TARGET`；Vitest 5 要求 |
| CI | Node 24 | 门禁全量 | 与本地 Node 版本差异须以 CI 结果为准 |
| 镜像构建 | Node 22（`Containerfile`） | 生产构建 | 只跑 `npm ci` + `npm run build` |
| 运行 | Nginx 1.27-alpine | 静态站点 + 反代 | 安全头、20m 请求体、SSE/WS |

---

## 5. 例外与不可复跑口径

1. **E2E 不覆盖真实后端**：全部用例在接口层打桩；真实网关、租户隔离、第三方平台（飞书/钉钉/企微）登录属不可复跑项，须同时引用变更记录、记忆台账与评审结论，不得表述为已验证。
2. **覆盖率无强制阈值**：全量口径低（20.83%）是已知事实，登记为 [风险登记册](./risk-register.md) R-02，不用阈值掩盖。
3. **性能与压测为基线参照**：Lighthouse 分数受机器与环境影响，只做同比对照，不作为绝对值准出条件。
4. **ESLint/Prettier 已接入**：`npm run lint`、`npm run format:check`、`npm run check:comments` 在本地与 CI build job 均执行，不再依赖人工目检。

---

**最后更新**：2026-12-24（FE-041：E2E 三浏览器矩阵入 CI、巨型 SFC 拆分）
