# 低代码平台前端设计器与运行时渲染规格（FE-038）

- 关联任务：FE-038（P1，前端）；后端 BE-114（`docs/plans/2026-12-18-lowcode-platform-gap-closure.md` 后端仓）
- 方案来源：后端仓 `apex-scaffold/docs/plans/2026-12-18-lowcode-platform-gap-closure.md` §2.2 前端设计
- 状态：已实施并关闭（2026-12-19 R0 关闭；独立 R5 `APPROVE_WITH_NITS`，0 必须修 + 5 建议修已采纳）
- 约束：后端低代码元数据归入 `apex-system` 四层；前端自研扩建 `ProPage`/`SchemaPage`（不引入 `@form-create`）；不新增图表（SVG 271 / MMD 92 基线不变）；不改认证/租户/令牌语义；不改 `vite.config.ts` 分包与图标策略。

## 1. 背景

后端 BE-114 已在 `/admin-api/v1/lowcode` 提供表单 Schema 与页面 Schema 的运行期元数据能力（17 个端点、统一 `Result<T>`、权限码 `lowcode:form:*` / `lowcode:page:*`、V94 菜单种子 7225–7229）。前端需补齐「元数据管理 + 表单/页面设计器 + 已发布页面运行时渲染」的最小闭环，让低代码平台从仅有渲染器脚手架变为可在页面中操作的管理与预览链路。

## 2. 目标

1. 列表管理：表单与页面 Schema 的增删改查、发布/下线、进设计器。
2. 设计器：左列编辑 `schemaJson` 文本、右列 `ProPage` 实时预览与白名单校验错误提示；可选择已有记录并保存/发布。
3. 运行时渲染：按已发布页面清单动态注册路由（`buildDynamicRoutes`），在 `render.vue` 只读渲染；`SchemaPage` 封装 `schemaJson` + 可选 `api` 的 `ProPage` 渲染。
4. 契约对齐：前端 `deserializeFormSchema`/`deserializePageSchema` 白名单与后端 `SchemaJsonValidator` 的顶层键、Field control、Search control、RowAction visibleWhen、StatusMap value 类型、错误文案一致。
5. 测试与基线：新增 API/反序列化/组件/视图/路由/权限单测与 `e2e/lowcode.spec.ts`，更新 `config/architecture-baseline.json` 并保持治理脚本 `--strict` 全绿。
6. 报告治理：`test:report` 生成的 JUnit 报告不再因 Vue warn 的控制台块膨胀（归一化剔除 `<system-out>`/`<system-err>`）。

## 3. 影响面

| 范围 | 路径 | 说明 |
| --- | --- | --- |
| Schema 解析 | `src/components/pro/schema.ts` | 新增 `FormSchemaJson`/`RowActionItemJson`/`RowActionJson`/`PageSchemaJson`、`deserializeFormSchema`、`deserializePageSchema`；白名单解析对齐后端校验器 |
| API | `src/api/lowcode.ts` | 新增 17 个函数与类型（表单/页面 CRUD、发布/下线、已发布清单、按 code 读取） |
| 渲染组件 | `src/components/pro/SchemaPage.vue` | props `schemaJson`（必填）、`api?`、`toolbar?`、`preview`（默认 false）；`renderVersion` 随 `schemaJson/api` 递增并以 `:key` 重挂 `ProPage`；错误态 `data-testid="schema-page-error"` |
| 视图 | `src/views/lowcode/{form,page,form-designer,page-designer,render}.vue` | 列表页走 `ProPage`（权限 `lowcode:form:*` / `lowcode:page:*`）；设计器左 schema 文本右预览；`render.vue` 只读预览，`pageCode` 优先 `route.meta.pageCode` 其次 `route.query.code` |
| 路由 | `src/router/dynamic.ts` | 新增 `toPublishedPageRoutes(pages, existingPaths)`，路径补前导 `/`、name `lowcode-page-${code}`、component 指向 `render.vue`、meta `{title,icon,perms,pageCode,hidden:false}`；`buildDynamicRoutes` 以 `listPublishedPages()` 结果注册（失败/非数组兜底 `[]`） |
| 权限常量 | `src/constants/permissions.ts` | 新增 lowcode 10 个权限码 |
| 生成器/类型 | `scripts/build/gen-view-registry.mjs`、`components.d.ts` | allowlist 加入 `lowcode/render`；`SchemaPage` 自动注册 |
| 报告归一化 | `scripts/ci/quality/normalize-test-report.mjs`、`scripts/ci/quality/README.md` | 归一化剔除 JUnit `<system-out>`/`<system-err>`，修复 11.6MB 膨胀 |
| 架构基线 | `config/architecture-baseline.json` | 迁移脚本 94/7、页面 70、渲染器含 `SchemaPage.vue`、消费页 11、视图注册 55、单测 86/776、E2E 10/29 |
| 测试 | `src/api/lowcode.test.ts`、`src/components/pro/__tests__/{SchemaPage,schema-deserialize}.spec.ts`、`src/views/lowcode/__tests__/{lowcode-lists,render,designers}.spec.ts`、`src/router/__tests__/dynamic.spec.ts`、`src/constants/__tests__/permissions.spec.ts`、`e2e/lowcode.spec.ts` | 新增/扩展 |
| 报告产物 | `reports/unit/test-results.{xml,json}`、`reports/coverage/coverage-summary.json`、`reports/e2e/e2e-results.xml` | 重新生成 |

