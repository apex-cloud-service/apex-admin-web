# Apex Admin Web 图表索引（按类型分子目录）

> 2026-12-26 目录规范 v2：原平铺图表已按类型迁移至子目录并重命名为语义 kebab-case 文件名；`.mmd` 源与同名 `.svg` 成对保留。
> 全库图表基线：**70 SVG / 70 MMD**（现行 48/48 + 历史 `docs/archive/diagrams/` 22/22）。
> 历史图（迁移前的编号文件名）见迁移映射清单 `docs/records/2026-12-26-ai-project-layout-map.tsv`。

## 目录结构

| 目录 | 内容 |
| --- | --- |
| `architecture/` | 架构与分层、权限链路、租户能力等 |
| `flow/` | 业务流程与数据流（上传、SSE、WebSocket 等） |
| `sequence/` | 时序图（工作流发起与任务等） |
| `state/` | 状态机 |
| `er/`、`uml/`、`module/`、`deployment/` | 按需使用（当前无图） |
| `attachments/` | 文档附属图（`api/`、`architecture/`、`guides/`、`reviews/`、`plans/`、`specs/`、`archived/`） |
| 历史图 | `docs/archive/diagrams/`（见 [archive/diagrams/README.md](../archive/diagrams/README.md)） |

## 命名与新增规则

1. 文件名：小写 kebab-case 语义名，不带数字前缀；同类型目录内唯一。
2. 新增图必须同时提供 `.mmd` 源与同名 `.svg` 导出件，放入对应类型子目录；禁止平铺在 `docs/diagrams/` 根目录。
3. 禁止删除既有图表；修订用 `-v2` 后缀新增版本并在 `docs/records/` 记录差异。

---

## 图表清单

### `architecture/`

| 图表 | 源 (.mmd) | 导出 (.svg) |
| --- | --- | --- |
| request-authz-layers | [architecture/request-authz-layers.mmd](architecture/request-authz-layers.mmd) | [architecture/request-authz-layers.svg](architecture/request-authz-layers.svg) |
| tenant-package-capability | [architecture/tenant-package-capability.mmd](architecture/tenant-package-capability.mmd) | [architecture/tenant-package-capability.svg](architecture/tenant-package-capability.svg) |

### `flow/`

| 图表 | 源 (.mmd) | 导出 (.svg) |
| --- | --- | --- |
| chunk-upload | [flow/chunk-upload.mmd](flow/chunk-upload.mmd) | [flow/chunk-upload.svg](flow/chunk-upload.svg) |
| knowledge-sse-chat | [flow/knowledge-sse-chat.mmd](flow/knowledge-sse-chat.mmd) | [flow/knowledge-sse-chat.svg](flow/knowledge-sse-chat.svg) |
| message-websocket | [flow/message-websocket.mmd](flow/message-websocket.mmd) | [flow/message-websocket.svg](flow/message-websocket.svg) |
| notification-sse-stream | [flow/notification-sse-stream.mmd](flow/notification-sse-stream.mmd) | [flow/notification-sse-stream.svg](flow/notification-sse-stream.svg) |
| upload-transport-paths | [flow/upload-transport-paths.mmd](flow/upload-transport-paths.mmd) | [flow/upload-transport-paths.svg](flow/upload-transport-paths.svg) |

### `sequence/`

| 图表 | 源 (.mmd) | 导出 (.svg) |
| --- | --- | --- |
| workflow-start-and-task | [sequence/workflow-start-and-task.mmd](sequence/workflow-start-and-task.mmd) | [sequence/workflow-start-and-task.svg](sequence/workflow-start-and-task.svg) |

### `state/`

| 图表 | 源 (.mmd) | 导出 (.svg) |
| --- | --- | --- |
| state-machine-overview | [state/state-machine-overview.mmd](state/state-machine-overview.mmd) | [state/state-machine-overview.svg](state/state-machine-overview.svg) |

### `attachments/`

