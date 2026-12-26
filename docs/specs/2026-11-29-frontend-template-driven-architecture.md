# 前端模版化与可扩展架构优化规格（FE-034）

> 状态：**部分实施**（W1/W2/W5 已合入 `dev`/`test`/`master`，R5 `APPROVE_WITH_NITS` 且 hotfix 已修；W3/W4/W6 未执行）。任务状态以 `docs/tasks/project-tasks.md` 为准。
> 关联：本方案与 FE-029（全量联调）、FE-030（韧性/DDD/发布）**互不重叠**；FE-030 关注性能与发布链路，本方案关注「页面模板化 + 类型/权限/路由的配置化收敛」。三者并行时以本卡写入范围为界，不共享文件。

## 背景

`apex-admin-web` 当前 65 个页面 / 50734 行 `src`，已达到「功能齐全、工程基础扎实」的阶段：统一请求层、401 单飞刷新、ECharts 按需注册、路由全量懒加载、治理脚本与 CI 门禁俱在。但当页面数量继续增长时，扩展成本由**结构重复**而非功能缺口主导。2026-11-29 全仓静态审计（四路并行、逐条附 `文件:行号`）给出以下量化事实。

### 已量化的结构性重复

| 类别 | 事实 | 证据 |
| --- | --- | --- |
| 列表页样板 | 65 个 `.vue` 中 **20 个**同时具备「搜索表单 + 表格 + 分页 + 对话框 + 删除确认 + loading」六要素；若不计分页则 29 个 | `find src/views -name '*.vue'`=65；逐页 grep |
| 表格体量 | 48 个文件含 `<el-table>`，共 **601 个** `el-table-column`；51 个文件含 `<el-form-item>`，共 **900 处** | grep 统计 |
| 弹窗与确认 | 39 个文件 **156 处** `<el-dialog>`；34 个文件 **57 处** `ElMessageBox.confirm`；**64 处** `loading = ref(false)` | grep 统计 |
| 状态映射 | 47 个文件 **98 处** `el-tag :type="status===1?'success':'info'"` 形式的状态映射，无统一枚举 | grep `el-tag :type=` |
| 时间格式化 | **9 个文件各有本地** `formatTime/formatDateTime` 私有实现（共 19 个本地函数） | `monitor/runtime-log:223`、`office/organization:575` 等 |
| 表单校验 | 47 处 `: FormRules = {` 内联手写；`utils/validate.ts`（13 规则）与 `utils/validate-rules.ts`（19 工厂）**业务页面引用 0 次**（仅自测） | 全仓 grep 排除 spec |
| composable | `useCrud` / `useTableConfig` / `useFormDraft` / `useBreakpoint` 生产消费者 **0**；仅 `useAgenda` 有 1 个页面使用 | `src/composables/*.ts` 与 grep |

### 组件与类型层

| 类别 | 事实 | 证据 |
| --- | --- | --- |
| 通用组件 | `src/components` 仅 6 个；`GlobalSearch`、`NotificationCenter` 仅 `AdminLayout` 使用，views 引用 0 | `src/layouts/AdminLayout.vue:74,76` |
| `EmptyState` 采纳 | 15 个文件 21 处空态，仅 **1 处**用 `EmptyState`（`AgendaPanel.vue:28`） | grep |
| 类型桶 | `types/index.ts` **1770 行 / 124 个 interface**，跨 16 个后端域；`types/workflow.ts` 458 行独立但不经 `index.ts` 再导出 | 文件实测 |
| DTO 冲突 | `ApprovalRecord` 在 `api/office-approval.ts:20`（`approverId:string`、`action:'APPROVE'\|'REJECT'`）与 `types/workflow.ts:191`（`approverId:number`、`result:'APPROVED'\|'REJECTED'`）**字段类型与枚举值均冲突**；`OnlineUser` 在 `api/auth-config.ts:93` 与 `types/index.ts:372` 两处形状不同 | grep |
| 分页口径 | `PageQuery{page,size}` 被 5 模块 extends；`pageNum/pageSize` 直接传参被 13 模块使用；`PageResponse` 声明 6 字段但多数接口只填 2-3 | `types/index.ts:24-40` |
| 权限码 | `v-permission` **137 处 / 25 文件 / 94 个不同权限码，全部内联字符串**，无集中常量表 | grep `v-permission="'...'"` |
| 路由注册 | `VIEW_REGISTRY` **51 条硬编码**；新增页面必须手改 `router/dynamic.ts:21-73`；键与视图路径可不对齐（`integration/connector/index` → `connector.vue:66`） | `src/router/dynamic.ts` |

![现状：页面逐份复制的扩展成本](../diagrams/attachments/specs/2026-11-29-frontend-template-driven-architecture-01.svg)

> 图源：[2026-11-29-frontend-template-driven-architecture-01.mmd](../diagrams/attachments/specs/2026-11-29-frontend-template-driven-architecture-01.mmd)

