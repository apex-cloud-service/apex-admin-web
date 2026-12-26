# 交付文档集补齐执行记录（2026-12-04）

## 1. 范围

- **任务**：按项目交付规范与要求，补齐 `apex-admin-web` 缺失的交付管理文档与客户交付类文件。
- **基准**：对照同族后端仓 `apex-scaffold` 的 `docs/08-project-management/delivery/` 八件套与本仓 `docs/specs/project-governance.md`。
- **基线**：`dev` 分支 · 提交 `b9ae085` · 版本 `1.2.0`。
- **写入范围**：`docs/07-commercial/delivery`（新增）、根门面文件（新增）、`.github/`（新增模板）、治理脚本白名单、文档索引与记忆台账。
- **不在范围**：`src/`、`e2e/`、`package.json` 依赖与脚本、后端仓 `apex-scaffold`。

## 2. 改动清单

### 2.1 新增 `docs/07-commercial/delivery`（9 件）

| 文件 | 内容 |
| --- | --- |
| `docs/07-commercial/delivery/README.md` | 交付文档集索引、状态/证据/变更口径 |
| `docs/07-commercial/delivery/delivery-scope.md` | 交付主体、目录边界、技术基线、后端契约前缀、不在范围项 |
| `docs/07-commercial/delivery/deliverables.md` | 源码/构建产物/镜像/部署资产/报告/文档包与十项完整性校验 |
| `docs/07-commercial/delivery/requirements-traceability.md` | 14 组「功能 → 页面 → API 模块 → 证据」映射与未追踪项 |
| `docs/07-commercial/delivery/quality-plan.md` | 11 项门禁、CI 两 job、当前基线、环境矩阵、例外口径 |
| `docs/07-commercial/delivery/risk-register.md` | R-01～R-10 风险、影响、应对与状态 |
| `docs/07-commercial/delivery/change-control.md` | 版本/分支/提交/契约/环境变量/发布与回滚/留痕 |
| `docs/07-commercial/delivery/acceptance-plan.md` | A1–A18 验收项、准出条件、不可复跑项、签署表 |
| `docs/07-commercial/delivery/handover-checklist.md` | 交付前/中/后核对清单与未验证项登记 |

### 2.2 新增客户交付类文件（5 件）

- `CODE_OF_CONDUCT.md`（贡献者行为准则）
- `SECURITY.md`（支持版本、上报流程、范围与非范围、安全基线；联系方式留业主填写占位）
- `.github/PULL_REQUEST_TEMPLATE.md`（前端检查清单 + 通用检查）
- `.github/ISSUE_TEMPLATE/bug_report.md`
- `.github/ISSUE_TEMPLATE/feature_request.md`

### 2.3 治理与索引同步

- `scripts/governance/check-doc-layout.sh`：`EXPECTED` 增 `delivery`；`ROOT_ALLOW` 增 `SECURITY.md`、`CODE_OF_CONDUCT.md`；头注释同步白名单说明。
- `docs/README.md`：新增「交付管理」导航小节、目录总览 `docs/07-commercial/delivery` 行、文档分类说明、项目结构树、归置规则与最后更新日期。
- `docs/specs/project-governance.md` §9.4：docs 规模与一级目录数以实测回填。
- `MEMORY-CARD.md` §3：一级目录与 docs 计数同步；修正「Playwright 无配置、无 E2E 用例」的过期结论。
- `docs/reference/ai-knowledge/04-change-memory.md`：追加台账 #159；修正 §2「图表基线 0/0」过期行。
- `docs/reference/ai-knowledge/01-current-state.md`：现状计数（71 文件/610 用例、9 spec/21 用例、129 md/251 文件/14 目录）、工作树状态、近期交付条目。
- `scripts/governance/README.md`：`check-doc-layout.sh` 判据由「13 个一级目录」改为「每个一级目录」，根白名单说明补行为准则与安全策略。
- `CHANGELOG.md`：`Unreleased → Added` 增交付文档与客户交付文件条目。
- `docs/records/README.md`：登记本记录。

## 3. 未改动项

- `src/`、`e2e/`、`package.json`、`Containerfile`、`container/`：零改动。
- 后端仓 `apex-scaffold`：零改动（只读取其交付规范作对照）。
- 既有文档正文与历史记录：不删除、不覆盖（台账与记录均为追加/定点修正）。

## 4. 验证证据

```bash
bash scripts/governance/verify-docs.sh --strict
bash scripts/governance/check-doc-layout.sh --strict
bash scripts/governance/check-doc-refs.sh --strict
bash scripts/governance/check-diagram-assets.sh --strict
bash scripts/governance/audit-frontend-rules.sh --strict
bash scripts/governance/__tests__/governance-selftest.sh
git status --short
```

结果：六条命令均通过、治理脚本 0 项；`git status --short` 仅包含本记录第 2 节清单内文件，`src/` 零改动。

## 5. 影响面与回滚

- **影响面**：仅文档、治理脚本白名单与根门面文件；不影响构建、页面、接口与运行时行为。
- **CI 影响**：`docs-and-rules` job 会因新增目录/白名单变化重新校验；已在本地以 `--strict` 预演通过。
- **回滚**：新增文件与索引/台账同步应在同一提交内，回滚以单次 `git revert <sha>` 完成；无需数据或配置回滚。

## 6. 未提交说明

本次交付**未暂存、未提交、未推送、未部署**。任务大盘状态与最终关闭由主控更新；本记录只提供事实与证据。

---

**关联台账**：`docs/reference/ai-knowledge/04-change-memory.md#159`
