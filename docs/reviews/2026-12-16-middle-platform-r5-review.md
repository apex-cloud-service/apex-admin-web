# 独立 R5 复核记录：前端中台/DDD 模板化重构（2026-12-16）

> **复核对象**：前端仓 `apex-admin-web`（`dev @ 23c34b333e23fa2a329aa46102316e2ab63adbe7` 未提交工作区，快照 2026-12-16 13:00）。
> **复核方式**：按 `docs/specs/ai-agents/r5-reviewer.md`，由未参与执行的独立子代理只读复核；执行体仅转录结论并整改。
> **R5 结论：REQUEST_CHANGES**（必须修 9 项、建议修 5 项；详见下）。

## 1. R5 通过项（摘要）

- 红线 0 命中：无越权 Axios、无会话键直读、无 `ts-ignore`、全部 `.vue` 为 `<script setup lang="ts">`、迁移页均登记 `VIEW_REGISTRY`（51 项/65 视图）。
- 治理六脚本 `--strict` 均 exit 0；`vue-tsc --noEmit` exit 0；`gen-schema-sample --check` exit 0；`vitest run` 80 文件/715 用例；`playwright test` 9 spec/24 用例；三个 selftest 10/7/8 通过。
- 工具私有目录计划缓存均为指针文件（≤10 行，正文在 docs/）；无产物混入（除已跟踪的 `reports/e2e/e2e-results.xml`）。

## 2. R5 必须修项与整改（执行体修订，已复验 APPROVE_WITH_NITS）

| # | R5 必须修项 | 整改（执行体） |
| --- | --- | --- |
| 1 | `views/data/document/index.vue` 声明 `toggleStatus` 行操作但 `onRowAction` 无处理分支（点击无效） | 补 `handleToggleStatus`：二次确认 → `updateDocumentStatus`（1↔2，草稿 0→1）→ `proPageRef.fetchList()`；删除死适配器 `api.toggleStatus`；`document-migration.spec.ts` 改为真实调用断言（status 1→2 / 2→1 / 0→1） |
| 2 | 文档编辑弹窗丢 `tags` 表单字段 | `schema.ts` 新增 `FieldControl 'tags'` + `ProForm` 多选可创建分支 + 文档表单补 `tags` 字段；`useCrudPage.openEdit` 对 tags 数组复制 |
| 3 | 编辑未先拉详情回填（列表 DTO 缺 `content`） | `PageSchema.loadDetail` 钩子 + `openEdit` 异步详情回填（失败回退行数据）；文档页 `loadDetail: getDocumentDetail`；测试断言 `loadDetail` 调 `getDocumentDetail` |
| 4 | 新建默认值退化（document status 1→0、device-rule enabled true→false） | `FormField.defaultValue` 支持（`blankForm` 优先使用，含数组 structuredClone）；文档 status `defaultValue: 1`、规则 enabled `defaultValue: true` |
| 5 | `defaultPageSize` 首次翻页被 `Pagination` 内部 20 覆盖 | `Pagination` 新增 `initialPageSize` prop（缺省 20，watch 同步），`ProPage` 传 `:initial-page-size="pageSize"` |
| 6 | `check-arch-baseline.sh` 四层校验条件恒真 | 改为对 `<pkg>/<layer>`、`<pkg>/connector/<layer>`、`<pkg>/device/<layer>` 三处真实 `-d` 判断 |
| 7 | 基线 `pagesLines`/`indexInterfaces` 与实测不符；`adr002InterfacesUnified` 与开关声明矛盾 | `pagesLines` 24949、`indexInterfaces` 23（附注 export type 17 行）；`adr002InterfacesUnified` 改为「开关已真实化（四域 effective=true）」 |
| 8 | 交付记录 §1「零改动」过时；`docs/tasks/README.md` 引不存在的评审文件 | §1 零改动句加「§1 首轮状态，后续 W3/W4/W5 已改」注记；`docs/tasks/README.md` 改指向已落盘的独立 R5 评审记录；新增本文件 |
| 9 | 台账 #193 表格竖线未转义；三个名义测试 | 台账 #193 的 `APPROVED\|REJECTED` / `APPROVE\|REJECT` 转义；`document-migration`/`device-rule`/`types-reexport` 的名义断言改为真实行为断言（见 #1/#4） |

