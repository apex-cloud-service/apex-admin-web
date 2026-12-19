# 2026-12-19 低代码可视化设计器、运行期数据源与路由权限交付记录

> **任务**：FE-039（承接 FE-038，后端联动 BE-115）
> **执行**：Trae 当前会话（R0/执行）；独立 R5 待指派
> **基线**：前端 `dev @ 5df527e` + 本次整改工作区；后端 `dev @ fbcb3635` + 本次整改工作区
> **计划**：后端仓库 `docs/plans/2026-12-19-platform-tenant-ddd-lowcode-delivery-remediation-plan.md`

## 1. 改动范围

| 模块 | 文件 | 说明 |
| --- | --- | --- |
| Schema 契约 | `src/components/pro/schema.ts` | 新增 `PageDataSource`/`DataSourceOperation`；`dataSource` 纳入页面白名单解析；同源 `/api/`、`/admin-api/` 校验与 CRUD 方法约束，拒绝外部 URL/路径穿越/`javascript:`/`/internal/` |
| 运行期适配器 | `src/components/pro/lowcodeDataSource.ts` | `dataSource` → `PageApi`：分页参数映射、`list/records` 归一化、REST 缺省推导、`{id}` 占位替换、`toggleStatus` 仅显式配置时启用 |
| 渲染接入 | `src/components/pro/SchemaPage.vue`、`src/views/lowcode/render.vue` | 非预览且无显式 `api` 时自动构建数据源适配器；移除运行期固定 `preview`；解析失败保持错误态 |
| 设计器模型 | `src/views/lowcode/designer-model.ts` | 不可变 schema 操作：表单字段、页面列/搜索/表单/行操作/工具栏、必填/选项、dataSource 与操作配置；索引越界返回原 schema，新增 default/min/max/disabledOnEdit/accept/filterable/activeValue/inactiveValue 与状态映射增删改 |
| 设计器组件 | `src/views/lowcode/components/FieldPalette.vue`、`FieldPropertyPanel.vue` | 物料面板与字段属性面板抽为受控组件（`testidPrefix` 复用 `form-palette-*`/`page-palette-*`；字段 prop 非空且唯一校验），两个设计器共用 |
| 表单设计器 | `src/views/lowcode/form-designer/index.vue` | 物料面板添加字段、字段列表选择/上移/下移/删除、属性面板（prop/label/control/placeholder/defaultValue/required/options 及控件专属项）、实时预览；高级 JSON 保留双向同步 |
| 页面设计器 | `src/views/lowcode/page-designer/index.vue` | 列/搜索项/表单字段/行操作/工具栏/数据源可视化编辑与 Method 选择；实时预览与高级 JSON |
| 路由权限 | `src/router/permissionGuard.ts`、`src/router/index.ts`、`src/router/dynamic.ts`、`src/views/error/Forbidden.vue` | 低代码发布页（`meta.lowcodePage=true`）按 `perms` 逗号分隔任一命中放行，权限集为空 fail-closed；无权限跳转 `/403`；存量菜单路由暂不强制，避免历史权限码误拦 |
| 注册表 | `scripts/build/gen-view-registry.mjs` | 白名单登记 `error/Forbidden`（403 视图），通过 `check:registry` |

## 2. 测试与验证

