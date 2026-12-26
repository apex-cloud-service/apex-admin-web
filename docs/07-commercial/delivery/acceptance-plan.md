# 验收方案

> **版本**：v1.0
> **核对日期**：2026-12-24
> **代码基线**：`dev` 分支 · 代码提交 `a0ef3d8` · 版本 `1.3.0`（2026-12-24 FE-042 依赖安全修复后回填）
> **维护者**：Apex Admin Web Team

本文档定义交付验收项、判定标准、证据要求与准出条件。部署操作细节见 [部署使用指南](../../01-guides/deployment.md)，自动化核验脚本为 `scripts/test/verify/post-deploy-check.sh`。

---

## 1. 验收项

| # | 验收项 | 判定标准 | 证据 | 必选 |
| --- | --- | --- | --- | --- |
| A1 | 依赖与构建 | `npm ci` 与 `npm run build` 均退出码 0，`dist/index.html` 存在 | 命令输出、`dist/` | 是 |
| A2 | 路由注册表 | `npm run check:registry` 通过 | 命令输出 | 是 |
| A3 | 单元/组件测试 | `npx vitest run` 全绿 | `reports/unit/test-results.xml` | 是 |
| A4 | 端到端测试 | `npm run test:e2e` 全绿 | `reports/e2e/e2e-results.xml` | 是 |
| A5 | 文档治理 | 7 个治理脚本 `--strict` 均 0 项（含 `check-memory-sync.sh`、`check-arch-baseline.sh`）；`governance-selftest.sh` 通过 | 命令输出 | 是 |
| A6 | 前端红线 | `audit-frontend-rules.sh --strict` 无阻断（无新增 `any`、无越权 Axios、无绕过 `auth.ts`） | 命令输出 | 是 |
| A7 | 静态站点可访问 | `GET /` 返回 `index.html`；带哈希资源 200 且 `Cache-Control: public, max-age=2592000, immutable` | `npm run verify:deploy` C1/C3 | 是 |
| A8 | 安全响应头 | 首页响应含 `X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN` | `npm run verify:deploy` C2 | 是 |
| A9 | SPA 路由回退 | 多级路径直接访问不 404（返回 `index.html`） | `npm run verify:deploy` C4；部署指南 §10 第 17 项 | 是 |
| A10 | 公开接口连通 | 验证码等公开接口经反代返回预期结构 | `npm run verify:deploy` C5 | 是 |
| A11 | 鉴权与令牌 | 非法令牌返回 401；令牌过期自动刷新并重放成功 | `npm run verify:deploy` C7/C10；部署指南 §10 第 4 项 | 是 |
| A12 | 请求体边界 | 超限上传返回 413（同域部署时校验），正常上传成功 | `npm run verify:deploy` C8 | 是 |
| A13 | 实时通道 | 通知 SSE `Content-Type: text/event-stream` 且能收到数据；站内信 WS 握手 `101` | `npm run verify:deploy` C9/C11（需 `TOKEN`） | 是 |
| A14 | 路由分流 | `/oauth2/consent` GET 回退 SPA、POST 反代后端；带版本前缀路由落网关 | `npm run verify:deploy` C12/C13 | 是 |
| A15 | 功能冒烟 | 登录、系统管理、租户、监控、工作流、办公（含 WS）、个人中心页面可达且列表有数据 | 部署指南 §10 第 3–18 项 | 是 |
| A16 | 性能基线 | Lighthouse 报告生成，分数不低于约定基线（同比对照） | `reports/lighthouse/report.report.json` | 否 |
| A17 | 压力基线 | autocannon 压测结果生成并留档 | `reports/stress/stress-results.json` | 否 |
| A18 | 依赖安全 | 无高危可利用漏洞；例外登记风险 | `npm run audit`、CI artifact `frontend-dependency-audit`（`reports/audit/audit.json`）、[风险登记册](./risk-register.md) | 是 |
| A19 | 低代码设计器与运行期数据源 | 表单/页面设计器可可视化增删改字段并保存（`schemaJson` 随版本提交）；已发布页面按白名单 `dataSource` 加载真实数据并完成新增/编辑/删除 | `e2e/lowcode.spec.ts`、`src/views/lowcode/__tests__/designers.spec.ts`、`src/components/pro/__tests__/*` | 是 |
| A20 | 低代码路由权限 | 动态菜单缺页面权限码时直达低代码路由跳转 403；无权限不渲染页面 | `e2e/lowcode.spec.ts`、`src/router/__tests__/permissionGuard.spec.ts` | 是 |

---

## 2. 自动化核验用法

```bash
BASE_URL=https://<站点地址> npm run verify:deploy
# 可选：API_BASE=<后端网关> TOKEN=<Bearer 令牌> TENANT_ID=<租户> INSECURE=1 SKIP_UPLOAD=1 SKIP_WS=1
```

退出码：`0` 全部通过或仅告警；`1` 存在失败项；`2` 缺少 `BASE_URL`。

```bash
# 本地门禁
npm run build
npm run check:registry
npx vitest run
npm run test:e2e
bash scripts/governance/verify-docs.sh --strict
bash scripts/governance/check-doc-refs.sh --strict
bash scripts/governance/check-doc-layout.sh --strict
bash scripts/governance/check-diagram-assets.sh --strict
bash scripts/governance/audit-frontend-rules.sh --strict
bash scripts/governance/check-memory-sync.sh --strict --worktree
bash scripts/governance/check-arch-baseline.sh --strict
bash scripts/governance/__tests__/governance-selftest.sh
```

---

## 3. 准出条件

全部满足方可判定交付合格：

1. A1–A15、A18–A20 全部通过。
2. 无未登记的失败项；失败项须写入 [风险登记册](./risk-register.md) 并在交付说明中显式披露，**不得表述为通过**。
3. 交付物完整性按 [交付物清单](./deliverables.md) §6 十项核对通过。
4. 可变项（性能/压测）若未达基线，须给出对比数据与处置建议。
5. `docs/records/` 存在本次交付的变更记录，`docs/07-commercial/delivery` 与 `docs/README.md` 索引一致。

---

## 4. 不可复跑项处理

真实网关、租户隔离、第三方平台（飞书/钉钉/企微）登录、生产 Nginx/网关配置属不可复跑项：

- 不接受口头结论，须同时引用：`docs/records/` 变更记录、`04-change-memory.md` 台账、`docs/reviews/` 评审结论。
- 未覆盖边界保留在 [交付交接清单](./handover-checklist.md) 的「未验证项」中。
- 不得以「历史环境已验证」代替当前交付结论。

---

## 5. 验收签署

| 角色 | 姓名 | 结论（通过 / 有条件通过 / 不通过） | 日期 |
| --- | --- | --- | --- |
| 产品/需求方 |  |  |  |
| 前端负责人 |  |  |  |
| 测试负责人 |  |  |  |
| 运维/部署负责人 |  |  |  |
| 质量负责人 |  |  |  |

> 签署人由业主在交付时填写；本表只提供格式，不预填任何姓名或结论。

---

**最后更新**：2026-12-19