### 3.1 运行期边界（如实标注）

- `deserializePageSchema` 产出 `api: {}` 占位；`useCrudPage` 的 `isPaginated = computed(() => paginated && typeof schema.api.page === 'function')`。低代码页面以**元数据管理 + 只读预览为主**，真实数据源适配器（把页面 Schema 的 API 占位绑定到实际后端接口）待后续接入；本轮不编造数据源契约。
- `render.vue` 依赖后端返回的 `PublishedPageDTO{code,name,routePath,icon,perms}`（`routePath` 可选）；后端未返回时按默认路径规则补前导 `/`。
- 权限码依赖 V94 菜单/权限种子与登录用户授权；E2E 通过在 `mockBackend` 之后覆盖 `/api/v1/auth/permissions/my` 返回 `lowcode:form:*`/`lowcode:page:*` 权限码验证（`hasPermission` 仅空列表 fail-open）。

## 4. 兼容性

- 不修改既有 API 函数签名与响应处理；不引入第三方低代码引擎依赖。
- 不改认证/租户/令牌刷新语义，不改 `vite.config.ts` 与图标策略（FE-030 范围）。
- 动态路由仅在 `listPublishedPages()` 返回数组时追加；请求失败/空值时不阻断原有菜单路由（`dynamic.spec.ts` 新增用例覆盖）。
- 后端契约以 `LowCodeRouter` 17 端点为唯一来源；前端类型与函数一一对应。

## 5. 回滚方案

- 功能回滚：`git revert df49974`（前端功能提交），不影响既有业务页面。
- 文档回滚：`git revert <本轮文档提交>`（见执行记录 §7 回填）。
- 后端回滚：后端仓 `git revert 993e1c3a`（BE-114 功能）与 `git revert 058351ec`（文档），两仓均未 push。
- 回滚后需重新执行 `npm run test:report`、`npm run build`、`npm run test:e2e` 与治理脚本，确认基线计数回到回滚前状态（`config/architecture-baseline.json` 随功能提交一并回退）。

## 6. 验收标准

- 单测：`npm run test:report` 全部通过（本轮 86 文件 / 776 用例，0 失败/0 错误），XML 归一化后无 `<system-out>`/`<system-err>` 且可解析。
- 构建：`npm run build`（`vue-tsc --noEmit && vite build`）exit 0。
- E2E：`npm run test:e2e` 全量通过（本轮 10 spec / 29 用例，含 `e2e/lowcode.spec.ts` 5 例）。
- 治理：`npm run check:registry`、`npm run check:comments`、`bash scripts/governance/verify-docs.sh --strict`、`check-doc-refs.sh --strict`、`check-doc-layout.sh`、`check-arch-baseline.sh --strict`、`check-diagram-assets.sh`、`audit-frontend-rules.sh --strict` 全部 exit 0。
- 独立 R5 复核 `APPROVE_WITH_NITS`（0 必须修）且建议修已采纳；R0 已于 2026-12-19 置「已完成」。
