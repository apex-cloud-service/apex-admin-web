# 低代码平台前端设计器与运行时渲染交付记录（FE-038）

> **性质**：执行留痕 + 测试报告。
> **任务卡**：FE-038（登记于 `docs/tasks/project-tasks.md`；现状态「已完成（2026-12-19 R0 关闭）」）。
> **规格**：[2026-12-18-lowcode-designer-and-renderer.md](../specs/2026-12-18-lowcode-designer-and-renderer.md)
> **方案来源**：后端仓 `apex-scaffold/docs/plans/2026-12-18-lowcode-platform-gap-closure.md`（已批准，后端 BE-114 已提交）
> **独立 R5**：由未参与执行的独立子代理复核，结论 **APPROVE_WITH_NITS**（0 必须修 + 5 建议修，建议修已全部采纳，见 [R5 复核记录](../reviews/2026-12-18-lowcode-designer-and-renderer-r5-review.md)）；R0 已于 2026-12-19 关闭（置「已完成」，全局集成租约释放，见 §9）。
> **提交**：功能 `df49974`（`feat(lowcode): 低代码平台前端元数据管理/设计器/运行时渲染（FE-038）`）；文档提交见 §7；两仓均未 push。

---

## 1. 范围

在既有 `ProPage` / 渲染器架构内补齐低代码平台前端闭环，对接后端 BE-114 的 `/admin-api/v1/lowcode` 17 个端点：

- Schema 白名单反序列化（表单 / 页面），与后端 `SchemaJsonValidator` 的结构与错误口径对齐。
- 低代码 API 客户端 `src/api/lowcode.ts`（17 个函数与类型）。
- `SchemaPage.vue` 渲染封装与 5 个视图（表单列表、页面列表、表单设计器、页面设计器、已发布页面渲染）。
- `router/dynamic.ts` 注册已发布页面动态路由。
- 权限常量、视图注册 allowlist、架构基线、单测/E2E、报告归一化。

明确未做：不引入 `@form-create` 等第三方低代码引擎；不新增图表（SVG 271 / MMD 92 基线不变）；不改认证/租户/令牌语义；不改 `vite.config.ts` 分包与图标策略；不接入真实数据源适配器（`deserializePageSchema` 产出 `api: {}` 占位，低代码页面以元数据管理 + 只读预览为主，见规格 §3.1）；不改后端契约与迁移。

## 2. 改动清单

### 2.1 功能与测试（提交 `df49974`）

| 类别 | 路径 | 改动 |
| --- | --- | --- |
| Schema | `src/components/pro/schema.ts` | 新增 `FormSchemaJson`、`RowActionItemJson`、`RowActionJson`、`PageSchemaJson`、`deserializeFormSchema`、`deserializePageSchema`；白名单校验顶层键、Field control、Search control、RowAction `visibleWhen`、StatusMap `value` 类型；非法输入抛 `schema 校验失败：<path> ...` 或 `<kind> schema 校验失败：schemaJson ...` |
| API | `src/api/lowcode.ts` | 表单：列表/创建/按 code/详情/更新/删除/发布/下线；页面：列表/创建/已发布清单/按 code/详情/更新/删除/发布/下线；共 17 函数，统一走既有 `get/post/put/del` 与 `Result<T>` |
| 组件 | `src/components/pro/SchemaPage.vue` | props `schemaJson`（必填）、`api?`、`toolbar?`、`preview`（默认 false）；`parsed` computed 调 `deserializePageSchema` 并挂 `schema.api = props.api ?? {}`；`renderVersion` 随 `[schemaJson, api]` 递增并以 `:key` 重挂 `ProPage`；解析失败渲染 `data-testid="schema-page-error"` |
| 视图 | `src/views/lowcode/form/index.vue`、`page/index.vue` | `ProPage` 列表；表单权限 `lowcode:form:{read,create,update,delete,publish}`、页面 `lowcode:page:{...}`；操作含设计器跳转、发布/下线（`ElMessage.success` + `fetchList`） |
| 视图 | `src/views/lowcode/form-designer/index.vue`、`page-designer/index.vue` | `el-page-header`；选择已有记录；左列编辑 `schemaJson`（`data-testid="form-designer-schema"`）、右列 `ProPage` 实时预览或 `data-testid="form-designer-parse-error"`「Schema 校验失败」；保存/发布（保存成功提示「表单已保存」） |
| 视图 | `src/views/lowcode/render.vue` | `pageCode` 取 `route.meta.pageCode` 优先、其次 `route.query.code`；`getPageSchemaByCode` 加载；分支 `lowcode-render-missing` / `lowcode-render-loading` / `lowcode-render-error` / `<SchemaPage :key="pageCode" :schema-json="schemaJson" preview />` |
| 路由 | `src/router/dynamic.ts` | 新增 `toPublishedPageRoutes(pages, existingPaths)`：路径补前导 `/`、name `lowcode-page-${code}`、component 指向 `render.vue`、meta `{title,icon,perms,pageCode,hidden:false}`；`buildDynamicRoutes` 调 `listPublishedPages()`（非数组/抛错兜底 `[]`，不阻断菜单路由） |
| 权限 | `src/constants/permissions.ts` | lowcode 域 10 个权限码 |
| 生成器/类型 | `scripts/build/gen-view-registry.mjs`、`components.d.ts` | allowlist 增 `lowcode/render`；`SchemaPage` 自动注册 |
| 报告归一化 | `scripts/ci/quality/normalize-test-report.mjs`、`scripts/ci/quality/README.md` | `normalizeJunit` 剔除 `<system-out>`/`<system-err>`；单元测试 XML 由 11,692,329 字节降至 171,066 字节 |
| 基线 | `config/architecture-baseline.json` | `testBaseline`：`testFiles=86`、`testCases=776`、`e2eSpecs=10`、`e2eCases=29`、`baselineDate=2026-12-18`；`migrationScripts` 92→94、6→7；`pagesTotal` 65→70；`pagesLines` 24985→26041；`viewRegistryEntries` 51→55；`schemaRenderer.files` 增 `SchemaPage.vue`；`consumers` 增两个列表页、`consumerCount` 9→11 |
| 单测 | `src/api/lowcode.test.ts`、`src/components/pro/__tests__/schema-deserialize.spec.ts`、`SchemaPage.spec.ts`、`src/views/lowcode/__tests__/{lowcode-lists,render,designers}.spec.ts`、`src/router/__tests__/dynamic.spec.ts`、`src/constants/__tests__/permissions.spec.ts` | 新增/扩展（共 86 文件 / 776 用例） |
| E2E | `e2e/lowcode.spec.ts` | 5 例：表单管理 2、表单设计器 1、已发布页面渲染 2；在 `mockBackend` 之后覆盖 `/api/v1/auth/permissions/my` 返回含 `lowcode:form:*`/`lowcode:page:*` 权限码 |
| 报告 | `reports/unit/test-results.{xml,json}`、`reports/coverage/coverage-summary.json`、`reports/e2e/e2e-results.xml` | 重新生成 |