## 3. 建议修采纳情况

| 建议 | 处理 |
| --- | --- |
| 图表数量 39 对 → 48 对（docs/README、MEMORY-CARD、01-current-state 等） | 已更新（见 §4） |
| `scripts/governance/README.md` 宣称 verify-docs 第 11 项、根下 48 对 | 已改为准确表述：verify-docs 未调用 check-arch-baseline（由 CI `arch-baseline` job 单独执行）；图表 48 对 |
| `reports/e2e/e2e-results.xml` 与源码分提交 | 交付说明中单列（已跟踪白名单产物，运行 E2E 后刷新） |
| `tenant-lifecycle.schema.ts` 过时注释；文件末尾换行与尾空格 | 已更新注释；补 `ProTable.vue`/`e2e/pro-page.spec.ts`/`docs/diagrams/README.md` 末尾换行；selftest 尾空格清理 |
| `types/index.ts` 未再导出 `./workflow` | 保持现状（workflow 类型由 `@/types/workflow` 导入，HEAD 也未经 `@/types` 导出；零丢失已由 `types-reexport.spec.ts` 编译期断言覆盖），在交付记录注明 |

## 4. 治理文档数字同步（已执行）

- `docs/diagrams/README.md` 根下 48 对（43 现行 + 5 历史证据）、`_legacy/` 22 对；
- `docs/README.md`、`MEMORY-CARD.md`、`docs/reference/ai-knowledge/01-current-state.md` 同步为 48 对；
- `scripts/governance/README.md` 删除不存在的 verify-docs 第 11 项，改为「架构基线由 CI `arch-baseline` job 单独运行」。

## 4.5 任务卡登记（执行体按业主 2026-12-16 授权代登，待主控追认）

- 前端 `docs/tasks/project-tasks.md` 活跃表新增 **FE-037**（状态「待复核」，R0/执行 ZCode 业主直派 + 独立 R5 首轮 REQUEST_CHANGES → 整改 → 复验 APPROVE_WITH_NITS）+ `### FE-037 执行租约`。
- 后端 `apex-scaffold/docs/tasks/project-tasks.md` 活跃表新增 **BE-112**（同上，链接 W1/W2 记录与 R5 复核）。

## 4.6 任务卡关闭（2026-12-16 续，业主直派代登并确认关闭）

- 依据本节复验结论 **APPROVE_WITH_NITS**（无必须修项，NITS 已处理），按业主 2026-12-16 授权及 FE-026/FE-036 先例，将 **FE-037**（前端）与 **BE-112**（后端）由「待复核」置为「已完成」；执行体不自审自放。**业主 2026-12-16 在本会话确认关闭（追认）**，主控复核可调整。
- 任务大盘 `docs/tasks/project-tasks.md` 的 FE-037 行与租约节已同步；后端同名文件同步 BE-112。

## 5. 复验命令（整改后执行）

| 命令 | 结果 |
| --- | --- |
| `npx vue-tsc --noEmit` | exit 0 |
| `npx vitest run` | 80 文件 / 720 用例通过（新增 toggleStatus 行为、tags/默认值/loadDetail、initialPageSize 断言） |
| `node scripts/build/gen-schema-sample.mjs --check` | exit 0 |
| `npm run check:registry` | 51 项 / 65 视图 |
| 治理六脚本 `--strict` | 全部 exit 0（2026-12-16） |
| `npx playwright test` | 9 spec / 24 用例通过（43.6s） |

> **复验结论（独立 R5 绑定整改后快照 2026-12-16 14:45–14:50）：APPROVE_WITH_NITS，无必须修项**；6 项非阻断 NITS 已处理（tags defaultValue/blankForm case、pagesLines 复测、本记录与 MEMORY-CARD 计数、tasks README 文案）。
