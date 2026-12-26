# 前端测试报告（2026-12-03）

> 执行环境：macOS（arm64），Node v26.12.1，npm 11.20.0，仓库 `apex-admin-web` v1.2.0（`dev` 分支）。
> 依据 `vitest.config.ts`、`playwright.config.ts`、`package.json` 与实际执行结果整理；所有数字来自本次真实运行，未做估算。
> 本次为**全仓文档/脚本/配置与代码实现一致性对齐**的验证轮：修正 8 处文档陈旧口径，并修复 1 条滞后于 FE-034 渲染器实现的 E2E 用例。

## 1. 结论摘要

| 项 | 结果 |
| --- | --- |
| 单元/组件测试文件 | 71 个（31 个 `*.test.ts` + 40 个 `*.spec.ts`），全部通过 |
| 单元/组件测试用例 | 610 个，通过 610，失败 0，跳过 0 |
| 通过率 | 100% |
| E2E（Playwright，chromium） | 9 个 spec / 21 条用例，全部通过（修复 1 条 stale locator 后复跑全绿） |
| 类型检查 `npx vue-tsc --noEmit` | 通过（0 error） |
| 生产构建 `npm run build` | 通过（vue-tsc + vite build，36.66s） |
| 覆盖率（默认统计口径） | 语句 79.87%、分支 73.48%、函数 71.26%、行 81.16%（2185/2692） |
| 覆盖率（`src/**` 全量口径） | 行 20.83%（2185/10485）——差异来自 63 个无组件级用例的页面组件 |

## 2. 执行项与产物

| 命令 | 用途 | 结果 |
| --- | --- | --- |
| `npm run test:report` | 单测全量 + JUnit/JSON + 覆盖率（归一化入库） | 71 文件 / 610 用例通过；产物 `reports/unit/`、`reports/coverage/` |
| `npx vitest run --coverage --coverage.include='src/**/*.{ts,vue}'` | 全量口径覆盖率 | 行 20.83%（2185/10485） |
| `npx playwright test` | 浏览器端打桩集成测试 | 21 条用例通过；产物 `reports/e2e/e2e-results.xml` |
| `npx vue-tsc --noEmit` | 类型检查 | 0 error |
| `npm run build` | 生产构建（含类型检查） | 成功（36.66s） |

## 3. 测试文件构成（71 个）

| 类别 | 数量 | 说明 |
| --- | --- | --- |
| `src/api/*.test.ts` | 31 | 40 个 API 模块中 31 个的直接契约测试；未覆盖 9 个模块（`auth-config`、`capability`、`integration`、`iot`、`notify`、`oauth2`、`open-app`、`overview`、`session`）由工具层间接覆盖 |
| `src/utils/__tests__/` | 18 | request 刷新/单飞、oauth2 PKCE、auth-config、SSE 通知流、api-base、tenant-package、mask、xss、storage、validate、echarts、message-socket、request-cache、error-handler、performance 等 |
| `src/components/__tests__/` | 6 | Pagination、FileUpload、FileUploadEnhanced、EmptyState、GlobalSearch、NotificationCenter |
| `src/components/pro/__tests__/` | 1 | ProTable（FE-034 渲染器，visibleWhen/labelOn/labelOff） |
| `src/composables/__tests__/` | 6 | useCrud、useCrudPage（FE-034）、useTableConfig、useFormDraft、useBreakpoint、useAgenda |
| `src/stores/__tests__/` | 4 | user、permission、app、office |
| `src/router/__tests__/` | 1 | dynamic 菜单树转换 |
| `src/directives/__tests__/` | 1 | v-permission |
| `src/constants/__tests__/` | 1 | permissions 权限常量表（FE-034 W5） |
| `src/views/knowledge/` | 2 | chat、document 页面组件级用例 |

## 4. E2E 用例清单（9 spec / 21 条）

