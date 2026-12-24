# 交付交接清单

> **版本**：v1.0
> **核对日期**：2026-12-24
> **代码基线**：`dev` 分支 · 代码提交 `a0ef3d8` · 版本 `1.3.0`（2026-12-24 FE-042 依赖安全修复后回填）
> **维护者**：Apex Admin Web Team

用于交付前、交付中、交付后的逐项核对。**任一项未勾选须写明原因并进入 [风险登记册](./risk-register.md)。**

---

## 1. 交付前（仓库侧）

- [ ] 代码已冻结在约定基线（分支 + 提交哈希），工作区无未登记改动
- [ ] `package.json` 版本与 `CHANGELOG.md` 一致（当前 `1.3.0`）
- [ ] `npm ci` 通过，`package-lock.json` 与 `package.json` 同步
- [ ] `npm run build` 0 error，`dist/` 产物完整
- [ ] `npm run check:registry` 通过
- [ ] `npx vitest run` 全绿（基线 90 文件 / 798 用例）
- [ ] 浏览器矩阵全绿：Chromium 全量 10 spec / 33 用例 + Firefox 冒烟 11 用例 + WebKit 冒烟 11 用例（`npm run test:e2e` / `test:e2e:firefox` / `test:e2e:webkit`）
- [ ] `reports/unit`、`reports/coverage`、`reports/e2e` 汇总件已重新生成
- [ ] 7 个治理脚本 `--strict` 均 0 项 + `governance-selftest.sh` 通过
- [ ] `bash scripts/governance/audit-frontend-rules.sh --strict` 无阻断
- [ ] 依赖安全扫描完成（`npm audit --omit=dev --audit-level=high` 或 CI artifact `frontend-dependency-audit`），high/critical 为 0，残余项已登记
- [ ] [交付物清单](./deliverables.md) §6 十项完整性校验全部通过
- [ ] 交付文档集（本目录八件套）内容与本基线一致
- [ ] `docs/README.md` 索引与目录实际内容一致
- [ ] `docs/records/` 已有本次交付变更记录
- [ ] `04-change-memory.md` 台账已追加条目

---

## 2. 交付中（交付包侧）

- [ ] 源码包：`apex-admin-web-<版本>.tar.gz`（`scripts/build/package-release.sh` 生成，不含 `node_modules/`、`dist/`）
- [ ] 镜像：`apex-admin-web:<版本>` 已推送或提供离线包
- [ ] 校验和：源码包与镜像的 SHA-256 随渠道提供
- [ ] 文档包：内部包 `docs/` 全量；客户包按 [交付物清单](./deliverables.md) §5 清单（**不含** tasks/records/reviews/archived）
- [ ] 文档包：根门面文件（`README.md`、`CHANGELOG.md`、`CONTRIBUTING.md`、`CODE_OF_CONDUCT.md`、`SECURITY.md`、`LICENSE`）
- [ ] 部署资产：`Containerfile`、`container/nginx.conf`、`container/container-entrypoint.sh`、`.env.example`（`.env.production` 本地生成，不随包）
- [ ] 环境变量清单：`VITE_API_BASE_URL`、`VITE_OAUTH2_CLIENT_ID`、`VITE_AUTH_TENANT_ENABLED`、`API_PROXY_PASS` 取值说明
- [ ] 版本说明：[release-notes-1.3.0.md](./release-notes-1.3.0.md) 已核对
- [ ] 后端契约版本与网关前缀清单已随交付说明给出
- [ ] 验收证据：门禁输出、测试报告、部署后自检结果
- [ ] 未验证项清单已随交付说明给出

---

## 3. 交付后（环境侧）

- [ ] 部署完成，`GET /` 200，安全头存在
- [ ] `BASE_URL=<站点> npm run verify:deploy` 退出码 0（或仅告警，告警已登记）
- [ ] 冒烟：登录 → 工作台 → 系统管理 → 租户 → 监控 → 工作流 → 办公（含 WS）→ 个人中心
- [ ] 动态路由与按钮权限与后端菜单/权限码一致
- [ ] 站内信 WS `101` 且角标实时更新（不等 60s 轮询）
- [ ] 通知 SSE 正常接收（`text/event-stream`）
- [ ] 上传正常且超限返回 413
- [ ] 令牌过期自动刷新，刷新失败才回登录页
- [ ] 观察期内无新增 P0/P1 问题；如有，已登记并给出处置
- [ ] 回滚演练：确认上一版静态产物/镜像可回退
- [ ] 交付确认与验收结论已留档（签署表见 [验收方案](./acceptance-plan.md) §5）

---

## 4. 未验证项（交付时填写）

| 项 | 原因 | 后续验证方式 | 责任人 |
| --- | --- | --- | --- |
| 真实后端全链路联调 | E2E 为接口层打桩 | 联调环境按部署指南 §10 冒烟 |  |
| 第三方平台 OAuth 登录 | 需真实平台凭据 | 业主提供凭据后回归 |  |
| 生产 Nginx/网关配置 | 由运维掌握 | 运维侧配置评审 + 部署后自检 |  |
| 镜像推送与签名 | 本地 registry 已完成「推送 → 按 digest 签名 → Rekor 透明日志 → 严格验签 → 离线 OCI 归档 + SHA-256」闭环（ID `883dac6f…`，manifest digest `sha256:df6844e8…`）；**GHCR 正式推送已完成**（2026-12-06，Actions 内置 `GITHUB_TOKEN`，`ghcr.io/apex-cloud-service/apex-admin-web:v1.3.0`，manifest list `sha256:19155eb9…`） | 正式仓库镜像按 GHCR digest 签名验签；已推送版本可复用 Actions 工作流 |  |

---

## 5. 签署

| 角色 | 姓名 | 日期 | 备注 |
| --- | --- | --- | --- |
| 交付方（前端） |  |  |  |
| 接收方（业主/运维） |  |  |  |
| 测试 |  |  |  |

> 签署人由业主在交付时填写，本表不预填姓名。

---

**最后更新**：2026-12-24
