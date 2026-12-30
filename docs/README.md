# Apex Admin Web 文档中心

欢迎来到 Apex Scaffold 管理后台前端项目的文档中心。本文档提供完整的开发指南、功能说明和参考资料。

## 📚 文档导航

### 快速开始

- [项目主文档](../README.md) - 项目介绍、安装和快速开始
- [开发规范](../AGENTS.md) - AI Agent 开发规范与工程约束
- [贡献指南](../CONTRIBUTING.md) - 分支/提交/质量门/文档同步义务
- [更新日志](../CHANGELOG.md) - 版本变更记录

### 交付管理（2026-12-04 建立，2026-12-06 补登版本说明）

- [交付文档集](07-commercial/delivery/README.md) — 八件套索引：交付范围、交付物、需求追踪、质量计划、风险、变更控制、验收、交接
- [交付范围与基线](07-commercial/delivery/delivery-scope.md) — 交付主体、目录边界、技术基线、后端契约前缀
- [交付物清单](07-commercial/delivery/deliverables.md) — 源码/构建产物/镜像/部署资产/报告与完整性校验
- [需求追踪矩阵](07-commercial/delivery/requirements-traceability.md) — 功能条目 → 页面 → API 模块 → 验证证据
- [质量与验证计划](07-commercial/delivery/quality-plan.md) — 门禁命令、CI 结构、当前基线、环境矩阵
- [风险登记册](07-commercial/delivery/risk-register.md) — 已知风险、影响、应对与状态
- [变更与配置控制](07-commercial/delivery/change-control.md) — 分支、提交、契约、环境变量、发布与回滚
- [验收方案](07-commercial/delivery/acceptance-plan.md) — 验收项、准出条件、不可复跑项处理
- [交付交接清单](07-commercial/delivery/handover-checklist.md) — 交付前/中/后逐项核对与签署
- [版本发布说明 1.3.0](07-commercial/delivery/release-notes-1.3.0.md) — 范围、变更、验证证据、已知限制、升级与产物校验
- [2026-12-30 双仓中台化零风险重构前端执行记录（FE-045）](records/2026-12-30-two-repo-middle-platform-refactor.md) — W0–W4/W6 改动清单、110 文件/996 用例与门禁证据、R5 复验与 R0 集成（分 5 批提交到 `dev`，未推送）。
- [2026-12-30 双仓中台化零风险重构前端执行清单（FE-045）](plans/2026-12-30-two-repo-middle-platform-refactor-frontend-execution-plan.md) — 平台内核/契约/业务域路由清单与边界门禁；规范正文唯一归属后端仓 `apex-scaffold/docs/specs/2026-12-30-two-repo-middle-platform-refactor.md`。
- [2026-12-26 双仓「AI 项目目录规范 v2」统一重构（FE-043 / BE-122）](records/2026-12-26-ai-project-layout-reorg.md) — docs 一级目录收敛为 13 个、图表按类型分子目录并重命名（70/70 计数不变）、scripts 归并为 6 组、全仓与跨仓链接改写、门禁与附录 A 重钉同步
- [FE-039 低代码可视化设计器与路由权限交付记录](records/2026-12-19-lowcode-visual-designer-delivery.md) — 可视化设计器、运行期 dataSource 适配器、403 权限与验证证据
- [2026-12-19 低代码与交付规范评审](reviews/2026-12-19-delivery-and-lowcode-review.md) — 低代码能力与交付物现状评估及整改结论
- [FE-041 巨型 SFC 拆分与浏览器矩阵记录](records/2026-12-24-fe041-split-large-components-and-browser-matrix.md) — 6 文件拆分、WebKit/Firefox 冒烟与 CI e2e job
- [FE-042 生产依赖安全修复记录](records/2026-12-24-fe042-dependency-security-remediation.md) — 修复 3 个 high 生产依赖漏洞，echarts moderate 登记 R-17

### 本次联调

- [FE-035 日期时间响应兼容迁移](specs/2026-12-01-fe035-datetime-contract.md) — 新增 `datetime`，兼容旧消费者。