### 2.2 文档与治理（本批次）

| 文件 | 改动 |
| --- | --- |
| `docs/specs/2026-12-18-lowcode-designer-and-renderer.md` | 新增规格（背景/目标/影响面/兼容性/回滚/验收） |
| `docs/records/2026-12-18-lowcode-designer-delivery.md` | 本记录 |
| `docs/tasks/project-tasks.md` | 登记 FE-038（状态「待复核」，注明独立 R5 待指派） |
| `docs/README.md`、`docs/specs/README.md`、`docs/records/README.md` | 新增条目登记 |
| `docs/reference/ai-knowledge/04-change-memory.md` | 功能条目 #218（已随 `df49974` 提交）；文档条目 #219（本批次） |

## 3. 验证证据

### 3.1 单元测试与覆盖率

命令（前端仓根）：

```bash
npm run test:report
```

结果：`vitest run --coverage` 全部通过，**86 个测试文件 / 776 用例，0 失败 / 0 错误**；`reports/unit/test-results.xml` 归一化后 171,066 字节，不含 `<system-out>`/`<system-err>`，XML 可解析，根 `testsuites` 属性 `tests="776" failures="0" errors="0"`；`reports/unit/test-results.json` 计数一致。覆盖率（`reports/coverage/coverage-summary.json` total）：lines 80.25%、statements 78.84%、functions 70.88%、branches 71.82%。

### 3.2 类型检查与构建

```bash
npm run build
```

结果：`vue-tsc --noEmit && vite build` 退出 0。（中途曾修 3 处 TS 错误：`schema-deserialize.spec.ts` 的 `formCode` 断言类型、`schema.ts` 未使用的 `optionalArray`、`dynamic.ts` 的 `routePath` 可选性。）

### 3.3 E2E

```bash
npm run test:e2e
```

结果：Playwright 全量 **10 spec / 29 用例通过**（`reports/e2e/e2e-results.xml` 根属性 `tests="29" failures="0" errors="0" skipped="0"`），含 `e2e/lowcode.spec.ts` 5 例。说明：`e2e/lowcode.spec.ts` 首轮曾出现 2 例失败（疑似 Vite 冷启动预构建触发整页 reload），重试后通过；随后 3 轮 5/5 通过、全量 29/29 通过，未改用例、未删除断言。该首轮 flaky 记录保留在此，未掩盖。

### 3.4 治理脚本