| 项 | 结果 | 证据 |
| --- | --- | --- |
| 定向单测（低代码/路由/设计器 spec） | 通过（含新增 `lowcodeDataSource`、`designer-model`、`permissionGuard` 及设计器物料添加/属性修改/重复 prop/非法 dataSource 阻止保存用例） | `npx vitest run src/views/lowcode src/components/pro/__tests__/SchemaPage.spec.ts`（35 通过）、`src/views/lowcode/__tests__/designers.spec.ts`（17 通过） |
| 低代码 E2E | 9/9 通过（`--workers=2`；含可视化设计器保存、运行期按 dataSource 新增/编辑/删除、真实 mock 数据加载、权限 403） | `e2e/lowcode.spec.ts` |
| 类型检查/构建 | 通过 | `npx vue-tsc --noEmit`、`npm run build` |
| 注释/注册表检查 | 通过 | `npm run check:comments`、`npm run check:registry` |
| 全量单测/覆盖率 | 89 文件 / 794 用例全部通过（`numFailedTests=0`）；行覆盖 77.68%、语句 75.80%、函数 67.04%、分支 68.03% | `reports/unit/test-results.*`、`reports/coverage/coverage-summary.json` |
| 全量 E2E | 10 spec / 33 用例通过（`failures=0`、`errors=0`、`skipped=0`） | `reports/e2e/e2e-results.xml` |
| 治理脚本 | 全部 0 项问题：`verify-docs`、`check-doc-refs`、`check-doc-layout`、`check-diagram-assets`、`audit-frontend-rules`、`check-memory-sync --worktree`、`check-arch-baseline`（`--strict`） | `scripts/governance/*` 实跑输出 |

## 3. 未验证项与边界

- 真实后端全栈联调（经网关访问后端 17 个低代码端点、真实权限种子与租户数据）未在本轮执行；
- E2E 为接口层打桩，真实第三方/浏览器矩阵（Safari/Firefox）未覆盖；
- 性能/压测基线未重跑；
- 版本维持 `1.3.0`，未 bump/tag；未 push，未强制推送；
- 未修改 `MEMORY-CARD.md`、`docs/reference/ai-knowledge/**` 中已有未提交改动（由既有任务维护，待 R0 协调）。

## 4. 收口记录

- 全量单测：`npm run test:report` EXIT=0；`reports/unit/test-results.json` 为 `numTotalTestSuites=251`、`numTotalTests=794`、`numPassedTests=794`、`numFailedTests=0`、`success=true`（89 个测试文件：57 个 `.spec.ts` + 32 个 `.test.ts`）；覆盖率 `lines 77.68% (3248/4181)`、`statements 75.80% (3510/4630)`、`functions 67.04% (1074/1602)`、`branches 68.03% (1986/2919)`；
- 全量 E2E：`npm run test:e2e` EXIT=0；`reports/e2e/e2e-results.xml` 为 `tests=33 failures=0 skipped=0 errors=0`（10 个 e2e spec）；
- 构建与静态检查：`npm run build`、`npm run check:registry`、`npm run check:comments` 均通过；
- 治理脚本（全部 `--strict` EXIT=0，0 项问题）：`verify-docs.sh`、`check-doc-refs.sh`、`check-doc-layout.sh`、`check-diagram-assets.sh`、`audit-frontend-rules.sh`、`check-memory-sync.sh --worktree`、`check-arch-baseline.sh`；`__tests__/governance-selftest.sh` 33 通过 / 0 失败；
- 基线同步：`config/architecture-baseline.json` 页面总数 70→73（新增 `src/views/error/Forbidden.vue` 与设计器子组件 `FieldPalette.vue`/`FieldPropertyPanel.vue`），`testBaseline` 同步为 89 文件 / 794 用例 / 10 spec / 33 用例；
- 独立 R5：首轮 `REQUEST_CHANGES`（2 项必须修均在后端，已整改）→ 新的独立实例复验 `APPROVE_WITH_NITS`（必须修 0 项；前端建议项：`ai-knowledge/01-current-state.md` 旧快照属他人未提交改动，本轮未触碰；`SchemaPage` 组件级 dataSource 用例由 E2E 覆盖），见 [评审记录](../reviews/2026-12-19-delivery-and-lowcode-review.md) §4。

## 5. 回滚方式

- 代码按提交批次 `git revert <commit>`；无数据库迁移变更；
- 设计器保留高级 JSON，回滚后原 `schemaJson` 仍兼容；
- 数据源配置仅存于既有 `schema_json`，回滚前端读取不影响已发布页面数据。
