# 2026-12-24 前端巨型 SFC 拆分与 E2E 浏览器矩阵记录（FE-041）

> 对应任务：`docs/tasks/project-tasks.md` FE-041；评审依据：后端仓 `docs/reviews/2026-12-23-full-repo-review.md` P2-F4 / P3-B4。
> 性质：纯结构拆分与测试/CI 编排补齐；交互、路由、接口调用与业务行为不变。

## 范围

1. 拆分 6 个 800 行以上前端巨型文件（5 个 `.vue` SFC + `components/pro/schema.ts`），抽离纯逻辑 composable、工具模块与外部样式。
2. 补齐 E2E 浏览器矩阵：新增 WebKit 冒烟 project 与脚本，与 Chromium 全量、Firefox 冒烟一起纳入 CI。

## 拆分清单

| 原文件 | 拆分前 | 拆分后 | 新增模块 |
| --- | ---: | ---: | --- |
| `src/components/pro/schema.ts` | 1103 | 508 | `schemaParser.ts`（解析与白名单校验，原导出名由 `schema.ts` 再导出） |
| `src/views/monitor/dashboard/index.vue` | 1217 | 547 | `useDashboardCharts.ts`、`dashboardFormat.ts`、`dashboard.css` |
| `src/views/system/generator/index.vue` | 1181 | 599 | `useGeneratorManagement.ts`、`useGeneratorWizard.ts` |
| `src/views/system/auth/index.vue` | 945 | 612 | `useAuthJwtConfig.ts`、`useAuthPermissions.ts`、`useAuthOnlineSessions.ts`、`useAuthSecurityPolicy.ts` |
| `src/views/office/organization/index.vue` | 904 | 517 | `orgFormat.ts`、`useOrgDepartments.ts`、`useOrgEmployees.ts`、`useOrgSync.ts` |
| `src/components/FileUploadEnhanced.vue` | 883 | 758 | `fileUploadEnhanced.ts`（图片压缩纯函数）、`fileUploadEnhanced.css` |

> 台账更正：#233–#237 中拆分后行数为估算值，实测依次为 547 / 599 / 612 / 517 / 758 行，以本记录为准。

拆分后全仓 `src/` 与 `e2e/` 最大文件均不超过 800 行（`views/system/sso/index.vue` 794、`views/security` 787、`views/lowcode/page-designer.vue` 777 维持不变，另有 `FileUploadEnhanced.vue` 758）。

## E2E 浏览器矩阵与 CI

- `playwright.config.ts`：在 Chromium 全量（10 spec / 33 用例）基础上保留 Firefox 冒烟 project，并新增 `webkit` project；两者均匹配 `auth.spec.ts` 与 `pro-page.spec.ts`（2 文件 11 用例）。
- `package.json`：新增 `npm run test:e2e:webkit`；Firefox/WebKit 冒烟脚本统一加 `--workers=2`，避免多浏览器引擎并行导致开发服务过载超时。
- `.github/workflows/ci.yml`：新增 `e2e` job，安装 Chromium/Firefox/WebKit 后依次运行 Chromium 全量项目（`--workers=2`）、Firefox 冒烟、WebKit 冒烟，并上传 `reports/e2e` 为 CI artifact（`if: always()`）。
- 本地首次运行需 `npx playwright install chromium firefox webkit`。

## 提交清单

| 序号 | 提交 | 内容 |
| --- | --- | --- |
| 1 | `165aa29` | 拆分 `schema.ts` → `schemaParser.ts` |
| 2 | `e37c21c` | 监控大盘 SFC 拆出图表 composable / 格式化工具 / 外部样式 |
| 3 | `e9cda5a` | 代码生成器 SFC 拆出管理与向导 composable |
| 4 | `3aaee9f` | 认证配置 SFC 按页签拆出 4 个 composable |
| 5 | `c2a63e0` | 组织架构 SFC 拆出部门/员工/同步 composable 与格式化工具 |
| 6 | `c85b62e` | `FileUploadEnhanced` 拆出压缩纯函数与外部样式 |
| 7 | `fce820b` | WebKit 冒烟 project、脚本与 CI `e2e` job |

## 验证证据

| 检查 | 结果 |
| --- | --- |
| `npm run build`（vue-tsc + vite build） | 通过（`✓ built in 35.92s`，2026-12-24 实测） |
| `npm run lint` | 0 errors / 32 warnings（均为存量 `no-explicit-any`，无新增） |
| `npm run format:check` | `All matched files use Prettier code style!` |
| `npm run check:comments` | 通过（298 个文件，文件头与导出符号注释齐全） |
| `npx vitest run` | 90 个测试文件 / 798 个用例全绿（26.18s，与本轮拆分前一致） |
| `npx playwright test --project=chromium --workers=2` | 33 passed（55.3s；首轮与后端 verify 并行负载下 1 例低代码设计跳转 flaky 重试通过，负载消退后复跑 33 passed） |
| `npm run test:e2e:firefox` | 11 passed（2 spec，`--workers=2`） |
| `npm run test:e2e:webkit` | 11 passed（2 spec，`--workers=2`，约 43s） |
| `bash scripts/governance/verify-docs.sh --strict`、`check-arch-baseline.sh --strict`、`audit-frontend-rules.sh --strict`、`check-doc-refs.sh --strict` | 全部通过（0 项阻断） |
| `git diff --check` | 通过 |

## 影响面

- 仅前端页面/组件内部文件拆分与测试/CI 配置；未改路由注册、权限码、API 路径、类型契约与全局状态。
- 模板与脚本通过 `use*` composable 解构保持原有绑定；`schema.ts` 保留全部原导出名与类型，调用方无需改动。
- E2E 仅新增 WebKit 冒烟与 CI 调度，不改变既有 Chromium/Firefox 用例口径。

## 未验证项

- CI `e2e` job 未在 GitHub Actions 实跑（本地已按同命令验证 Chromium / Firefox / WebKit）；
- E2E 仍为接口层打桩，不覆盖真实后端全链路、OAuth 跳转与 Nginx 反代（由联调与 `npm run verify:deploy` 覆盖）；
- 未安装 WebKit 的本地环境需先执行 `npx playwright install webkit`。

## 回滚方式

按提交逐个 `git revert`（`165aa29`、`e37c21c`、`e9cda5a`、`3aaee9f`、`c2a63e0`、`c85b62e`、`fce820b`）及本记录提交；纯结构拆分与测试配置独立可回滚。
