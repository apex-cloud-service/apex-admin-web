# 归档文档（docs/archive）

本目录是 `docs/` 的**归档总仓**，包含已废弃、过时或不再维护的历史文档与历史图表，保留用于参考。

| 子目录 | 原位置 | 内容 |
| --- | --- | --- |
| [legacy-docs/](./legacy-docs/) | `docs/archived/` 根下历史 md | 历史分析、优化方案、后端交付等 10 篇 |
| [project-reports/](./project-reports/) | `docs/archived/project-reports/` | 项目报告与更新记录 |
| [ai-sessions/](./ai-sessions/) | `docs/archived/ai-sessions/` | ZCode 会话计划归档（`zcode-plans/`） |
| [diagrams/](./diagrams/README.md) | `docs/diagrams/_legacy/` | 历史图表原件 22 对（按类型子目录 + 重命名） |

> 2026-12-26「AI 项目目录规范 v2」将原 `docs/archived/` 与 `docs/diagrams/_legacy/` 归并至本目录；映射见 `docs/records/2026-12-26-ai-project-layout-map.tsv`。

## 📂 归档文档列表

### 历史分析与实施记录

| 文档 | 说明 | 归档时间 |
|------|------|---------|
| [document-chart-backend-summary-2026-09-12.md](legacy-docs/document-chart-backend-summary-2026-09-12.md) | 文档图表后端实施总结 | 2026-09-12 |
| [document-chart-feature-summary-2026-09-12.md](legacy-docs/document-chart-feature-summary-2026-09-12.md) | 文档和图表功能总结 | 2026-09-12 |
| [auth-integration-2026-09-08.md](legacy-docs/auth-integration-2026-09-08.md) | 认证与权限集成历史分析（2026-09-08 快照） | 2026-10-31 |
| [file-upload-analysis-2026-09-08.md](legacy-docs/file-upload-analysis-2026-09-08.md) | 文件上传功能历史分析（2026-09-08 快照） | 2026-10-31 |
| [file-upload-implementation-2026-09-08.md](legacy-docs/file-upload-implementation-2026-09-08.md) | 基础文件上传 MVP 实施记录（2026-09-08 快照） | 2026-10-31 |
| [file-upload-enhanced-implementation-2026-09-08.md](legacy-docs/file-upload-enhanced-implementation-2026-09-08.md) | 增强文件上传实施记录（2026-09-08 快照） | 2026-10-31 |
| [document-chart-backend-status-2026-09-12.md](legacy-docs/document-chart-backend-status-2026-09-12.md) | 文档图表后端集成状态快照（2026-09-12） | 2026-10-31 |
| [monitor-dashboard-enhancement-2026-10-25.md](legacy-docs/monitor-dashboard-enhancement-2026-10-25.md) | 监控大盘历史增强方案，原始方案日期不详；TraceQuery 已于 2026-10-25 移除，正文保留当时口径 | 2026-10-31 |

### 前后端优化与后端交付

| 文档 | 说明 | 归档时间 |
|------|------|---------|
| [frontend-backend-optimization-plan-2026-10-01.md](legacy-docs/frontend-backend-optimization-plan-2026-10-01.md) | 前后端功能匹配评审与优化实施方案 | 2026-10-04 |
| [backend-pending-features-2026-10-01.md](legacy-docs/backend-pending-features-2026-10-01.md) | 后端待实现功能清单与接口契约 | 2026-10-04 |
| [backend-code-generator-implementation-2026-10-01.md](legacy-docs/backend-code-generator-implementation-2026-10-01.md) | 代码生成器模块后端完整实现代码 | 2026-10-04 |

### 项目报告

| 文档 | 说明 | 归档时间 |
|------|------|---------|
| [project-reports/](project-reports/) | 项目报告与更新记录（AGENTS 更新、办公平台交付、开发日报等） | 2026-09-13 ~ 2026-10-26 |

## 📝 归档原因

### 为什么归档这些文档？

1. **实施报告类**：这些文档记录了特定功能的实施过程,实施完成后作为历史记录归档
2. **文档整理报告**：文档重组完成后,整理报告本身成为历史记录
3. **后端相关文档**：混在前端项目中的后端文档,应归档或移至后端仓库
4. **过时的实施步骤**：临时性的实施步骤文档,完成后不再需要

## 🔍 如何使用归档文档

- **查看历史实施过程**：了解某个功能是如何实现的
- **追溯决策记录**：查看当时做出的技术选型和设计决策
- **参考实施经验**：为类似功能提供参考

## ⚠️ 注意事项

- 归档文档**正文内容不再维护更新**，保留撰写当时口径
- 归档文档中的信息**可能已过时**
- 归档文档的**路径与链接仍纳入仓库链接维护**，随仓库整理同步修复
- 需要当前有效信息请查看 [文档中心](../README.md)

## 🔙 返回

- [文档中心](../README.md)
- [项目 README](../../README.md)
- [AGENTS.md](../../AGENTS.md)

---

**归档时间**：2026-10-31  
**维护状态**：不再维护
