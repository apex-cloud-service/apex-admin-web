# 2026-12-30 双仓中台化零风险重构前端执行记录（FE-045）

> 状态：**已完成 R0 集成（`dev`，未推送）**：独立 R5 复验 `APPROVE_WITH_NITS`（必须修 0）；集成提交 `e9b545e`（平台内核）、`74e4fbb`（业务域路由注册表）、`480d1f9`（脚本/CI/基线）、`09b7db5`（E2E 配置头注释）、`612c524`（计划/记录/台账），收尾文档随本次提交。
> 规范正文唯一归属后端仓：`apex-scaffold/docs/specs/2026-12-30-two-repo-middle-platform-refactor.md`
> 后端执行记录：`apex-scaffold/docs/records/2026-12-30-two-repo-middle-platform-refactor.md`（BE-124）

## 1. 范围

- W0：登记执行清单与任务；锁定 `VIEW_REGISTRY` 键集合/历史别名快照。
- W1：`src/platform/contracts` 平台契约入口（类型再导出）；`config/contracts.baseline.json` + `scripts/governance/check-contracts.mjs` 跨仓核心契约字段对拍（双仓检出时校验后端源码，单仓 CI 用后端字段快照兜底）。
- W2：`src/platform/kernel` 统一会话/租户/权限/请求/路由守卫入口，仅委托既有实现；旧路径与行为保持不变。
- W3/W4：各业务域 `src/features/<domain>/routes.ts` 声明视图注册表；`src/router/viewRegistry.ts` 聚合替换 `dynamic.ts` 集中表并保留兼容再导出；更新 `check:registry` 为域路由解析 + 基线逐项等价；新增 `check:boundaries` 平台/业务域/axios 边界门禁。
- W6：CI 增加 `check:contracts`、`check:boundaries`；记录与台账；修复既有 `playwright.real.config.ts` 缺失文件头注释使 `check:comments` 门禁通过。
- 不改：URL、菜单组件名、权限码、令牌/租户/请求行为、分包策略；不拆仓、不引入微前端。

## 2. 改动清单

| 类别 | 文件 | 说明 |
| --- | --- | --- |
| W0/W2 内核 | `src/platform/kernel/{index,session,permission,request,router}.ts` | 统一平台入口；`permission.ts` 承接原守卫实现，`router/permissionGuard.ts` 保留再导出 |
| W2 接入 | `src/router/index.ts`、`src/directives/permission.ts`、`src/layouts/AdminLayout.vue`、`src/views/login/index.vue` | 改为经平台内核引入会话/权限/请求/路由守卫 |
| W0/W4 路由 | `src/features/{system,monitor,dashboard,profile,workflow,data,office,integration,iot,knowledge,lowcode}/routes.ts`、`src/router/viewRegistry.ts`、`src/router/dynamic.ts` | 61 项映射按域拆分聚合；`dynamic.ts` 保留 `VIEW_REGISTRY` 再导出 |
| W1 契约 | `src/platform/contracts/{core,index}.ts`、`config/contracts.baseline.json`、`scripts/governance/check-contracts.mjs` | 核心类型再导出 + 4 项核心契约字段对拍 |
| W4 治理 | `scripts/build/gen-view-registry.mjs`、`config/view-registry.baseline.json`、`scripts/governance/check-boundaries.mjs`、`config/frontend-boundary-baseline.json` | 注册表逐项等价校验与前端边界检查（当前基线 0 违规） |
| 测试 | `src/router/__tests__/registrySnapshot.spec.ts`、`src/platform/kernel/__tests__/kernel.spec.ts` | 61 键/别名快照、旧路径与新内核函数同一性、权限 fail-closed 语义 |
| CI | `.github/workflows/ci.yml`、`package.json` | 接入 `check:contracts` / `check:boundaries` 与对应 npm script |
| 文档 | `docs/plans/2026-12-30-two-repo-middle-platform-refactor-frontend-execution-plan.md`、`docs/README.md`、`docs/plans/README.md`、`docs/records/README.md`、`docs/tasks/project-tasks.md`、`docs/reference/ai-knowledge/04-change-memory.md` | 计划、记录、索引、任务 FE-045 与台账 #250 |
| 既有门禁 | `playwright.real.config.ts` | 仅补文件头注释，无配置/行为变化 |

> 工作区存在其他会话留下的非本任务未提交文档改动（`MEMORY-CARD.md`、`docs/reference/ai-knowledge/01-current-state.md`），本任务未清理、未覆盖、未纳入。

## 3. 验证证据

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 路由测试 | `./node_modules/.bin/vitest run src/router/__tests__ src/platform/kernel/__tests__ src/directives/__tests__` | 通过（含 61 键基线、别名、内核等价） |
| 契约对拍 | `npm run check:contracts` | 通过（4 项核心契约；本地双仓校验源码一致） |
| 注册表门禁 | `npm run check:registry` | 通过（61 项、77 视图与基线逐项一致） |
| 边界门禁 | `npm run check:boundaries` | 通过（基线 0 违规、新增 0） |
| Lint | `npm run lint` | 通过（0 error） |
| 注释规范 | `npm run check:comments` | 通过（347 个文件） |
| 格式 | `npm run format:check` | 通过 |
| 构建 | `npm run build` | 通过（`vue-tsc --noEmit && vite build`） |
| 全量单测 | `./node_modules/.bin/vitest run` | Test Files 110 passed / Tests 996 passed（49.96s） |
| R5 整改复验 | `npm run check:contracts`、`npx prettier --check scripts/governance/check-contracts.mjs config/contracts.baseline.json` | 通过：`refreshToken` 按 `@JsonIgnore` 仅归入 `frontendOnly`；脚本新增 shared/backendOnly/frontendOnly 互斥校验、跳过 `@JsonIgnore` 字段、支持带参注解 record 解析；4 项契约对拍无漂移；独立 R5 第 2 轮 `APPROVE_WITH_NITS`（必须修 0） |

## 4. 影响面与回滚

- 影响面：新增平台内核/契约/域路由清单与治理脚本，消费方只改 import 入口；请求、权限、路由、视图加载行为不变。
- 回滚：按提交 `git revert`；`router/permissionGuard.ts`、`router/dynamic.ts` 保留兼容导出，可单独退回集中式注册表与守卫实现；无数据、接口与部署变更。
- 未验证项：未重跑 Playwright 真实全栈 E2E（本轮零运行期行为变更，沿用 2026-12-29 基线）；独立 R5 复核待安排；CI 远端实际运行待提交后验证。
