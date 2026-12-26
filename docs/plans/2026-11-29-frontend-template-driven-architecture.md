# FE-034 前端模板化分波次实施计划

> 关联规格：[../specs/2026-11-29-frontend-template-driven-architecture.md](../specs/2026-11-29-frontend-template-driven-architecture.md)
> 状态：**部分实施**（W1/W2/W5 已落地并合入 `dev`/`test`/`master`；W3/W4/W6 未执行）。与 FE-029 / FE-030 / BE-073 的边界见规格 §影响面。

## 原则

1. 一次只推进一个可回滚波次；每波结束跑完整门禁，不通过不进入下一波。
2. **只加不改优先**：W1 全部为新增文件，零页面改动。
3. 每页迁移独立 commit，页面级 revert 不影响渲染器。
4. 不做「为整齐而批量重命名」；不为抽象牺牲复杂页可用性。
5. 任何权限码、分页口径、认证语义变更一律暂停并另立规格。

![波次依赖与门禁](../diagrams/attachments/plans/2026-11-29-frontend-template-driven-architecture-01.svg)

> 图源：[2026-11-29-frontend-template-driven-architecture-01.mmd](../diagrams/attachments/plans/2026-11-29-frontend-template-driven-architecture-01.mmd)

## 波次

| 波次 | 改动范围 | 验证命令 | 回滚动作 |
| --- | --- | --- | --- |
| **W1 基线** | 新增 `src/types/` 分域骨架（仅空文件与再导出）、`src/constants/permissions.ts`、`src/composables/useCrudPage.ts` 与 spec；不改页面与 `router/` | `npx vue-tsc --noEmit`；`npx vitest run src/composables/__tests__/useCrudPage.spec.ts`；`bash scripts/governance/audit-frontend-rules.sh` | 删除本波新增文件即可（零调用方） |
| **W2 渲染器** | 新增 `src/components/pro/{ProTable,ProForm,ProSearch,ProPage}.vue` 与 spec；迁移 `system/dict`、`system/config`、`system/job/query` 三页（每页独立 commit） | 三页迁移前后同夹具对拍：`npx vitest run src/components/pro`；`npx vue-tsc --noEmit`；`npm run build`；`npm run test:e2e` | 逐页 revert；渲染器保留 |
| **W3 批量迁移** | 迁移 `system/{user,tenant,dept}`、`data/document`、`iot/{device,device-rule}`、`office/notify`、`knowledge/space` 等标准页；**不迁** `generator`/`sso`/`auth`/`monitor/dashboard` | 每页对拍 + 全量 `npm run test:report`（含覆盖率）、`npm run test:e2e` | 逐页 revert |
| **W4 类型收敛** | 拆 `types/index.ts` 为 `types/{system,office,workflow,file,knowledge,tenant,monitor}.ts`，`index.ts` 仅保留再导出；修 `ApprovalRecord`/`OnlineUser` 两处冲突（后者若暴露后端契约分歧，登记为后端核对项不擅自改） | `npx vue-tsc --noEmit` 0 错误；`grep -c 'export interface' src/types/*.ts` 分布核对；`npm run build` | 恢复 `types/index.ts` 单文件实现；调用方 import 路径不变 |
| **W5 权限与路由** | 94 个权限码接入 `constants/permissions.ts`；新增 `scripts/build/gen-view-registry.mjs`（`--dry-run` + allowlist）；`VIEW_REGISTRY` 改为脚本产物 + 显式 allowlist 校验 | `node scripts/build/gen-view-registry.mjs --dry-run` 输出与手写表一致；`npx vue-tsc --noEmit`；E2E 动态菜单用例通过 | 删除脚本产物，恢复手写 `VIEW_REGISTRY` |
| **W6 测试补强** | 迁移页 schema 快照测试；渲染器边界用例（空态/加载/权限隐藏/slot）；CI 增加 `vitest run` 与 `vue-tsc` 步骤 | `npm run test:report`（测试数与通过率记录）；CI 本地演练（`act` 不可用时以命令序列为准并标注未验证） | 撤回新增测试与 CI 步骤 |

## 每波验收门槛（统一）

```bash
npx vue-tsc --noEmit                          # 0 错误
npx vitest run                                # 全绿，且本波新增用例数记录
npm run build                                 # 构建成功
npm run test:e2e                              # 全绿
bash scripts/governance/verify-docs.sh --strict
bash scripts/governance/check-doc-refs.sh --strict
bash scripts/governance/audit-frontend-rules.sh --strict
bash scripts/governance/check-doc-layout.sh
git diff --check                              # 无空白错误
```

> 任一非零退出即停止，先修复再继续。`reports/**` 属 FE-029 写入范围，本方案运行 `test:report` 前须确认与 FE-029 租约不冲突；冲突时改用 `npx vitest run --coverage --coverage.reportsDirectory=/tmp/fe034-coverage` 隔离输出。

## 明确不做（边界声明）

| 不做项 | 归属 |
| --- | --- |
| Element Plus 分包、图标全量注册拆分、首屏体积优化 | FE-030 |
| SSE/WS 重连退避、请求取消、错误上报、Web Vitals 采集 | FE-030 |
| Nginx/镜像/灰度/回滚链路 | FE-030 |
| 依赖升级（vue-router 5 / pinia 4 / echarts 6 / vite 8 等大版本） | 未立项，需独立评估 |
| 后端契约、网关路由、权限种子内容 | BE-073 / FE-029 |
| i18n、租户切换器、多品牌注入 | 未立项（规格 §附 记录为扩展缺口，不在本次实施） |

## 风险登记

| 风险 | 影响 | 缓解 |
| --- | --- | --- |
| 渲染器抽象过度，复杂页无法适配 | 迁移受阻或页面退化 | 复杂页明确保留手写；W2 仅选 3 个低复杂度页验证抽象边界 |
| schema 化后调试困难（模板不可见） | 排障成本上升 | 渲染器开发模式输出 schema 与渲染路径日志；保留 dev-only 调试面板 |
| 类型拆分引发大量 import 变更 | 大 diff、易冲突 | `index.ts` 保留再导出，调用方零改动；先拆文件再迁 import |
| 路由生成脚本误放行未知 component | 越权页面可访问 | fail-closed + allowlist + 生成后与后端菜单 component 集合比对 |
| 权限码常量表与后端种子漂移 | 前端隐藏/后端拒绝不一致 | 常量表标注来源版本；与 BE-073 同步登记对齐口径，不自动同步值 |