| 命令 | 结果 |
| --- | --- |
| `npm run check:registry`（`gen-view-registry.mjs --strict`） | 退出 0 |
| `npm run check:comments` | 退出 0 |
| `bash scripts/governance/verify-docs.sh --strict` | 退出 0 |
| `bash scripts/governance/check-doc-refs.sh --strict` | 退出 0 |
| `bash scripts/governance/check-doc-layout.sh` | 退出 0 |
| `bash scripts/governance/check-arch-baseline.sh --strict` | 退出 0 |
| `bash scripts/governance/check-diagram-assets.sh` | 退出 0 |
| `bash scripts/governance/audit-frontend-rules.sh --strict` | 退出 0 |
| `bash scripts/governance/check-memory-sync.sh --worktree --strict` | 退出 0（功能条目 #218 已校验） |

文档批次提交前将重新执行 `verify-docs.sh --strict`、`check-doc-layout.sh`、`check-doc-refs.sh --strict`、`check-memory-sync.sh --strict --worktree`。

## 4. 影响面

- 新增 5 个视图 + `SchemaPage.vue` + `src/api/lowcode.ts`；`components.d.ts` 因 `SchemaPage` 自动注册新增条目。
- `router/dynamic.ts` 的 `buildDynamicRoutes` 新增已发布页面拉取；请求失败/空值兜底 `[]`，不阻断菜单路由（单测覆盖）。
- `config/architecture-baseline.json` 计数同步变化；`scripts/ci/quality/normalize-test-report.mjs` 变更影响后续所有 `test:report` 产物（仅去除控制台日志块，不改变用例计数与失败判定）。
- 不改认证/租户/令牌刷新、不改 `vite.config.ts`、不改后端契约与迁移。
- 未纳入本次提交（他人未提交改动，保留工作区）：`MEMORY-CARD.md`、`docs/reference/ai-knowledge/01-current-state.md`。

## 5. 未验证项（如实标注，不宣称已通过）

1. **真实后端联调**：`e2e/lowcode.spec.ts` 使用前端拦截 mock，未对接 `apex-scaffold` 真实服务与网关；真实登录、租户隔离、V94 菜单/权限种子下发后的页面可见性未实测。
2. **独立 R5 复核**：独立 R5 已出 `APPROVE_WITH_NITS`（0 必须修 + 5 建议修已采纳，见 §8）；R0 已于 2026-12-19 关闭（见 §9）。
3. **真实数据源适配器**：低代码页面仅元数据管理与只读预览；`deserializePageSchema` 的 `api: {}` 占位未绑定真实后端接口，运行期数据加载/分页行为未验证。
4. **发布/下线 API 的真实响应**：前端仅按统一 `Result<T>` 与成功提示断言；后端权限不足、编码重复、Schema 校验失败等错误码在真实链路上的前端提示未逐项验证。
5. **浏览器矩阵**：E2E 仅 Chromium（Playwright 配置默认），未验证 Safari/Firefox。

## 6. 已知问题与修复记录

1. **单元测试报告膨胀**：`npm run test:report` 后 `reports/unit/test-results.xml` 从 147,173 字节涨至 11,692,329 字节，全部来自 `<system-err>` 中 2680 条 `[Vue warn]`；`--silent` 无法抑制。修复：在 `scripts/ci/quality/normalize-test-report.mjs` 的 `normalizeJunit` 中剔除 `<system-out>`/`<system-err>` 块并更新 `scripts/ci/quality/README.md`；重跑后报告 171,066 字节，XML 可解析，JSON 计数不变。
2. **`vue-tsc` 3 处类型错误**：见 §3.2 说明，均已修复后重建通过。
3. **E2E 首轮 flaky**：见 §3.3 说明；未改用例。
4. **权限 mock 导致操作不可见**：`hasPermission` 仅在权限列表为空时 fail-open；E2E 需在 `mockBackend` 之后覆盖 `/api/v1/auth/permissions/my` 返回 lowcode 权限码（Playwright 后注册 route 优先），已在 `e2e/lowcode.spec.ts` 落地。

## 7. 回滚方式

- 功能回滚：`git revert df49974`（`feat(lowcode)` 提交；含 `reports/` 与基线同步回退）。
- 文档回滚：对 FE-038 文档批次提交执行 `git revert <文档提交哈希>`（对应提交主题 `docs(lowcode): FE-038 低代码平台前端规格、交付记录、任务盘与索引`，可用 `git log -- docs/records/2026-12-18-lowcode-designer-delivery.md` 定位；不写入自身哈希以避免自引用）。
- 后端回滚（如需联动）：后端仓 `git revert 993e1c3a`（BE-114 功能）与 `git revert 058351ec`（BE-114 文档）。
- 两仓均未 push；回滚后需重新执行 `npm run test:report`、`npm run build`、`npm run test:e2e` 与治理脚本，确认基线回到回滚前状态。

