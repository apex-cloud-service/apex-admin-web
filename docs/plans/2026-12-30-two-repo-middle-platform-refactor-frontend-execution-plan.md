# 双仓中台化零风险重构前端执行清单（FE-045）

> 规范与方案正文唯一归属后端仓：`apex-scaffold/docs/specs/2026-12-30-two-repo-middle-platform-refactor.md`、`apex-scaffold/docs/plans/2026-12-30-two-repo-middle-platform-refactor-plan.md`。本文件只登记前端本地执行步骤与证据入口，不复制规范正文。

## 范围

- 建立 `src/platform/kernel`、`src/platform/contracts` 逻辑层；旧 `stores/user.ts`、`stores/permission.ts`、`utils/request.ts`、`router/permissionGuard.ts` 路径与行为保持兼容。
- 业务域声明 `src/features/<domain>/routes.ts`，由 `src/router/viewRegistry.ts` 聚合替换 `src/router/dynamic.ts` 的集中 `VIEW_REGISTRY`。
- 新增前端契约对拍与平台/业务域边界检查脚本，先基线锁定存量违规再要求新增零违规，接入 CI。
- 不改 URL、菜单组件名、权限码、令牌/租户/请求行为、分包策略；不引入微前端或 workspace 拆包。

## 步骤与验证

| 波次 | 步骤 | 验证命令 | 回滚 |
| --- | --- | --- | --- |
| W0 | 任务登记；`VIEW_REGISTRY` 键 / 加载目标 / 历史别名 / 低代码入口快照测试 | `npx vitest run src/router/__tests__`、`npm run check:registry` | 回退测试与文档 |
| W1 | `platform/contracts` 再导出；契约字段对拍脚本（`config/contracts.baseline.json` 白名单） | `npm run check:contracts`、`npx vue-tsc --noEmit` | 增量提交单独 revert |
| W2 | 会话/租户/权限/请求/路由守卫统一经 `platform/kernel` 委托；壳层、登录页、指令、守卫接入 | `npx vitest run`、`npm run lint`、`npm run build` | 旧模块保留再导出，逐文件回退 |
| W3/W4 | 低代码运行态入口与业务域路由清单；`viewRegistry` 聚合等价替换；边界检查接入 CI | `npm run check:registry`、`npm run check:boundaries`、`npx vitest run` | 保留旧表基准，单独 revert |
| W6 | CI 接入、执行记录与记忆台账；完整回归 | `npm run build`、`npx vitest run`、`npm run lint`、`npm run format:check`、`npm run check:comments`、治理 `--strict` | 门禁脚本独立回退 |

## 当前进展

- 2026-12-30：W0–W4 与 W6 前端项已完成并自测通过（平台内核/契约/域路由注册表/边界与契约门禁/CI/记录台账），W5 未触发；独立 R5 首轮 `REQUEST_CHANGES` 的 4 项必须修整改后复验 `APPROVE_WITH_NITS`（必须修 0，nits 已处置）；详见 [执行记录](../records/2026-12-30-two-repo-middle-platform-refactor.md)。R0 已按 `feat(platform)` / `feat(router)` / `chore(scripts)` / `chore(test)` / `docs(governance)` 分批集成到 `dev`（`e9b545e`、`74e4fbb`、`480d1f9`、`09b7db5`、`612c524`；收尾文档随本次提交），未推送远端。