### 性能与治理事实（与 FE-030 的分工说明）

| 事实 | 数值 | 是否属本方案 |
| --- | --- | --- |
| dist 总量 / 文件数 | 4.3 MB / 152 文件（85 JS + 65 CSS） | 否（FE-030） |
| Element Plus 家族占比 | EP JS 515 KB + EP CSS 290 KB + icons 168 KB = **38.9%** of JS+CSS | 否（FE-030） |
| 图标全量注册 | 293 个图标全注册，实际仅 37 个被直接 import | 否（FE-030） |
| 页面组件测试 | 65 个页面**仅 2 个**有 `.spec.ts`（`knowledge/chat`、`knowledge/document`），覆盖率 3.1% | **是**（模板化后可用 schema 快照批量补） |
| CI 门禁 | 仅 `docs-and-rules` + `build` 两 job，**无单测/E2E/覆盖率** | 部分（补测试依赖本方案的可测性） |

> 包体、EP 按需、图标按布局拆分、发布链路与可观测性由 FE-030 承接，本方案不重复登记、不占其写入范围。

## 目标

1. **页面模板化**：把 20 个标准列表页的「列定义 / 搜索项 / 表单项 / 操作按钮 / 校验规则 / 权限码」从模板与脚本中抽出为声明式配置，由一套渲染器统一渲染，页面文件只保留配置与少数自定义 slot。
2. **类型与 API 收敛**：拆分 `types/index.ts` 巨型桶为按域文件；消除同名 DTO 冲突；统一分页口径（收敛到 `PageQuery` / `PageNumQuery` 两型适配器）；基于后端已导出的 OpenAPI（4.36 MB / 已含 223 条 router 注册）探索契约生成而非手写 DTO。
3. **权限码集中化**：把 94 个内联权限码收敛为 `src/constants/permissions.ts` 常量表，页面与指令统一引用，为后端权限种子对齐提供单一来源。
4. **路由配置化**：把 `VIEW_REGISTRY` 的「component → loader」映射改为可由构建期自动生成（基于 `views/**` 目录 + 后端 menu component 约定），减少新增页面必改点，同时保留显式 allowlist 作为安全边界。
5. **可测性**：随模板化落地，为配置驱动渲染器与配置本身补组件测试与 schema 快照测试，使页面级回归不再依赖人工点击。
6. **不影响现有行为**：认证、租户头、令牌刷新、分页契约、上传链路、动态菜单语义零变更。

![目标态：schema 声明 + 渲染器 + 共享层](../diagrams/attachments/specs/2026-11-29-frontend-template-driven-architecture-02.svg)

> 图源：[2026-11-29-frontend-template-driven-architecture-02.mmd](../diagrams/attachments/specs/2026-11-29-frontend-template-driven-architecture-02.mmd)

## 影响面

### 代码范围（按波次划定，不一次性全改）

| 波次 | 范围 | 说明 |
| --- | --- | --- |
| W1 基线与契约设计 | 新增 `src/types/` 分域骨架、`src/constants/permissions.ts`、`src/composables/useCrudPage.ts` 设计稿 + 单测；**不改任何页面** | 只加不改，可独立回滚 |
| W2 渲染器与首批迁移 | 新增 `src/components/pro/ProTable.vue`、`ProForm.vue`、`ProSearch.vue`；迁移 3 个低复杂度页（`system/dict`、`system/config`、`system/job/query`） | 每页独立 commit |
| W3 批量迁移 | 迁移其余标准 CRUD 页（`system/user`、`system/tenant`、`system/dept`、`data/document`、`iot/device`、`iot/device-rule`、`office/notify`、`knowledge/space` 等），复杂页（`generator`、`sso`、`auth`、`monitor/dashboard`）**保留手写** | 每页独立 commit + 对拍 |
| W4 类型收敛 | 拆 `types/index.ts` → `types/{system,office,workflow,file,knowledge,tenant,...}.ts`；修 `ApprovalRecord`/`OnlineUser` 冲突；`index.ts` 保留再导出以零破坏 | 可用 codemod + 类型检查 |
| W5 路由与权限 | `VIEW_REGISTRY` 生成脚本 + 显式 allowlist；权限码常量表接入全部页面 | 需同步后端菜单 component 约定 |
| W6 测试补强 | 配置 schema 快照测试；渲染器组件测试；对迁移页补最小交互用例 | 依赖 W2–W3 产出 |

### 接口与数据

- **零后端契约变更**：不改 API URL、请求/响应字段、DTO 线上形状、认证/租户/权限语义。
- 前端类型层拆分与 DTO 冲突修正**只影响编译期**；若修正暴露真实契约分歧（如 `ApprovalRecord.approverId` 类型），先登记后端核对项，不擅自改调用参数。
- 分页适配为前端内部适配器：`PageResponse` 多字段并存的事实保留，不要求后端统一。