## 8. R5 复核整改与复验证据

> 独立 R5 结论 **APPROVE_WITH_NITS**（0 必须修 + 5 建议修）。5 项建议修均已采纳，改动在工作区（未 push）；对应条目见台账 #220。

| # | 改动 | 文件 |
| --- | --- | --- |
| 1 | 标量数组校验允许元素为 `null`，与后端 `SchemaJsonValidator.requireScalar` 对齐 | `src/components/pro/schema.ts` |
| 2 | 报告归一化输出统一单一末尾换行 | `scripts/ci/quality/normalize-test-report.mjs` |
| 3 | 对接后端 BE-114 乐观锁：DTO 增 `lockVersion?`，请求增 `version?`；设计器保存编辑态回传 `version: currentLockVersion`，列表页由行 `lockVersion` 映射回传 | `src/api/lowcode.ts`、`src/views/lowcode/{form,page,form-designer,page-designer}/index.vue` |
| 4 | 设计器单测期望 payload 增 `version`（表单 3 / 页面 2） | `src/views/lowcode/__tests__/designers.spec.ts` |
| 5 | 任务盘补全局集成租约 `WAITING` 与 R5 状态；新增 R5 复核记录并登记 README | `docs/tasks/project-tasks.md`、`docs/reviews/2026-12-18-lowcode-designer-and-renderer-r5-review.md`、`docs/{README,records/README,reviews/README}.md` |

复验证据（整改后重新执行）：

| 命令 | 结果 |
| --- | --- |
| `npm run test:report` | 退出 0；**86 文件 / 776 用例全部通过**；`reports/unit/test-results.{xml,json}`、`reports/coverage/coverage-summary.json` 已重新生成 |
| `npm run build` | 退出 0（`vue-tsc --noEmit && vite build`，`built in 1m 40s`） |
| `npm run test:e2e` | 退出 0；**10 spec / 29 用例全部通过**（`29 passed (1.4m)`） |
| `npm run check:registry` / `npm run check:comments` | 退出 0（VIEW_REGISTRY 55 项 70 视图；272 文件注释齐全） |
| `bash scripts/governance/verify-docs.sh --strict`、`check-doc-refs.sh --strict`、`check-arch-baseline.sh`、`check-diagram-assets.sh` | 全部退出 0（0 项问题；图表配对缺口 0） |
| `git diff --check` | 退出 0 |

## 9. R0 关闭记录（2026-12-19）

- **关闭结论**：独立 R5 `APPROVE_WITH_NITS`（必须修 0 项、5 建议修已全部采纳，见 §8 与 [R5 复核记录](../reviews/2026-12-18-lowcode-designer-and-renderer-r5-review.md)）；R0 于 2026-12-19 将 FE-038 置「已完成」，FE-038 执行租约与全局集成租约释放。
- **集成 commit（两仓均未 push）**：
  - 前端：`df49974`（功能）、`af45f53`（首轮文档）、`2c1ae24`（R5 建议修功能）、`0f8c364`（R5 复核记录与整改证据文档）、本次关闭文档提交（台账 #221）。
  - 后端 BE-114：`993e1c3a`（功能）、`058351ec`（首轮文档）、`5599feea`（R5 首轮整改：by-code 仅已发布、乐观锁全链、MySQL V94 授权主键、S1–S5）、`be250cc5`（首轮评审与整改证据文档）、`0f9861a3`（BE-114 关闭文档，台账 #289）及随后后端计划验证清单收尾文档提交（台账 #290）。
- **关闭前治理校验**（2026-12-19 复跑）：`bash scripts/governance/verify-docs.sh --strict`、`check-doc-refs.sh --strict`、`check-doc-layout.sh`、`check-arch-baseline.sh --strict`、`check-diagram-assets.sh`、`audit-frontend-rules.sh --strict`、`git diff --check` 全部退出 0；暂存区含台账文件且提交信息带 `memory: docs/reference/ai-knowledge/04-change-memory.md#221` 时 `check-memory-sync.sh --strict` 通过。功能与测试证据沿用 §3、§8（单测 86 文件/776 用例、`npm run build` exit 0、E2E 10 spec/29 用例、`check:registry`/`check:comments` exit 0），本次关闭仅改文档，未改代码。
- **关闭条件核对**：R5 结论（§8）✓、集成 commit（本节）✓、治理校验（本节）✓、`docs/records` 记录与索引（本记录 + `docs/records/README.md`）✓、台账条目（#221）✓、回滚方式（§7）✓。
- **未验证项**：保持 §5 所列，不因关闭而改变。
- **回滚**：按 §7；本次关闭文档提交可 `git revert <本次关闭文档提交>`，不得 `reset --hard`、不得 `push -f`。