- [2026-11-17 联调契约修复方案](specs/2026-11-17-integration-contract-repair.md) — FE-026，日期/数组分页/状态契约及验证边界。
- [2026-11-18 前后端全量联调方案](specs/2026-11-18-fullstack-integration.md) — FE-029 / BE-043，Podman Compose 联调环境、全量 API 对照和缺陷闭环。
- [2026-11-19 API 路由静态对照报告](records/2026-11-19-api-route-matrix.md) — API 导出函数与后端源码路由的静态映射；不代表真实 HTTP 联调通过。
- [2026-11-23 API 契约追踪矩阵](records/2026-11-23-api-contract-matrix.md) — 347 个导出的前端 API 函数及 TS 签名、请求调用参数、返回类型、直接页面引用和后端路由证据；权限/租户、线级 DTO 与运行时状态仍需逐项复核。
- [2026-11-19 前后端联调执行记录](records/2026-11-19-fullstack-integration.md) — FE-029 / BE-043 的 Podman Compose 验证证据、未完成项与部署方授权前置条件。
- [2026-11-23 前端任务责任接管记录](records/2026-11-23-task-ownership-handoff.md) — FE-029 责任与租约接管；旧任务保持开放，FE-030 独立登记。
- [2026-11-23 前端韧性、DDD 与发布能力优化规格](specs/2026-11-23-frontend-resilience-ddd-release.md) — FE-030 分波次目标与兼容性边界。
- [2026-11-23 前端韧性优化计划](plans/2026-11-23-frontend-resilience-ddd-release.md) — FE-030 Wave A 完成隔离复验与 R5，后续业务页基线与优化单独推进。
- [2026-11-23 FE-030 Wave A 静态基线](reviews/2026-11-23-fe030-wave-a-baseline.md) — 模块、请求韧性与发布链路抽查。
- [统一权限认证与多租户适配评审](reviews/auth-tenant-adaptation.md) — 后端统一权限认证/多租户评审结论与前端适配说明（2026-12-03 自 guides 归位）。
- [2026-11-23 FE-030 Wave A 回归证据审计](records/2026-11-23-fe030-wave-a-test-report.md) — 区分历史产物与 2026-11-24 带日志复验及独立复核结论。

### 架构扩展方案（部分实施）

- [2026-11-29 前端模板化与可扩展架构规格](specs/2026-11-29-frontend-template-driven-architecture.md) — FE-034，**部分实施**：W1/W2/W5 已合入 `dev`/`test`/`master`，W3/W4/W6 未执行；20 个标准 CRUD 页 schema 化、`types/index.ts`（1770 行/124 接口）分域、94 个内联权限码集中、`VIEW_REGISTRY`（51 条）生成化；与 FE-030 包体/图标/发布范围不重叠。
- [2026-11-29 前端模板化分波次计划](plans/2026-11-29-frontend-template-driven-architecture.md) — W1 只加不改 → W2 渲染器+3 页试点 → W3 批量迁移 → W4 类型 → W5 权限/路由 → W6 测试；每波独立回滚。

### 注释评审与交接

- [FE-032 评审遗留逻辑修复](records/2026-11-25-logic-remediation.md) — 下载、上传、脱敏、持久化、治理脚本和测试补强；执行中，最终验证与独立复核待收口。
- [2026-11-25 全仓代码注释评审与交接](records/2026-11-25-comment-review-handover.md) — 逐文件事实核对、JSDoc 契约补全、源码等价验证及范围外逻辑问题；只改不提交，待主控补登。

### 架构文档

- [总体架构](02-architecture/overview.md) - 技术栈、分层架构、请求时序、部署架构、质量保障
- [认证与路由架构](02-architecture/auth-and-routing.md) - 登录、令牌无感刷新、OAuth2/PKCE、动态路由全流程图
- [领域模型与状态机图](02-architecture/domain-and-state-diagrams.md) - 核心领域模型类图、工作流实例/租户生命周期/办公绑定状态机、我的事项与数据总览聚合时序图
- [图表资产（Mermaid 源 + SVG）](diagrams/README.md) - 48 对图的 `.mmd` 源与同名 `.svg`（43 现行 + 5 历史证据）、`_legacy/` 22 对旧版、重导出命令与语法注意点

### API 文档

- [API 接口目录](03-api/README.md) - 按业务域整理的前端 API 封装、已确认页面接入、分页口径和错误处理约定

### 开发指南

- [部署指南](01-guides/deployment.md) - 生产环境部署配置与上线验证
- [数据库配置接口联调](01-guides/database-config-integration.md) - 数据库配置采集与数据源管理的前后端接口对接（历史文件名，内容为数据库专用联调指南）
- [数据库配置验证](01-guides/database-config-verification.md) - 数据库配置功能说明
- [Mock 数据服务](01-guides/mock-data-service.md) - 前端开发 Mock 数据使用指南