| 图表 | 源 (.mmd) | 导出 (.svg) |
| --- | --- | --- |
| readme-01 | [attachments/api/readme-01.mmd](attachments/api/readme-01.mmd) | [attachments/api/readme-01.svg](attachments/api/readme-01.svg) |
| auth-and-routing-01 | [attachments/architecture/auth-and-routing-01.mmd](attachments/architecture/auth-and-routing-01.mmd) | [attachments/architecture/auth-and-routing-01.svg](attachments/architecture/auth-and-routing-01.svg) |
| auth-and-routing-02 | [attachments/architecture/auth-and-routing-02.mmd](attachments/architecture/auth-and-routing-02.mmd) | [attachments/architecture/auth-and-routing-02.svg](attachments/architecture/auth-and-routing-02.svg) |
| auth-and-routing-03 | [attachments/architecture/auth-and-routing-03.mmd](attachments/architecture/auth-and-routing-03.mmd) | [attachments/architecture/auth-and-routing-03.svg](attachments/architecture/auth-and-routing-03.svg) |
| auth-and-routing-04 | [attachments/architecture/auth-and-routing-04.mmd](attachments/architecture/auth-and-routing-04.mmd) | [attachments/architecture/auth-and-routing-04.svg](attachments/architecture/auth-and-routing-04.svg) |
| auth-and-routing-05 | [attachments/architecture/auth-and-routing-05.mmd](attachments/architecture/auth-and-routing-05.mmd) | [attachments/architecture/auth-and-routing-05.svg](attachments/architecture/auth-and-routing-05.svg) |
| auth-and-routing-06 | [attachments/architecture/auth-and-routing-06.mmd](attachments/architecture/auth-and-routing-06.mmd) | [attachments/architecture/auth-and-routing-06.svg](attachments/architecture/auth-and-routing-06.svg) |
| domain-and-state-diagrams-01 | [attachments/architecture/domain-and-state-diagrams-01.mmd](attachments/architecture/domain-and-state-diagrams-01.mmd) | [attachments/architecture/domain-and-state-diagrams-01.svg](attachments/architecture/domain-and-state-diagrams-01.svg) |
| domain-and-state-diagrams-02 | [attachments/architecture/domain-and-state-diagrams-02.mmd](attachments/architecture/domain-and-state-diagrams-02.mmd) | [attachments/architecture/domain-and-state-diagrams-02.svg](attachments/architecture/domain-and-state-diagrams-02.svg) |
| domain-and-state-diagrams-03 | [attachments/architecture/domain-and-state-diagrams-03.mmd](attachments/architecture/domain-and-state-diagrams-03.mmd) | [attachments/architecture/domain-and-state-diagrams-03.svg](attachments/architecture/domain-and-state-diagrams-03.svg) |
| domain-and-state-diagrams-04 | [attachments/architecture/domain-and-state-diagrams-04.mmd](attachments/architecture/domain-and-state-diagrams-04.mmd) | [attachments/architecture/domain-and-state-diagrams-04.svg](attachments/architecture/domain-and-state-diagrams-04.svg) |
| domain-and-state-diagrams-05 | [attachments/architecture/domain-and-state-diagrams-05.mmd](attachments/architecture/domain-and-state-diagrams-05.mmd) | [attachments/architecture/domain-and-state-diagrams-05.svg](attachments/architecture/domain-and-state-diagrams-05.svg) |
| domain-and-state-diagrams-06 | [attachments/architecture/domain-and-state-diagrams-06.mmd](attachments/architecture/domain-and-state-diagrams-06.mmd) | [attachments/architecture/domain-and-state-diagrams-06.svg](attachments/architecture/domain-and-state-diagrams-06.svg) |
| overview-01 | [attachments/architecture/overview-01.mmd](attachments/architecture/overview-01.mmd) | [attachments/architecture/overview-01.svg](attachments/architecture/overview-01.svg) |
| overview-02 | [attachments/architecture/overview-02.mmd](attachments/architecture/overview-02.mmd) | [attachments/architecture/overview-02.svg](attachments/architecture/overview-02.svg) |
| overview-03 | [attachments/architecture/overview-03.mmd](attachments/architecture/overview-03.mmd) | [attachments/architecture/overview-03.svg](attachments/architecture/overview-03.svg) |
| overview-04 | [attachments/architecture/overview-04.mmd](attachments/architecture/overview-04.mmd) | [attachments/architecture/overview-04.svg](attachments/architecture/overview-04.svg) |
| project-reports-frontend-backend-review-2026-11-06-01 | [attachments/archived/project-reports-frontend-backend-review-2026-11-06-01.mmd](attachments/archived/project-reports-frontend-backend-review-2026-11-06-01.mmd) | [attachments/archived/project-reports-frontend-backend-review-2026-11-06-01.svg](attachments/archived/project-reports-frontend-backend-review-2026-11-06-01.svg) |
| project-reports-frontend-backend-review-2026-11-06-02 | [attachments/archived/project-reports-frontend-backend-review-2026-11-06-02.mmd](attachments/archived/project-reports-frontend-backend-review-2026-11-06-02.mmd) | [attachments/archived/project-reports-frontend-backend-review-2026-11-06-02.svg](attachments/archived/project-reports-frontend-backend-review-2026-11-06-02.svg) |
| project-reports-frontend-backend-review-2026-11-08-01 | [attachments/archived/project-reports-frontend-backend-review-2026-11-08-01.mmd](attachments/archived/project-reports-frontend-backend-review-2026-11-08-01.mmd) | [attachments/archived/project-reports-frontend-backend-review-2026-11-08-01.svg](attachments/archived/project-reports-frontend-backend-review-2026-11-08-01.svg) |
| project-reports-frontend-backend-review-2026-11-08-02 | [attachments/archived/project-reports-frontend-backend-review-2026-11-08-02.mmd](attachments/archived/project-reports-frontend-backend-review-2026-11-08-02.mmd) | [attachments/archived/project-reports-frontend-backend-review-2026-11-08-02.svg](attachments/archived/project-reports-frontend-backend-review-2026-11-08-02.svg) |
| project-reports-frontend-backend-review-2026-11-08-03 | [attachments/archived/project-reports-frontend-backend-review-2026-11-08-03.mmd](attachments/archived/project-reports-frontend-backend-review-2026-11-08-03.mmd) | [attachments/archived/project-reports-frontend-backend-review-2026-11-08-03.svg](attachments/archived/project-reports-frontend-backend-review-2026-11-08-03.svg) |
| database-config-integration-01 | [attachments/guides/database-config-integration-01.mmd](attachments/guides/database-config-integration-01.mmd) | [attachments/guides/database-config-integration-01.svg](attachments/guides/database-config-integration-01.svg) |
| database-config-integration-02 | [attachments/guides/database-config-integration-02.mmd](attachments/guides/database-config-integration-02.mmd) | [attachments/guides/database-config-integration-02.svg](attachments/guides/database-config-integration-02.svg) |
| database-config-integration-03 | [attachments/guides/database-config-integration-03.mmd](attachments/guides/database-config-integration-03.mmd) | [attachments/guides/database-config-integration-03.svg](attachments/guides/database-config-integration-03.svg) |
| deployment-01 | [attachments/guides/deployment-01.mmd](attachments/guides/deployment-01.mmd) | [attachments/guides/deployment-01.svg](attachments/guides/deployment-01.svg) |
| deployment-02 | [attachments/guides/deployment-02.mmd](attachments/guides/deployment-02.mmd) | [attachments/guides/deployment-02.svg](attachments/guides/deployment-02.svg) |
| 2026-11-29-frontend-template-driven-architecture-01 | [attachments/plans/2026-11-29-frontend-template-driven-architecture-01.mmd](attachments/plans/2026-11-29-frontend-template-driven-architecture-01.mmd) | [attachments/plans/2026-11-29-frontend-template-driven-architecture-01.svg](attachments/plans/2026-11-29-frontend-template-driven-architecture-01.svg) |
| 01-current-state | [attachments/reviews/01-current-state.mmd](attachments/reviews/01-current-state.mmd) | [attachments/reviews/01-current-state.svg](attachments/reviews/01-current-state.svg) |
| 02-target-arch | [attachments/reviews/02-target-arch.mmd](attachments/reviews/02-target-arch.mmd) | [attachments/reviews/02-target-arch.svg](attachments/reviews/02-target-arch.svg) |
| 03-interfaces-placement | [attachments/reviews/03-interfaces-placement.mmd](attachments/reviews/03-interfaces-placement.mmd) | [attachments/reviews/03-interfaces-placement.svg](attachments/reviews/03-interfaces-placement.svg) |
| 04-new-module-flow | [attachments/reviews/04-new-module-flow.mmd](attachments/reviews/04-new-module-flow.mmd) | [attachments/reviews/04-new-module-flow.svg](attachments/reviews/04-new-module-flow.svg) |
| 05-schema-render | [attachments/reviews/05-schema-render.mmd](attachments/reviews/05-schema-render.mmd) | [attachments/reviews/05-schema-render.svg](attachments/reviews/05-schema-render.svg) |
| 06-page-migration-tree | [attachments/reviews/06-page-migration-tree.mmd](attachments/reviews/06-page-migration-tree.mmd) | [attachments/reviews/06-page-migration-tree.svg](attachments/reviews/06-page-migration-tree.svg) |
| 07-perm-route-align | [attachments/reviews/07-perm-route-align.mmd](attachments/reviews/07-perm-route-align.mmd) | [attachments/reviews/07-perm-route-align.svg](attachments/reviews/07-perm-route-align.svg) |
| 08-wave-rollback | [attachments/reviews/08-wave-rollback.mmd](attachments/reviews/08-wave-rollback.mmd) | [attachments/reviews/08-wave-rollback.svg](attachments/reviews/08-wave-rollback.svg) |
| 09-contract-diff | [attachments/reviews/09-contract-diff.mmd](attachments/reviews/09-contract-diff.mmd) | [attachments/reviews/09-contract-diff.svg](attachments/reviews/09-contract-diff.svg) |
| 2026-11-29-frontend-template-driven-architecture-01 | [attachments/specs/2026-11-29-frontend-template-driven-architecture-01.mmd](attachments/specs/2026-11-29-frontend-template-driven-architecture-01.mmd) | [attachments/specs/2026-11-29-frontend-template-driven-architecture-01.svg](attachments/specs/2026-11-29-frontend-template-driven-architecture-01.svg) |
| 2026-11-29-frontend-template-driven-architecture-02 | [attachments/specs/2026-11-29-frontend-template-driven-architecture-02.mmd](attachments/specs/2026-11-29-frontend-template-driven-architecture-02.mmd) | [attachments/specs/2026-11-29-frontend-template-driven-architecture-02.svg](attachments/specs/2026-11-29-frontend-template-driven-architecture-02.svg) |
