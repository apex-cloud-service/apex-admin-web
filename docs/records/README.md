# 变更与改造记录（docs/records）

- [2026-12-30 双仓中台化零风险重构前端执行记录（FE-045 / BE-124）](./2026-12-30-two-repo-middle-platform-refactor.md) — 平台内核、跨仓契约对拍、业务域路由注册表聚合、边界门禁与 CI；含 110 文件/996 用例证据、未验证项与回滚；独立 R5 复验通过，R0 已分批集成到 `dev`（未推送）。
- [2026-12-26 双仓「AI 项目目录规范 v2」统一重构（FE-043 / BE-122）](./2026-12-26-ai-project-layout-reorg.md) — docs 一级目录收敛为 13 个、图表按类型分子目录并重命名（SVG 70/MMD 70 计数不变）、scripts 归并为 6 组、全仓与跨仓链接改写、门禁与 AGENTS 附录 A 重钉同步；含映射清单与验证证据。
- [FE-035 日期时间改造记录](2026-12-01-fe035-datetime-contract.md) — 变更、验证与发布边界。

每一次任务关闭、重构、缺陷修复，都要在此留痕，供后续追溯与复盘。

命名：`YYYY-MM-DD-主题.md`；必含「范围 / 改动清单 / 验证证据 / 影响面 / 回滚方式」。

已登记记录：

- [FE-032 评审遗留逻辑修复](./2026-11-25-logic-remediation.md) — 已完成（2026-11-26，独立 R5 最终 APPROVE；任务状态以 `docs/tasks/project-tasks.md` 为准）。
- [2026-11-16 文档治理与目录重构](./2026-11-16-docs-governance.md)
- [2026-11-19 前后端联调执行记录](./2026-11-19-fullstack-integration.md)
- [2026-11-23 API 契约追踪矩阵](./2026-11-23-api-contract-matrix.md)（静态生成证据）
- 本轮后续结果以追加段落写入 [2026-11-19 前后端联调执行记录](./2026-11-19-fullstack-integration.md)，保持同一任务单一记录入口。

> 规则：记录只增不改；后续修正以追加段落方式写入，不覆盖历史结论。