### 功能文档

- [数据库配置](01-guides/features/database-config.md) - 数据库配置管理功能
- [文档图表管理](01-guides/features/document-chart-management.md) - 文档和图表管理功能
- [基础文件上传](01-guides/features/file-upload-basic.md) - 基础文件上传组件
- [增强文件上传](01-guides/features/file-upload-enhanced.md) - 增强版文件上传组件

### 参考文档

- [测试指南](reference/testing.md) - Vitest 配置、现有用例、编写规范与覆盖率
- [工具库与组合式函数参考](reference/toolkit.md) - utils/composables/stores 全量导出与选型建议
- [注释规范](reference/comment-style.md) - 注释语言、文件头模板与禁止的坏注释
- [功能配置与数据维护覆盖](reference/config-maintenance-coverage.md) - 配置/维护能力清单、前端接入状态与外部核验项（2026-12-03 自 guides 归位）

### 归档文档

- [项目报告](archive/project-reports/) - 历史项目报告和更新记录
  - [AGENTS 更新总结](archive/project-reports/agents-update-summary-2026-09-13.md)
  - [AGENTS 更新清单](archive/project-reports/agents-updates-2026-09-13.md)
  - [AGENTS 检查报告](archive/project-reports/agents-check-report-2026-09-13.md)
  - [AGENTS 补充建议](archive/project-reports/agents-supplements-2026-09-13.md)
  - [办公平台前端交付](archive/project-reports/office-frontend-delivery-2026-09-14.md)
  - [前端测试报告（2026-11-05）](archive/project-reports/test-report-2026-11-05.md)
  - [前后端对照评审（2026-11-06）](archive/project-reports/frontend-backend-review-2026-11-06.md)
  - [前后端对照评审（2026-11-08）](archive/project-reports/frontend-backend-review-2026-11-08.md)
  - [前端中台评审（2026-11-10）](archive/project-reports/frontend-middle-platform-review-2026-11-10.md)
  - [中台整改方案（2026-11-10）](archive/project-reports/frontend-middle-platform-adjustment-plan-2026-11-10.md)
  - [上线检查清单（2026-11-10）](archive/project-reports/frontend-middle-platform-go-live-checklist-2026-11-10.md)
  - [聚合评审与事项发现方案（2026-11-11）](archive/project-reports/frontend-aggregation-review-2026-11-11.md) - 聚合能力分层评审结论与「我的事项」工作台区块实施方案（已实施）
  - [聚合能力优化调整方案（2026-11-11）](archive/project-reports/frontend-aggregation-optimization-plan-2026-11-11.md) - P0/P1/P2 各项的详细执行步骤、代码设计、测试与验收标准（P0/P1 已实施，P2-1 另立项）
  - [前端测试报告（2026-11-13）](archive/project-reports/test-report-2026-11-13.md) - 单元/组件 65 文件 475 用例全绿 + E2E/Lighthouse/压测首建基线
  - [前端测试报告（2026-12-03）](archive/project-reports/test-report-2026-12-03.md) - 单元/组件 71 文件 610 用例全绿 + E2E 9 spec 21 用例全绿 + 文档对齐修复清单
- [前后端优化实施方案](archive/legacy-docs/frontend-backend-optimization-plan-2026-10-01.md) - 前后端功能匹配评审与分级优化方案
- [后端待实现功能清单](archive/legacy-docs/backend-pending-features-2026-10-01.md) - 后端待实现功能清单与接口契约
- [后端代码生成器实现](archive/legacy-docs/backend-code-generator-implementation-2026-10-01.md) - 代码生成器模块后端完整实现代码
- [认证集成分析](archive/legacy-docs/auth-integration-2026-09-08.md) - 认证与权限集成历史分析（2026-09-08 快照）
- [文件上传分析](archive/legacy-docs/file-upload-analysis-2026-09-08.md) - 文件上传功能历史分析（2026-09-08 快照）
- [文件上传实现](archive/legacy-docs/file-upload-implementation-2026-09-08.md) - 基础文件上传 MVP 实施记录（2026-09-08 快照）
- [增强文件上传实现](archive/legacy-docs/file-upload-enhanced-implementation-2026-09-08.md) - 增强文件上传实施记录（2026-09-08 快照）
- [文档图表后端状态](archive/legacy-docs/document-chart-backend-status-2026-09-12.md) - 文档图表后端集成状态快照（2026-09-12）
- [文档图表后端实施总结](archive/legacy-docs/document-chart-backend-summary-2026-09-12.md) - 文档图表后端实施总结（2026-09-12）
- [文档图表功能总结](archive/legacy-docs/document-chart-feature-summary-2026-09-12.md) - 文档和图表功能总结（2026-09-12）
- [监控大盘增强](archive/legacy-docs/monitor-dashboard-enhancement-2026-10-25.md) - 监控大盘历史增强方案（TraceQuery 已于 2026-10-25 移除，正文保留当时口径）
- [历史文档](archive/legacy-docs/) - 已归档的历史文档

