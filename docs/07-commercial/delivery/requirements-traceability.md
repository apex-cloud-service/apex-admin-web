# 需求追踪矩阵

> **版本**：v1.0
> **核对日期**：2026-12-24
> **代码基线**：`dev` 分支 · 代码提交 `a0ef3d8` · 版本 `1.3.0`（2026-12-24 FE-042 依赖安全修复后回填）
> **维护者**：Apex Admin Web Team

本文档建立「功能条目 → 页面 → 接口封装 → 验证证据」的对应关系。需求来源为 [README.md](../../../README.md) 功能清单、[CHANGELOG.md](../../../CHANGELOG.md) 与 `docs/specs/` 下的方案正文；本仓无独立需求管理系统，追踪矩阵以代码与测试为事实源。

---

## 1. 追踪矩阵

| # | 功能条目 | 页面（`src/views/`） | 接口封装（`src/api/`） | 验证证据 |
| --- | --- | --- | --- | --- |
| 1 | 登录、登出、MFA 二步、密码找回、OAuth2 授权码与同意页 | `login/`、`public/password-recovery.vue`、`oauth2/{callback,consent}.vue` | `auth.ts`、`mfa.ts`、`password-recovery.ts`、`oauth2.ts`、`session.ts` | `auth.test.ts`、`mfa.test.ts`、`password-recovery.test.ts`；E2E `auth.spec.ts`、`token-refresh.spec.ts`、`auth-oauth2-retired.spec.ts` |
| 2 | 工作台数据总览与顶栏通知中心（SSE） | `dashboard/` | `overview.ts`、`notification.ts` | E2E `auth.spec.ts`（登录后进入工作台）；聚合口径见 `docs/specs/` 与 `MEMORY-CARD.md` §7 |
| 3 | 系统管理基座：用户 / 角色 / 菜单 / 部门 / 字典 / 参数 / 定时任务 | `system/{user,role,menu,dept,dict,job}` | `system.ts`、`user.ts` | `system.test.ts`、`user.test.ts` |
| 4 | 租户台账、租户套餐、能力目录与用量 | `system/{tenant,tenant-package,capability}` | `tenant.ts`、`tenant-package.ts`、`capability.ts` | `tenant.test.ts`、`platform.test.ts`；E2E `tenant.spec.ts` |
| 5 | 认证配置、SSO、会话、登录尝试、数据脱敏、IP 访问控制、认证审计 | `system/{auth,sso,security,masking}` | `auth-config.ts`、`sso.ts`、`masking.ts`、`ip-access-control.ts`、`auth-audit.ts` | `sso.test.ts`、`masking.test.ts`、`ip-access-control.test.ts`、`auth-audit.test.ts`；E2E `auth-oauth2-retired.spec.ts`（OAuth2 页签迁移口径） |
| 6 | 监控中心：登录日志 / 操作审计 / API 调用日志 / 在线用户 / 运维健康 / 在线会话 | `monitor/` | `log.ts`、`monitor.ts`、`operations.ts`、`session.ts` | `log.test.ts`、`monitor.test.ts`、`operations.test.ts`；E2E `log-datetime.spec.ts` |
| 7 | 数据管理：文档 / 图表 CRUD 与文件分享 | `data/{document,chart,file-share}` | `document.ts`、`chart.ts`、`file-share.ts` | `document.test.ts`、`chart.test.ts`、`file-share.test.ts` |
| 8 | 办公平台：站内信（WS）、消息模板、统一通知、绑定审批、组织同步、会议室、审批、日历、文档 | `office/` | `message.ts`、`notify.ts`、`office-platform.ts`、`office-approval.ts`、`office-calendar.ts`、`office-document.ts`、`office-sync-wizard.ts`、`meeting-room.ts` | `message.test.ts`、`platform.test.ts`（统一通知分组）、`office-*.test.ts`、`meeting-room.test.ts`；E2E `office-approval.spec.ts` |
| 9 | 工作流：实例监控、待办办理、流程定义、发起流程 | `workflow/{monitor,definition}` | `workflow.ts` | `workflow.test.ts`；E2E `workflow.spec.ts` |
| 10 | 集成中心与物联网：连接器/凭据、设备、设备规则 | `integration/connector.vue`、`iot/` | `integration.ts`、`iot.ts` | `platform.test.ts`（集成中心/物联网分组）；无同名 `integration.test.ts`/`iot.test.ts` |
| 11 | 代码生成器：数据源、表扫描、配置、异步生成任务 | `system/generator/` | `generator.ts` | `generator.test.ts` |
| 12 | 个人中心：当前用户信息与权限明细 | `profile/` | `user.ts`、`auth.ts` | `user.test.ts` |
| 13 | 知识库：空间、文档、检索、问答（SSE） | `knowledge/{space,document,search,chat}` | `knowledge.ts` | `knowledge.test.ts`；E2E `pro-page.spec.ts`（知识空间分页与搜索） |
| 14 | 模板化页面渲染器（FE-034）：标准 CRUD 页 schema 化 | 由渲染器承接的列表页 | 复用各业务 API 模块 | E2E `pro-page.spec.ts`；方案见 [前端模板化架构规格](../../specs/2026-11-29-frontend-template-driven-architecture.md) |

---

## 2. 证据口径与缺口

1. **契约测试覆盖**：`src/api/` 共 41 个模块，`src/api/*.test.ts` 共 32 个文件。其中 `platform.test.ts` 为跨模块契约用例（覆盖租户套餐、能力、开放应用、集成中心、IoT、统一通知、在线会话、跨域概览 8 个模块），因此**同名契约测试覆盖 31 个模块**，`src/api/*.test.ts` **直接触达 39 个模块**；剩余 `auth-config`、`oauth2` 由 `src/utils/__tests__/auth-config.spec.ts`、`oauth2.spec.ts` 覆盖。无任何直接用例的模块为 0。
2. **页面级测试**：`src/**/__tests__/` 覆盖 utils、components、composables、stores、router、directives、constants 与知识库页面；页面级断言以 E2E 为主。
3. **E2E 边界**：10 个 spec / 33 条用例（含低代码可视化设计、运行期真实 mock 数据加载与 CRUD、403 权限）均为**接口层打桩**，不等于真实后端全链路；真实网关与第三方平台属不可复跑项，见 [风险登记册](./risk-register.md) R-03、R-04。
4. **不得据表推断未验证项**：矩阵只表示「代码路径存在 + 有对应测试文件」，不代表对应功能已在目标环境验收；验收口径见 [验收方案](./acceptance-plan.md)。

---

## 3. 未追踪项登记

| 项 | 说明 | 处理 |
| --- | --- | --- |
| `demo/`、`error/` 页面 | 演示与错误页，非业务需求 | 不纳入追踪 |
| 业务侧租户切换器 | 后端无对应能力，前端未实现 | [风险登记册](./risk-register.md) R-05 |
| `office` store | 已建但无调用点 | R-05 |
| 代码生成器历史回滚 | 后端无端点，前端入口已移除 | `CHANGELOG.md` Unreleased `Fixed` 已登记 |
| IoT 设备影子 `desired` 写入 | 后端未实现 | R-05 |

---

**最后更新**：2026-12-19