| spec | 用例数 | 覆盖链路 |
| --- | --- | --- |
| `auth.spec.ts` | 3 | 未登录跳转、表单登录、退出清理 |
| `token-refresh.spec.ts` | 2 | 401 单飞刷新与重放 |
| `dynamic-menu.spec.ts` | 3 | 菜单驱动动态路由 |
| `workflow.spec.ts` | 2 | 流程监控三 Tab、待办分页契约 |
| `tenant.spec.ts` | 2 | 租户分页 pageNum/pageSize |
| `office-approval.spec.ts` | 2 | 办公审批列表字段契约 |
| `auth-oauth2-retired.spec.ts` | 1 | OAuth2 旧页签只读迁移提示（FE-035） |
| `log-datetime.spec.ts` | 1 | 日志 datetime 契约与上海时区（FE-035） |
| `pro-page.spec.ts` | 5 | FE-034 渲染器：config 全量列表渲染/新增校验/删除确认、space 分页映射/搜索重置/空态 |

## 5. 本次修复的测试与代码不一致

| 位置 | 现象 | 根因 | 修复 |
| --- | --- | --- | --- |
| `e2e/pro-page.spec.ts` 「渲染列与状态标签，新增弹窗校验拦截空提交」 | `table.getByText('停用')` strict mode violation（命中 2 元素），用例失败 | FE-034 渲染器为 config 页新增行内「停用/启用」toggle 操作按钮（`index.vue` rowActions `labelOn/labelOff`），与状态标签文本同名；用例 locator 写于按钮加入之前 | 状态标签定位限定 `.el-tag__content`（`filter({ hasText: /^停用$/ })`），不再与行操作按钮冲突；复跑 spec 5/5、全量 21/21 通过 |

## 6. 本次对齐的文档口径（8 处）

| 文档 | 修正 |
| --- | --- |
| `AGENTS.md` §0.10 勘误表 + §9 | 66 文件/486 用例/E2E 3 文件 → **71 文件/610 用例/E2E 9 spec 21 用例**；「39 个 API 模块全部有契约测试」→「40 个中 31 个」 |
| `docs/reference/testing.md` | 同上计数；CI「无」→ 已配置 `ci.yml`（治理 + 构建门禁，单测/E2E 仍本地）；组件测试清单补 ProTable；覆盖率双口径回填实测值 |
| `docs/02-architecture/overview.md` §7 | 单测/E2E 计数刷新，补 CI 行 |
| `docs/README.md` | 图表 36→**39 对**（34 现行 + 5 历史证据）；E2E 6 spec→**9 spec / 21 用例** |
| `docs/diagrams/README.md` | 根下 39 对口径 + 补 FE-034 规格/计划 3 张图清单 |
| `docs/specs/project-governance.md` §9.4 | 现状快照整表刷新（docs 237 文件 = md 115 / svg 61 / mmd 61） |
| `MEMORY-CARD.md` §3 | 测试文件 68→71、spec 37→40（补 ProTable/useCrudPage/permissions）、E2E 9 spec、图表 39 对、docs 237 文件 |
| `e2e/pro-page.spec.ts` | 状态标签 locator 与 FE-034 渲染器实现对齐（见 §5） |

## 7. 未覆盖范围与风险

- 65 个视图中仅 knowledge 聊天/文档 2 页有组件级用例，其余 63 页依赖 E2E 打桩抽样与后续页面迁移批次；
- 9 个 API 模块（`auth-config` 等）无直接契约用例，靠 `utils/auth-config.spec.ts`、`utils/tenant-package.spec.ts` 等间接覆盖；
- E2E 全部为 HTTP 接口层打桩，不覆盖真实后端联调、OAuth 跳转与 Nginx 反代（上线边界用 `verify:deploy`）；
- CI（`ci.yml`）只跑治理脚本与构建，单测/E2E 未纳入 CI。

## 8. 复现方式

```bash
npm ci
npx vue-tsc --noEmit          # 0 error
npm run test:report           # 71 文件 / 610 用例 + 覆盖率 → reports/
npx playwright test           # 21 用例 → reports/e2e/e2e-results.xml
npm run build                 # 成功
```

---

**最后更新**：2026-12-03