## 📁 项目结构

```
apex-admin-web/
├── README.md                    # 项目主文档（门面）
├── AGENTS.md                    # 开发规范：第 0 章治理 + 附录 A 技术事实
├── MEMORY-CARD.md               # 一页式记忆卡（结论 + 指针）
├── CONTRIBUTING.md / CHANGELOG.md / LICENSE
├── CODE_OF_CONDUCT.md / SECURITY.md   # 行为准则与安全策略
├── docs/                        # 文档中心（全量入库，禁止 ignore）
│   ├── README.md               # 本文档（唯一目录索引）
│   ├── architecture/           # 总体架构 / 认证与路由 / 领域与状态机
│   ├── api/                    # API 接口目录（README.md 即全量接口文档）
│   ├── delivery/               # 交付管理八件套（范围/交付物/追踪/质量/风险/变更/验收/交接）
│   ├── features/               # 单功能实现说明（上传 / 数据库 / 文档图表）
│   ├── guides/                 # 操作指南（部署 / 联调 / Mock / 分支保护）
│   ├── reference/              # 参考手册（测试 / 工具包 / 注释风格）+ ai-knowledge/
│   ├── diagrams/               # 图表资产：48 对 .mmd + .svg；_legacy/ 存 22 对历史件
│   ├── tasks/                  # 任务大盘（唯一可信源）
│   ├── specs/                  # 规范正文 + 技术方案 + AI 角色卡 R1–R5
│   ├── plans/                  # 实施 / 迁移计划
│   ├── records/                # 变更记录与执行留痕
│   ├── reviews/                # 方案评审 / 代码评审
│   ├── notes/                  # 调研备忘（不收执行记录与评审结论）
│   └── archived/               # 历史归档（project-reports/、ai-sessions/）只读
├── scripts/                     # 脚本（总索引见 scripts/README.md）
│   ├── build/                  # 镜像构建（Podman + Containerfile）
│   ├── database/               # 菜单 SQL 手工补充（非后端正式种子）
│   ├── dev/                    # 一键开工预检
│   ├── governance/             # 文档治理与前端红线自检 + 自测
│   ├── integration/            # API 路由静态审计 + Podman 联调冒烟
│   ├── performance/            # Lighthouse / autocannon
│   ├── quality/                # 注释检查 / 测试报告归一化
│   ├── security/               # 依赖安全扫描
│   └── verify/                 # 上线后端到端验证（C1–C13）
├── container/                   # nginx.conf 模板 + container-entrypoint.sh
├── Containerfile / .containerignore
├── e2e/                         # Playwright 打桩集成测试（9 spec / 21 用例）
├── reports/                     # 测试报告（分层 + 白名单入库，见 reports/README.md）
└── src/                         # 源代码
```

## 🔍 按场景查找文档

### 新人入门
1. 阅读[项目主文档](../README.md)了解项目概况
2. 阅读[开发规范](../AGENTS.md)第 0 章了解治理约定（附录 A 遇到不一致先查第 0.10 节勘误表）
3. 参考[部署指南](01-guides/deployment.md)搭建开发环境
4. 查接口对接与联调约定 → [API 接口目录](03-api/README.md)与[数据库配置接口联调](01-guides/database-config-integration.md)
5. 查脚本用法 → [scripts/README.md](../scripts/README.md)

### 功能开发
- 需要文件上传功能 → [基础文件上传](01-guides/features/file-upload-basic.md) 或 [增强文件上传](01-guides/features/file-upload-enhanced.md)（分片链路见 [图](diagrams/flow/chunk-upload.svg)）
- 需要数据库配置 → [数据库配置](01-guides/features/database-config.md)
- 需要文档管理 → [文档图表管理](01-guides/features/document-chart-management.md)
- 查接口定义 → [API 接口目录](03-api/README.md)
- 理解登录/路由机制 → [认证与路由架构](02-architecture/auth-and-routing.md)
- 理解权限三层边界 → [权限三层图](diagrams/architecture/request-authz-layers.svg)
- 写测试 → [测试指南](reference/testing.md)

