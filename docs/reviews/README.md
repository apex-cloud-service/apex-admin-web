# 评审记录（docs/reviews）

存放方案评审、代码评审、上线检查的结论与检查清单结果。

建议格式：
1. 评审对象与版本（commit / 分支）
2. 检查清单（勾选项 + 不通过原因）
3. 结论（通过 / 有条件通过 / 驳回）与责任人
4. 后续动作及对应任务 ID

历史评审材料仍保留在 `docs/archived/project-reports/`，不搬迁。

## 索引

| 日期 | 文档 | 说明 |
| --- | --- | --- |
| 2026-12-19 | [2026-12-19-delivery-and-lowcode-review.md](./2026-12-19-delivery-and-lowcode-review.md) | 前端低代码平台能力与交付规范评审（FE-039）：设计器/运行期数据源/路由权限整改结论与验证证据；独立 R5 首轮 REQUEST_CHANGES（2 项必须修均在后端）→ 复验 **APPROVE_WITH_NITS**（必须修 0，前端建议项已登记） |
| 2026-12-18 | [2026-12-18-lowcode-designer-and-renderer-r5-review.md](./2026-12-18-lowcode-designer-and-renderer-r5-review.md) | 低代码平台前端设计器与运行时渲染独立 R5 复核（FE-038）：**APPROVE_WITH_NITS**（0 必须修 + 5 建议修，建议修已全部采纳；2026-12-19 R0 关闭） |
| 2026-12-16 | [2026-12-16-middle-platform-r5-review.md](./2026-12-16-middle-platform-r5-review.md) | 中台/DDD 模板化重构独立 R5 复核（未参与执行的独立上下文）：首轮 **REQUEST_CHANGES**（9 项必改已整改）→ 复验 **APPROVE_WITH_NITS**（无必须修项，NITS 已处理） |
| 2026-12-14 | [2026-12-14-middle-platform-ddd-template-review-record.md](./2026-12-14-middle-platform-ddd-template-review-record.md) | 中台/DDD 重构可行性评审：结论 **CONDITIONAL_APPROVE**——后端已是微服务中台+DDD 四层不需重建、靶点为 interfaces 落位/聚合贫血/生成器脱节；**独立 R5 未指派**，本记录不宣称复核通过 |
| 2026-11-16 | [2026-11-16-doc-dedup-audit.md](./2026-11-16-doc-dedup-audit.md) | FE-001 文档去重收敛复核：段落级/行级均 0 重复（原 `docs/notes/`，2026-11-28 归位） |
| 2026-11-16 | [2026-11-16-dev-branch-governance-audit.md](./2026-11-16-dev-branch-governance-audit.md) | 两仓 `dev` 分支治理一致性（前端基线 `d957e6f`）：有条件通过（P1 5 / P2 1） |
| 2026-11-18 | [2026-11-18-fe026-028-review.md](./2026-11-18-fe026-028-review.md) | FE-026/027/028 三卡复核：APPROVE / APPROVE / APPROVE_WITH_NITS（R5 角色卡子代理独立复核） |
| 2026-11-23 | [2026-11-23-fe030-wave-a-baseline.md](./2026-11-23-fe030-wave-a-baseline.md) | FE-030 Wave A 前端静态基线；报告范围审计见[回归证据记录](../records/2026-11-23-fe030-wave-a-test-report.md)，增量 R5 `APPROVE_WITH_NITS` |
| 2026-10-26 | [auth-tenant-adaptation.md](./auth-tenant-adaptation.md) | 统一权限认证与多租户前端适配评审：租户声明、`X-Tenant-Id` 与单租户登录态边界（2026-12-03 自 guides 归位） |
| 2026-12-03 | [2026-12-03-layout-compliance-audit-review.md](./2026-12-03-layout-compliance-audit-review.md) | 全仓文档/脚本/配置目录归位合规审计：2 处偏差归位 + 配置一致性零偏差（迁移留痕见 records 同日记录） |

## 跨仓评审（正文在 apex-scaffold）

两仓共用的治理评审只有一份正文，避免双份口径。

| 日期 | 对象 | 结论 | 正文位置 |
| --- | --- | --- | --- |
| 2026-11-16 | 前后端两仓治理规范对齐（前端 `1455fbc` / 后端 `14f6bc2a`） | 有条件通过 | `apex-scaffold/docs/reviews/2026-11-16-governance-alignment-review.md` |
| 2026-11-17 | FE-026 联调修复复核要点 | 复核要点清单 | `apex-scaffold/docs/reviews/2026-11-17-integration-review-checklist.md` |

配套整改方案：`apex-scaffold/docs/plans/2026-11-16-governance-alignment-plan.md`（待业主确认）。
本仓相关整改项（历史记录，已完成）：`database-config.md:153` 死指针、`docs/archived/project-reports/` 3 条断链、规范 §9 任务范围——对应 [FE-015 整改记录](../records/2026-11-16-governance-alignment-remediation.md)。

> 上述跨仓路径属外部仓库，本仓不做可达性校验；正文以 apex-scaffold 当前版本为准。