| 日期 | 文档 | 说明 |
| --- | --- | --- |
| 2026-12-23 | [2026-12-23-full-frontend-review-remediation.md](./2026-12-23-full-frontend-review-remediation.md) | FE-040 全量评审整改 F1–F3：ESLint/Prettier 门禁、65 处 console 收敛为 logger、高亮渲染抽离+4 单测、CI 依赖审计、报告刷新（90/798 全过，行 77.7%/分支 68.05%）；E2E 仍仅 Chromium |
| 2026-12-18 | [2026-12-18-lowcode-designer-delivery.md](./2026-12-18-lowcode-designer-delivery.md) | FE-038 低代码平台前端：改动清单、单测 86/776、E2E 10/29、治理脚本证据、未验证项（真实联调/数据源适配器/浏览器矩阵）、R5 建议修采纳（§8）与回滚方式；2026-12-19 R0 关闭（§9） |
| 2026-12-14 | [2026-12-14-middle-platform-review-delivery.md](./2026-12-14-middle-platform-review-delivery.md) | 中台/DDD 评审配套交付：治理基线声明 + 校验脚本 + 2 个 schema 样例 + 15 项测试 + CI 门禁 + 9 对图表；含逐条命令、退出码与未跑项声明 |
| 2026-11-18 | [2026-11-16-docs-governance.md](./2026-11-16-docs-governance.md) | 初始治理基线；追加多智能体协作规则 v1.2：写隔离、标准交接包、独立复核与冲突升级 |
| 2026-11-16 | [2026-11-16-directory-normalization.md](./2026-11-16-directory-normalization.md) | 目录规范化：reports 分层 + 4 个 docs README + 总览表 + check-doc-layout.sh（FE-025） |
| 2026-11-16 | [2026-11-16-fe-tasks-batch.md](./2026-11-16-fe-tasks-batch.md) | FE-001~FE-007 执行记录与测试报告（build 通过、E2E 12 passed） |
| 2026-11-17 | [2026-11-17-integration-contract-repair.md](./2026-11-17-integration-contract-repair.md) | FE-026 真实联调契约修复：审批裸数组客户端分页、日历 `/range` 本地时间、用户状态映射（前端 533 用例全绿 + 真实浏览器回归） |
| 2026-11-18 | [2026-11-18-comment-quality-audit.md](./2026-11-18-comment-quality-audit.md) | 全仓注释质量评审与 6 批整改：220 文件审计（P1×25/P2×9/P3×31），39 文件 63 处仅注释行修正（auth-config 失真头注、影子头注、features 语义等；533 用例全绿） |
| 2026-11-19 | [2026-11-19-api-route-matrix.md](./2026-11-19-api-route-matrix.md) | FE-029 API 导出函数与后端路由静态对照（335 路由匹配；动态/委派函数已人工核查） |
| 2026-11-19 | [2026-11-19-fullstack-integration.md](./2026-11-19-fullstack-integration.md) | FE-029/BE-043 Podman 联调证据，含真实网关登录修复、通知只读验证与剩余覆盖项 |
| 2026-11-23 | [2026-11-23-task-ownership-handoff.md](./2026-11-23-task-ownership-handoff.md) | FE-029 租约接管与 FE-030 独立优化任务登记 |
| 2026-11-23 | [2026-11-23-fe030-wave-a-test-report.md](./2026-11-23-fe030-wave-a-test-report.md) | FE-030 Wave A 历史产物审计、隔离复验与独立 R5 结论 |
| 2026-11-25 | [2026-11-25-comment-review-handover.md](./2026-11-25-comment-review-handover.md) | 全仓代码注释事实评审、JSDoc 补全、验证与未修逻辑交接；未提交、待主控补登 |
| 2026-11-16 | [2026-11-16-chart-assets.md](./2026-11-16-chart-assets.md) | FE-007 图表资产体检与抽取留痕（原 `docs/notes/`，2026-11-28 归位） |
| 2026-11-16 | [2026-11-16-github-remote-onboarding.md](./2026-11-16-github-remote-onboarding.md) | GitHub 远端接入（唯一正文在后端仓；本仓为副本） |
| 2026-11-16 | [2026-11-16-governance-alignment-remediation.md](./2026-11-16-governance-alignment-remediation.md) | BE-020 / FE-015 治理评审整改（唯一正文在后端仓；本仓为副本） |
| 2026-11-16 | [2026-11-16-orphan-views.md](./2026-11-16-orphan-views.md) | FE-004 孤儿页面盘点与处置（原 `docs/notes/`，2026-11-28 归位） |
| 2026-11-28 | [2026-11-28-docs-reorg-and-diagram-rebuild.md](./2026-11-28-docs-reorg-and-diagram-rebuild.md) | FE-033 文档/脚本/配置目录重组、文档对照代码评审与图表重制（已完成，提交 `a79e202`） |
| 2026-12-03 | [2026-12-03-docs-layout-compliance-audit.md](./2026-12-03-docs-layout-compliance-audit.md) | 目录归位合规审计执行记录：2 文件受控归位（guides→reviews/reference）+ 全部活引用更新 + 配置一致性零偏差 |
| 2026-12-04 | [2026-12-04-delivery-docs-backfill.md](./2026-12-04-delivery-docs-backfill.md) | 按交付规范补齐 `docs/07-commercial/delivery` 八件套 + 客户交付类文件（行为准则/安全策略/PR 与 Issue 模板），同步治理白名单与索引台账；`src/` 零改动 |
| 2026-12-05 | [2026-12-05-delivery-readiness-remediation.md](./2026-12-05-delivery-readiness-remediation.md) | 交付就绪整改：治理登记 delivery、FE-034/图表/契约覆盖口径纠错、交付文档事实修正、CI 单测门禁、构建上下文加固、1.3.0 版本与源码打包脚本 |
| 2026-12-05 | [2026-12-05-api-route-audit.md](./2026-12-05-api-route-audit.md) | 前端 API 导出与后端路由索引静态对照（348 函数：185 静态匹配 + 157 动态匹配 + 6 纯工具；待复核 0） |
| 2026-12-19 | [2026-12-19-lowcode-visual-designer-delivery.md](./2026-12-19-lowcode-visual-designer-delivery.md) | FE-039 低代码可视化设计器、运行期 dataSource 适配器、低代码路由权限与 403、单测/E2E/交付文档同步（独立 R5 待指派） |
| 2026-12-24 | [2026-12-24-fe041-split-large-components-and-browser-matrix.md](./2026-12-24-fe041-split-large-components-and-browser-matrix.md) | FE-041 巨型 SFC/schema 拆分（6 文件至 508–758 行）+ WebKit/CI 浏览器矩阵 |
| 2026-12-24 | [2026-12-24-fe042-dependency-security-remediation.md](./2026-12-24-fe042-dependency-security-remediation.md) | FE-042 生产依赖安全修复：axios/follow-redirects/source-map-js 高危升级（0 high / 1 moderate echarts 登记 R-17） |
| 2026-12-29 | [2026-12-29-fullstack-e2e.md](./2026-12-29-fullstack-e2e.md) | FE-044/BE-123 全功能前后端真实联调：隔离 Podman 全栈（新补聚合/任务/脱敏/知识库/Meilisearch）、真实后端 Playwright 13 spec/29 用例（24 通过、5 外部 BLOCKED）、逐页巡检、覆盖矩阵与前后端缺陷修复 |