### 问题排查
- 认证问题 → [认证与路由架构](02-architecture/auth-and-routing.md)
- 令牌刷新/单飞 → [并发 401 单飞刷新时序](diagrams/attachments/architecture/auth-and-routing-03.svg)
- 站内信无实时推送 → [站内信 WebSocket 时序](diagrams/flow/message-websocket.svg)
- 通知 SSE 被掐断 → [通知中心 SSE 时序](diagrams/flow/notification-sse-stream.svg)
- 部署问题 → [部署指南](01-guides/deployment.md)
- 数据库配置联调 → [数据库配置接口联调](01-guides/database-config-integration.md)
- 上传 401 与其他请求不一致 → [上传通道差异图](diagrams/flow/upload-transport-paths.svg)
- 套餐选了全量能力仍 403 → [租户套餐与能力运营图](diagrams/architecture/tenant-package-capability.svg)
- 待办任务相关 → [工作流发起与办理时序](diagrams/sequence/workflow-start-and-task.svg)

## 📝 文档规范

### 文档分类说明

- **architecture/** - 系统架构设计（图已资产化到 `diagrams/`）
- **api/** - API 接口目录（按前端 API 封装、类型、页面调用和代理配置核对）
- **delivery/** - 交付管理文档集（交付范围/交付物/追踪/质量/风险/变更/验收/交接）
- **features/** - 功能特性说明，从实现与使用角度描述单个功能
- **guides/** - 面向开发者的操作指南，含部署、联调、配置等实践指导
- **reference/** - 参考手册（测试命令、工具包、注释风格）+ 受控 AI 知识库
- **diagrams/** - 图表资产（`.mmd` 源 + 同名 `.svg`，必须成对）
- **tasks/ specs/ plans/ records/ reviews/ notes/** - 治理六目录（任务/规范/计划/记录/评审/调研）
- **archived/** - 已完成或过时的历史文档归档（只读，不追加）
  - **project-reports/** - 项目报告、更新记录等临时性文档
  - **ai-sessions/** - 迁入的会话计划

### 文档命名规范

- 使用小写字母和连字符: `file-upload-basic.md`
- 治理六目录用日期前缀: `2026-11-28-主题.md`（记录/方案/计划/评审），笔记可用短名
- 归档文档添加日期: `agents-update-summary-2026-09-13.md`
- 图表资产: `<文档相对路径以 - 连接>-<两位序号>`，专题图用语义名

## 🚀 贡献指南

### 添加新文档
1. 根据文档类型选择合适的目录（先查上方「🗂 目录总览」）
2. 遵循文档命名规范
3. 在本 README 中更新相应的导航链接
4. 确保文档包含清晰的标题和目录结构
5. 涉及图表的，必须同时提交 `.mmd` 与同名 `.svg`

### 更新现有文档
1. 保持文档与代码同步（不一致以代码为准并回改文档）
2. 重大更新时更新文档修订日期
3. 过时文档移动到 `archive/` 目录（归档总仓）

### 归档文档
- 项目完成的临时报告移至 `archive/project-reports/`
- 已过时的功能/历史文档移至 `archive/legacy-docs/`
- 历史图表原件移至 `archive/diagrams/`（按类型子目录）
- 归档时添加日期后缀便于追溯

## 📮 反馈与支持

如发现文档问题或有改进建议,请:
1. 提交 Issue 说明问题
2. 或直接提交 Pull Request 修复

---

**最后更新**: 2026-12-19（FE-038 由 R0 关闭：同步规格 `specs/2026-12-18-lowcode-designer-and-renderer.md`、交付记录 `records/2026-12-18-lowcode-designer-delivery.md` §9、独立 R5 复核记录 `reviews/2026-12-18-lowcode-designer-and-renderer-r5-review.md` 与任务盘状态）
**维护者**: Apex Admin Web Team

---

## 🏛 项目治理与任务管理（2026-11-16 增补）

本区块为治理规范新增的入口索引。2026-12-26 起执行「AI 项目目录规范 v2」：`docs/` 一级目录固定为编号体系（`01-guides`/`02-architecture`/`03-api`/`07-commercial`）+ 规范六目录 + `reference/` + `diagrams/`（按类型分子目录）+ `archive/`（归档总仓）；原 `guides/features/architecture/api/delivery/archived` 已归并，旧路径引用已改写。

### 规范与规则

- [项目治理规范（AGENTS.md 第 0 章）](../AGENTS.md) - 文档收口、任务体系、多智能体隔离、编码红线
- [任务大盘](tasks/project-tasks.md) - 全量任务、优先级、状态与验收标准（唯一可信源）

### 新增标准目录

| 目录 | 用途 | 入口 |
| --- | --- | --- |
| `docs/tasks/` | 任务大盘与迭代任务 | [tasks/README](tasks/README.md) |
| `docs/specs/` | 需求与技术方案（评审后实施） | [specs/README](specs/README.md) |
| `docs/plans/` | 实施与迁移计划 | [plans/README](plans/README.md) |
| `docs/records/` | 变更、改造、缺陷留痕 | [records/README](records/README.md) |
| `docs/reviews/` | 方案评审、代码评审记录 | [reviews/README](reviews/README.md) |
| `docs/notes/` | 调研、对接备忘、风险纪要 | [notes/README](notes/README.md) |
| `docs/diagrams/` | 图表资产（`.mmd` 源 + 同名 `.svg`） | [diagrams/README](diagrams/README.md) |

### 🗂 目录总览（全部一级目录，2026-11-16 增补）

本表是 `docs/` 的**唯一目录索引**：新增文档先查此表定去向；新增目录必须同步登记本表与 `scripts/governance/check-doc-layout.sh`。

| 目录 | 内容 | 性质 | 收新内容 | 入口 |
| --- | --- | --- | --- | --- |
| `docs/01-guides` | 操作指南（部署、联调、Mock、分支保护等） | 编号体系（指南权威落点） | 是 | [README](01-guides/README.md) |
| `docs/01-guides/features` | 单功能实现说明（上传、数据库配置、图表管理等） | 功能 | 是 | [README](01-guides/features/README.md) |
| `docs/02-architecture` | 总体架构、认证与路由、领域/状态机（图已资产化） | 编号体系（架构权威落点） | 是 | [README](02-architecture/README.md) |
| `docs/03-api` | 按业务域整理的接口文档（与 `src/api/*.ts` 对齐） | 编号体系（接口权威落点） | 是 | [README](03-api/README.md) |
| `docs/07-commercial` | 交付管理（`delivery/` 八件套） | 编号体系（交付权威落点） | 是（范围变更先改 delivery-scope） | [README](07-commercial/README.md) |
| `docs/07-commercial/delivery` | 交付管理八件套（范围/交付物/追踪/质量/风险/变更/验收/交接） | 交付（受控） | 是（范围变更先改 delivery-scope） | [README](07-commercial/delivery/README.md) |
| `docs/reference/` | 参考手册（测试命令、注释风格、工具包）+ `ai-knowledge/` | 参考（受控） | 是（`ai-knowledge/` 强制台账） | [README](reference/README.md) |
| `docs/diagrams/` | 图表资产：按类型分子目录（`architecture/`、`flow/`、`sequence/`、`state/`、`attachments/` 等），`.mmd` 源 + 同名 `.svg` 成对 | 资产 | 是（必须成对） | [README](diagrams/README.md) |
| `docs/tasks/` | 任务大盘（唯一任务登记处） | 规范六目录 | 是（强制） | [README](tasks/README.md) |
| `docs/specs/` | 规范正文与角色卡 | 规范六目录 | 是 | [README](specs/README.md) |
| `docs/plans/` | 方案/计划 | 规范六目录 | 是 | [README](plans/README.md) |
| `docs/records/` | 执行记录与验收证据 | 规范六目录 | 是 | [README](records/README.md) |
| `docs/reviews/` | 评审记录 | 规范六目录 | 是 | [README](reviews/README.md) |
| `docs/notes/` | 调研备忘（可升格为正式文档） | 规范六目录 | 是 | [README](notes/README.md) |
| `docs/archive/` | 归档总仓：`legacy-docs/`（历史文档）、`project-reports/`、`ai-sessions/`、`diagrams/`（原 `_legacy/` 22 对历史图） | 归档（只读） | 否 | [README](archive/README.md) |

**三条归置规则**

1. 新产出只进「收新内容 = 是」的目录；归档区只读、不追加。
2. 同一主题只一个权威落点：架构 → `02-architecture/`；接口 → `03-api/`；功能 → `01-guides/features/`；操作 → `01-guides/`；交付 → `07-commercial/delivery/`；测试命令 → `reference/testing.md`；图表 → `diagrams/<类型>/`；归档 → `archive/`。
3. 图表必须 `.mmd` + 同名 `.svg` 成对提交（`check-diagram-assets.sh` 校验），正文引用 `.svg` 并保留「图源」链接；图表按类型分子目录，根目录禁止平铺 `*.svg`/`*.mmd`。

> 2026-12-26 目录规范 v2：原 `docs/guides/`→`docs/01-guides/`、`docs/features/`→`docs/01-guides/features/`、`docs/architecture/`→`docs/02-architecture/`、`docs/api/`→`docs/03-api/`、`docs/delivery/`→`docs/07-commercial/delivery/`、`docs/archived/`→`docs/archive/{legacy-docs,ai-sessions,project-reports}/`、`docs/diagrams/_legacy/`→`docs/archive/diagrams/`；旧路径引用已改写。

### 规范正文（完整、可独立阅读）

- [项目任务管理规范](specs/project-governance.md) — 优先级与五状态、文档收口、多智能体目录映射、`.gitignore` 规则、前端红线 F1–F10、执行记录、验收清单
- [AI 角色卡 R1–R5](specs/ai-agents/README.md) — 需求拆解 / 前端实现 / 契约守门 / 测试回归 / 评审

### 迁入的历史资料（自 AI 私有目录迁出，内容零删改）

- [AI 协作知识库](reference/ai-knowledge/README.md) - 原 `.workbuddy/knowledge`：当前状态、约定与坑、契约映射
- [ZCode 会话计划归档](archive/ai-sessions/zcode-plans/README.md) - 原 `.zcode/plans`：六份会话计划原始文本

### 治理自检

```bash
bash scripts/governance/verify-docs.sh --strict            # 目录、索引、任务大盘、私有目录边界、断链、图表、目录结构
bash scripts/governance/check-doc-refs.sh --strict         # 活文档私有路径与断链
bash scripts/governance/check-doc-layout.sh --strict       # 目录结构与同层登记
bash scripts/governance/check-diagram-assets.sh --strict   # 图表配对
bash scripts/governance/audit-frontend-rules.sh --strict   # 前端红线扫描
bash scripts/governance/check-memory-sync.sh --strict --worktree  # 记忆台账
bash scripts/governance/__tests__/governance-selftest.sh          # 治理脚本自测
```

脚本用法与判据见 [scripts/governance/README.md](../scripts/governance/README.md)；配合 `.githooks/pre-commit`（`git config core.hooksPath .githooks`）在提交前自动提示。

### 治理目录全量索引（补充登记）

> `docs/README.md` 为文档中心入口；下列治理目录文件除各自目录 README 外，也在此统一登记，避免「只建文件不登记」。

**specs / plans**

- [2026-12-14 中台/DDD 模板化重构评审方案](specs/2026-12-14-middle-platform-ddd-template-review.md) — 后端已是微服务中台 + DDD 四层；缺口 A/B/C 与 W0–W6 路线（已实施完成）
- [2026-12-18 低代码平台前端设计器与运行时渲染规格](specs/2026-12-18-lowcode-designer-and-renderer.md) — FE-038：白名单解析、lowcode API、SchemaPage、5 视图、已发布页面动态路由（已实施并关闭：2026-12-19 R0 关闭；独立 R5 复核 APPROVE_WITH_NITS，建议修已采纳）
- [2026-12-14 ADR-002 协议层统一落位裁决](specs/2026-12-14-adr-002-interfaces-placement.md) — 方案乙（协议层进业务库）已执行
- [2026-12-14 中台/DDD 模板化重构分波次计划](plans/2026-12-14-middle-platform-ddd-template-plan.md) — W0–W6 分波次计划（已执行完成）
- [2026-11-26 FE-032 上传与重试契约](specs/2026-11-26-fe032-upload-and-retry.md) — 上传链路与请求重试收窄方案（已实施）
- [2026-11-16 目录规范化计划](plans/2026-11-16-directory-normalization-plan.md) — reports 分层与 docs README 体系（已执行）
- [2026-11-16 dev 分支一致性整改计划](plans/2026-11-16-dev-alignment-remediation-plan.md) — B1/B2/B3/B5/B6 批次（待业主确认）
- [2026-11-28 文档目录重组与图表重制计划](plans/2026-11-28-docs-reorg-and-diagram-rebuild-plan.md) — FE-033（已完成）
- [2026-12-01 跨仓 datetime 改造与 V92 收敛执行计划](plans/2026-12-01-cross-repo-datetime-rollout.md) — 前后端联合改造的执行计划与验证边界

**records**

- [2026-11-16 文档治理与目录重构](records/2026-11-16-docs-governance.md) — 治理基线建立
- [2026-11-16 目录规范化](records/2026-11-16-directory-normalization.md) — FE-025
- [2026-11-16 FE-001~FE-007 执行记录](records/2026-11-16-fe-tasks-batch.md) — 首批任务
- [2026-11-16 图表资产体检](records/2026-11-16-chart-assets.md) — FE-007
- [2026-11-16 孤儿页面盘点](records/2026-11-16-orphan-views.md) — FE-004
- [2026-11-16 GitHub 远端接入](records/2026-11-16-github-remote-onboarding.md) — 唯一正文在后端仓
- [2026-11-16 治理评审整改](records/2026-11-16-governance-alignment-remediation.md) — FE-015
- [2026-11-17 联调契约修复](records/2026-11-17-integration-contract-repair.md) — FE-026
- [2026-11-18 注释质量审计](records/2026-11-18-comment-quality-audit.md) — FE-027/FE-028
- [2026-11-28 文档重组与图表重制](records/2026-11-28-docs-reorg-and-diagram-rebuild.md) — FE-033（已完成）
- [2026-12-01 FE-035 日期时间改造](records/2026-12-01-fe035-datetime-contract.md) — 变更、验证与发布边界
- [2026-12-03 目录归位合规审计](records/2026-12-03-docs-layout-compliance-audit.md) — 受控归位留痕
- [2026-12-04 交付文档补齐](records/2026-12-04-delivery-docs-backfill.md) — 交付八件套与客户交付文件
- [2026-12-05 交付就绪整改](records/2026-12-05-delivery-readiness-remediation.md) — 治理登记、事实纠错、门禁与 1.3.0 基线
- [2026-12-05 API 路由契约审计](records/2026-12-05-api-route-audit.md) — 348 个导出函数 → 路由索引全量比对（185 静态 + 157 动态 + 6 无 HTTP）
- [2026-12-14 中台/DDD 模板化重构交付记录](records/2026-12-14-middle-platform-review-delivery.md) — W0–W6 逐波证据、未跑项与后端联动记录（含 §18/§19 续作）
- [2026-12-18 低代码平台前端设计器与运行时渲染交付记录](records/2026-12-18-lowcode-designer-delivery.md) — FE-038：改动清单、验证证据、未验证项与回滚方式（含首轮 E2E flaky 记录；§9 R0 关闭记录 2026-12-19）
- [2026-12-18 低代码平台前端设计器与运行时渲染独立 R5 复核记录](reviews/2026-12-18-lowcode-designer-and-renderer-r5-review.md) — FE-038：**APPROVE_WITH_NITS**（0 必须修 + 5 建议修已采纳；2026-12-19 R0 关闭）
- [2026-12-24 巨型 SFC 拆分与 E2E 浏览器矩阵记录](records/2026-12-24-fe041-split-large-components-and-browser-matrix.md) — FE-041：6 个 800+ 行文件拆分至 508–758 行，WebKit 冒烟纳入 CI
- [2026-12-24 FE-042 生产依赖安全修复记录](records/2026-12-24-fe042-dependency-security-remediation.md) — 修复 axios/follow-redirects/source-map-js 高危漏洞，登记 echarts moderate 残余风险 R-17

**reviews**

- [2026-11-16 文档去重审计](reviews/2026-11-16-doc-dedup-audit.md) — FE-001
- [2026-11-16 dev 分支治理审计](reviews/2026-11-16-dev-branch-governance-audit.md) — 两仓一致性
- [2026-11-18 FE-026~028 复核](reviews/2026-11-18-fe026-028-review.md) — R5 独立复核
- [2026-12-03 目录归位合规审计结论](reviews/2026-12-03-layout-compliance-audit-review.md) — 2 处偏差归位
- [2026-12-14 中台/DDD 模板化重构评审记录](reviews/2026-12-14-middle-platform-ddd-template-review-record.md) — CONDITIONAL_APPROVE 结论与待指派独立 R5 说明