### 依赖与互斥

- 与 FE-030 的边界：FE-030 写 `vite.config.ts` 分包/图标/发布会话；本方案写 `src/components/pro/**`、`src/composables/**`、`src/types/**`、`src/constants/**`、`src/views/**`、`src/router/dynamic.ts`。**`vite.config.ts` 与 `main.ts` 图标注册不在本方案写入范围**。
- 与 FE-029 的边界：FE-029 持有 `reports/**`、`components.d.ts`、契约矩阵与未提交联调差异；本方案不写这些路径。
- 与后端 BE-073 的边界：仅共享「权限码常量 ↔ 后端权限种子」「menu component ↔ 前端 loader」两个对齐口径，各自仓内实现，不交叉改代码。

## 兼容性

1. 保持 Vue 3.5 / Vite 6 / TS ~5.7 / Vue Router 4 / Pinia 2 / Element Plus 2 既有版本，不升级依赖。
2. 保持 `<script setup lang="ts">`、`@` → `src/`、统一 `request/get/post/put/del`、会话仅经 `utils/auth.ts`、禁止 `any` 的红线。
3. 迁移页面必须**行为等价**：列顺序、搜索项语义、校验文案、权限码、分页默认值（`DEFAULT_PAGE_SIZE=20`）、操作后刷新时机均不变；以对拍方式验证。
4. 配置文件（schema）须可被 TypeScript 类型约束，不用 `as any` 绕过；新增字段先扩展 schema 类型定义。
5. 复杂页允许继续手写：模板化是**可选能力**而非强制迁移，避免为抽象牺牲 `generator` 向导、`sso` 多协议、监控大盘的可用性。
6. 路由生成脚本必须保持 fail-closed：未在 allowlist 中的 component 键不生成路由并输出告警，不以「自动发现」替代显式授权。

## 回滚方案

- 每波独立 commit，前缀 `feat(fe034): W<n>`；W1 只加不改，可直接 revert 删除新增文件。
- W2–W3 每页一个 commit；页面回滚 = revert 单页 commit，渲染器代码保留（可继续服务其他页）。
- W4 类型拆分保留 `types/index.ts` 再导出，回滚只需切换到原单文件实现，调用方 import 路径不变。
- W5 路由生成脚本保留 `--dry-run` 与显式 allowlist；回滚 = 恢复手写 `VIEW_REGISTRY` 并删除脚本产物。
- 每波结束必须通过 `vue-tsc --noEmit`、`vitest run`、`npm run build`、`npm run test:e2e`、`vue-tsc` 与治理严格检查；任一不通过即不得进入下一波。

## 验收标准

### 定量指标（实施后必须实测，不以估算替代）

| 指标 | 当前基线 | 目标 | 验证方式 |
| --- | --- | --- | --- |
| 标准 CRUD 页脚本行数 | 20 页合计约 9000+ 行 | 迁移页 script 段下降 ≥ 50% | `wc -l` 逐页对拍 |
| 页面内联 `FormRules` 块 | 47 处 | 迁移页降为 0，改用共享工厂 | grep |
| 内联权限码字符串 | 94 个 / 137 处 | 页面内联 0，全部经 `constants/permissions.ts` | grep + lint 规则 |
| 页面组件测试覆盖 | 2/65（3.1%） | 迁移页 100% 有 schema 快照或交互用例；整体 ≥ 30% | `find src/views -name '*.spec.ts'` |
| 新增页面必改点 | 4 处（视图/注册表/菜单/权限） | 3 处（视图内置 schema，注册表生成） | 文档化接入步骤 + 脚本验证 |
| 同名 DTO 冲突 | 2 组已确认 | 0 | `vue-tsc` + 人工核对清单 |

### 定性验收

- 迁移页与迁移前在同一打桩数据集下产出**相同 DOM 语义**（列标题、按钮文案、校验提示文本一致）。
- 渲染器支持的自定义扩展点（slot）有明确文档与至少 2 个真实使用样例。
- 新加入的开发者可仅凭 schema 新增一个标准列表页，无需改动渲染器。
- 全部既有 E2E 用例不改断言即通过；新增用例覆盖渲染器的列/表单/权限/空态/加载态。
- 独立 R5 复核最终 diff，必改项清零；`docs/` 索引、记录、记忆台账齐备。

## 附：审计证据边界

- 本次审计为**静态代码与配置盘点**，未运行浏览器真实业务链路，未采集运行时性能曲线；所有「当前基线」数字均为文件与源码可复现的静态量。
- 未验证项：模板化后复杂页（`generator` 向导、`sso` 多协议、`monitor/dashboard` 图表）的实际可维护性收益需在 W3 结束后以开发者访谈与改动量对比评估，不以行数替代。
- 包体与首屏指标不在本方案验收范围（归 FE-030）。