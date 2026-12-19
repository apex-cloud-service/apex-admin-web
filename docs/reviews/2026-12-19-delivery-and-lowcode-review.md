# 2026-12-19 前端低代码平台与交付规范评审

> **评审日期**：2026-12-19
> **评审对象**：`apex-admin-web`（`dev`，基线 `5df527e` + 本次整改工作区）
> **整改计划**：后端仓库 `docs/plans/2026-12-19-platform-tenant-ddd-lowcode-delivery-remediation-plan.md`
> **交付记录**：[2026-12-19-lowcode-visual-designer-delivery.md](../records/2026-12-19-lowcode-visual-designer-delivery.md)

## 1. 评估结论

| 能力 | 评审前 | 整改后 |
| --- | --- | --- |
| 低代码可视化设计器 | 仅 `schemaJson` 文本框 + 预览，无物料/属性/排序 | 表单设计器：物料面板添加字段、字段列表上移/下移/删除、属性面板（prop/label/control/placeholder/defaultValue/required/options 及控件专属项）与实时预览；页面设计器：列/搜索/表单/行操作/工具栏/数据源可视化编辑；物料与属性面板抽为 `FieldPalette.vue`/`FieldPropertyPanel.vue` 受控组件（字段名非空且唯一校验）；高级 JSON 保留 |
| 运行期数据源 | `SchemaPage` 始终 `api={}`，`render.vue` 固定 `preview` 只读 | `SchemaPage` 非预览且无显式 `api` 时按 `schema.dataSource` 构建 `lowcodeDataSource` 适配器；`render.vue` 移除固定预览；支持分页参数映射、`records/list` 归一化、同源白名单与 `{id}` 占位 |
| 路由权限 | 仅菜单可见性，直达 URL 可越过 | `meta.lowcodePage=true` 且声明 `perms` 时按权限码任一命中放行；权限集为空 fail-closed；无权限跳转 403（`error/Forbidden.vue`） |
| 交付文档与报告 | 交付文档停在 2026-12-04/05、65 页面/610 用例 | 同步当前页面/测试/API 计数、测试报告与低代码能力，未验证项如实登记 |

## 2. 主要改动

- `src/components/pro/schema.ts`：新增 `PageDataSource`/`DataSourceOperation`，页面 Schema 白名单允许并解析 `dataSource`；
- `src/components/pro/lowcodeDataSource.ts`：新增运行期 API 适配器；
- `src/components/pro/SchemaPage.vue`、`src/views/lowcode/render.vue`：运行期自动数据源加载；
- `src/views/lowcode/designer-model.ts`、`src/views/lowcode/form-designer/index.vue`、`src/views/lowcode/page-designer/index.vue`：可视化设计器与 dataSource 编辑；
- `src/views/lowcode/components/FieldPalette.vue`、`FieldPropertyPanel.vue`：物料面板与字段属性面板抽为受控组件（`testidPrefix` 复用 `form-palette-*`/`page-palette-*`；字段名非空唯一校验；控件专属属性 default/min/max/accept/filterable/activeValue/inactiveValue/disabledOnEdit）；
- `src/router/permissionGuard.ts`、`src/router/index.ts`、`src/views/error/Forbidden.vue`：低代码路由权限与 403；
- 测试：新增 `lowcodeDataSource.spec.ts`、`designer-model.spec.ts`、`permissionGuard.spec.ts`，扩充 Schema/设计器/渲染/dynamic/E2E 用例（设计器新增物料添加、属性修改、重复 prop、非法 dataSource 阻止保存；E2E 新增运行期 CRUD）。

## 3. 验证与未验证

- 单元/组件：`npx vitest run` 89 文件 / 794 用例全部通过；覆盖率行 77.68%、语句 75.80%、函数 67.04%、分支 68.03%（`reports/coverage/coverage-summary.json`）；
- E2E：`npm run test:e2e` 10 spec / 33 用例通过（含低代码设计器保存、运行期 dataSource CRUD、403 权限）；
- 构建与静态检查：`npm run build`、`npm run check:registry`（73 视图）、`npm run check:comments` 通过；
- 治理脚本 `--strict` 全部退出 0（`verify-docs`/`check-doc-refs`/`check-doc-layout`/`check-diagram-assets`/`audit-frontend-rules`/`check-memory-sync --worktree`/`check-arch-baseline`）；
- 未验证：真实后端全栈联调、浏览器矩阵（Safari/Firefox）、性能/压测基线重跑（可变项）；
- 版本维持 `1.3.0`，未 bump/tag；独立 R5 复核结论见 §4。

## 4. 独立复核

两个独立上下文子代理对前后端两仓只读复核：首轮 `REQUEST_CHANGES`（2 项必须修均在后端：DDD 守卫子域识别、后端交付文档实质增补），复验 `APPROVE_WITH_NITS`（必须修 0 项，见后端仓 `docs/reviews/2026-12-19-platform-tenant-ddd-lowcode-delivery-review.md` §5）。前端无必须修项，保留建议：

- 前端 `docs/reference/ai-knowledge/01-current-state.md` 仍为旧快照（70 页/86 测试/29 E2E），该文件属既有未提交改动、由其他任务维护，本轮按纪律未触碰，待 R0 协调同步；
- `SchemaPage.spec.ts` 未覆盖“非预览 + dataSource 真实请求”的组件级用例，该路径由 `e2e/lowcode.spec.ts` 的运行期 CRUD 用例覆盖，登记为后续补强项。
