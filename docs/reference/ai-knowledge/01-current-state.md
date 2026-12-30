# 01 · 前端现状（2026-12-30）

> 采集：2026-12-30（末次提交 `18901d7`（12-30，FE-045 中台化重构与 R0 集成）；结构数字于 12-30 实测并复核），`package.json` + `src/` 实测 + `git log`。数字会漂移，结论比数字寿命长。

## 1. 技术与规模

| 维度 | 实测值 |
| --- | --- |
| 版本 / 运行时 | `1.3.0`；Node `^22.12 / ^24 / >=26`（Vitest 5 锁定依赖的 engines 要求） |
| 主栈 | Vue 3.5 · Vite 6 · TypeScript ~5.7 · Vue Router 4 · Pinia 2 · Element Plus 2 · Axios · ECharts 5 · CropperJS 1 |
| 页面 | `src/views` 下 **77 个 `.vue`**，16 个业务目录（11-16 删除 0 引用遗留页 `office/components/PlatformSelector.vue`；11-18 `62855d2` 删除 0 引用 `workflow/components/TaskActions.vue`；12-18 `df49974` FE-038 新增 `lowcode` 目录 5 页；12-19 FE-039 新增 `error/Forbidden.vue` 与 `lowcode/components/{FieldPalette,FieldPropertyPanel}.vue`；12-26 `de869e7` BE-121 新增 `lowcode/data-model/index.vue`、`lowcode/package/index.vue`、`lowcode/components/ReleaseHistoryDrawer.vue`、`workflow/designer/index.vue`） |
| 接口层 | `src/api` **41 个业务文件**（另有 32 个 `*.test.ts` 契约测试文件），无统一 `index.ts` |
| 状态 | `src/stores` 4 个：`user` / `permission` / `app` / `office` |
| 复用 | `src/composables` 7 个（`useCrud` / `useTableConfig` / `useFormDraft` / `useBreakpoint` / `useAgenda` 等）+ `src/components`（分页、全局搜索、空态、上传、`pro/SchemaPage.vue`） |
| 测试 | 单元 **110 个**：`src/api/` 32 个 `*.test.ts` 契约测试文件（同名覆盖 31 个模块，`platform.test.ts` 跨模块触达 8 个模块）+ 78 个 `*.spec.ts`（FE-045 新增平台内核与视图注册表快照 2 文件）；另有 **13 个** Playwright E2E spec（`e2e/`，Chromium 全量 38 通过 + Firefox/WebKit 冒烟各 11 通过，其中 1 个真实后端 spec 需 `REAL_BACKEND_E2E=1` 才执行，已纳入 CI）；**2026-12-30 实测 996 用例全绿**（`npx vitest run`，含 ESLint/Prettier 门禁） |
| 文档 | `docs/` 下 **153 个 Markdown**（文件合计 **294**）+ 图表资产 **48 对** `.mmd`/`.svg`（48 对现行 + `archive/diagrams` 另 22 对；FE-043 后 13 个一级目录，含 `diagrams/`、`07-commercial/delivery` 与治理六目录；图表按类型分子目录） |
| 工作树 | 干净（2026-12-30 实测；12-24～12-30 FE-042/FE-043/BE-121/FE-044/FE-045 前端改动均已提交） |

## 2. 启动与验证

```bash
npm install
npm run dev            # 0.0.0.0:5173，代理 VITE_API_PROXY_TARGET（缺省 http://127.0.0.1:8080）
npx vue-tsc --noEmit   # 类型检查
npm run build          # 类型检查 + 生产构建（dist/）
npx vitest run         # 单次测试
```

- 已有 `npm run lint` / `lint:fix` / `format:check` / `check:comments`（ESLint 9 flat config + Prettier）；**无**独立 typecheck 脚本，类型检查用 `npx vue-tsc --noEmit` 或 `npm run build`。
- 覆盖率无阈值；Playwright 已配置（`playwright.config.ts`，13 个 E2E spec，Chromium 全量 38 通过 + Firefox/WebKit 冒烟各 11 通过；`npm run test:e2e` / `:firefox` / `:webkit`，其中 1 个真实后端 spec 需 `REAL_BACKEND_E2E=1`，其余接口层打桩，已入 CI `e2e` job）。
- 开发代理覆盖 `/api`、`/admin-api` 与 OAuth2 授权/令牌路径，`/api` 已开 `ws: true`。

## 3. 构建与部署

- Podman 镜像两阶段：Node 22 Alpine 构建（`npm ci`）→ Nginx 运行；前后端容器联调由后端 `podman-compose.yml` 唯一编排。
- 构建期注入 `VITE_*`（`VITE_API_BASE_URL` 会写死进产物，运行期改不了）；运行期 `API_PROXY_PASS` 只影响 Nginx upstream。
- Nginx 有 `/api/v1/messages/ws` 专用 location（转发 Upgrade，读超时 3600s，置于 `/api/` 之前）；`assets` 缓存 30 天 immutable；前端路由回退 `index.html`。
- 前端与网关共享后端 Compose 项目的 `apex-network`，默认 upstream 为 `http://apex-gateway:8080`；首页健康检查只证明静态服务可达，**不证明接口可用**。

## 4. 能力覆盖（可指到代码）

| 业务域 | 源码 | 覆盖情况 |
| --- | --- | --- |
| 登录 / OAuth2 | `api/auth.ts`、`api/oauth2.ts`、`stores/user.ts`、`utils/auth.ts` | 密码登录、验证码、授权码 + PKCE、state 一次性消费、回调上下文 |
| 令牌刷新 | `utils/request.ts` | 401 单飞刷新 + 单次重放，认证端点排除 |
| 权限 | `stores/permission.ts`、`directives/permission.ts` | 空列表放行、多码任一满足、移除 DOM；**不是安全边界** |
| 系统管理 | `api/system.ts`、`api/database.ts` | 用户/角色/菜单/部门/字典/参数/定时任务 + 数据源 |
| 租户 | `api/tenant.ts`、`views/system/tenant/` | 平台侧台账、生命周期、配额（`/api/v2/platform/tenants`） |
| 账号安全 | `api/mfa.ts`、`api/ip-access-control.ts` | MFA 配置、IP 白/黑名单 |
| 工作流 | `api/workflow.ts`、`views/workflow/` | 发起、实例、待办办理、定义管理（`/api/v2/workflow-definitions`）与可视化流程设计器（12-26 BE-121 新增 `workflow/designer`） |
| 办公平台 | `api/office*.ts`、`api/meeting-room.ts` | 绑定、组织同步与向导、会议室、审批 |
| 站内信 | `api/message.ts`、`utils/message-socket.ts` | 收件箱/已发送/模板、游标增量、WS 推送、渠道投递记录 |
| 文件与分享 | `api/file.ts`、`api/file-share.ts` | 上传、分享创建/撤销/兑换（匿名 `/share` 页） |
| 生成器 | `api/generator.ts` | 数据源、扫描、预检、预览、异步任务与产物下载 |
| 监控运维 | `api/monitor.ts`、`api/log.ts`、`api/operations.ts` | 日志、在线用户、大盘、健康报告/快照/趋势/导出 |
| 数据与搜索 | `api/document.ts`、`api/chart.ts`、`api/search.ts` | 文档图表 CRUD、顶栏全文搜索与索引重建 |
| 脱敏 | `api/masking.ts` | 规则只读 + 批量试算 |
| 租户套餐 | `api/tenant-package.ts`、`views/system/tenant-package/` | 套餐 CRUD、菜单/能力勾选（`menuIds` 须含父链） |
| 能力运营 | `api/capability.ts`、`views/system/capability/` | 能力目录与租户用量 |
| 开放平台 | `api/open-app.ts`、`views/system/open-app/` | 开放应用、scope 目录（同源注册表） |
| 集成中心 | `api/integration.ts`、`views/integration/connector.vue` | 连接器、租户凭据、出站调用记录 |
| 物联网 | `api/iot.ts`、`views/iot/device.vue`、`device-rule.vue` | 设备台账、影子（desired/reported）、遥测、命令下发、规则分页 |
| 统一通知 | `api/notify.ts`、`views/office/notify/` | 模板、渠道、发送记录 |
| 通知中心（SSE） | `api/notification.ts`、`utils/notification-stream.ts`、`components/NotificationCenter/index.vue` | 收件箱分页、未读数、单条/全部已读；实时流 `GET /api/v1/notifications/stream`（`text/event-stream`，用 `fetch` 带 `Bearer` 头，不用原生 `EventSource`） |
| 在线会话 | `api/session.ts`、`views/monitor/session.vue` | 会话列表、强制下线 |
| 知识库 | `api/knowledge.ts`、`views/knowledge/{space,document,search,chat}` | 空间管理（`/admin-api/v1/kb/spaces`）、文档摄取与手动录入（`/admin-api/v1/kb/documents`、`/manual-documents`）、混合检索（`/api/v1/kb/search`）、RAG 问答会话（`/api/v1/kb/chat/conversations`） |
| 低代码平台 | `api/lowcode.ts`、`components/pro/SchemaPage.vue`、`views/lowcode/{form,page,form-designer,page-designer,render,data-model,package}`、`views/lowcode/components/ReleaseHistoryDrawer.vue` | `/admin-api/v1/lowcode` 已扩至 53 个路由注册（BE-121 增数据源服务端代理、发布/回滚/导入导出、数据模型 CRUD/DDL/导出、应用模板）；前端支持可视化设计器、发布历史抽屉、导入导出与数据模型页，无 eval 表达式求值、i18n 与栅格响应式；Long 主键字符串化（`LowcodeId`） |
| 授权同意 | `views/oauth2/consent.vue` | 匿名同意页 + 未登录先登录回跳 |
| MFA 二步 | `api/mfa.ts`、`views/login/index.vue`、`stores/user.ts` | 登录返回 `mfaRequired` 时走 `POST /auth/v1/mfa/verify` 交换令牌 |

## 5. 已知缺口（不要对外宣称已支持）

1. **业务侧无租户切换器**：登录态绑定单一租户，前端仅在登录响应含 `tenantId` 时记录并附 `X-Tenant-Id`。
2. `stores/office.ts` 定义平台与绑定状态，**无调用点**。
3. `generator` 历史**回滚无前端入口**。
4. IoT **影子 desired 写接口**后端未实现（页面只读 desired/reported）；开放平台与能力目录页面已于 11-03 补齐。
5. `utils/` 下的缓存、XSS、性能监控工具**不是全局生效**，是否执行要看调用点。
6. Mock 仅 `import.meta.env.DEV` 动态加载，不得当生产数据源。

## 6. 近期交付（2026-12-30）

- 12-30（**FE-045 双仓中台化零风险重构**）：`e9b545e` 收敛 `src/platform/kernel` 与 `src/platform/contracts`（会话/权限/请求/路由守卫统一入口，旧 `router/permissionGuard` 保留再导出）；`74e4fbb` 按 11 个业务域拆分 `src/features/*/routes.ts` 并由 `src/router/viewRegistry.ts` 等价聚合（61 项视图映射）；`480d1f9` 新增 `check:contracts`/`check:boundaries`/`check:registry` 脚本与基线并接入 CI；`09b7db5` 补齐 `playwright.real.config.ts` 头注释；`612c524`/`18901d7` 落盘执行计划、记录、R5 两轮复核（首轮 `REQUEST_CHANGES` 4 项整改、复验 `APPROVE_WITH_NITS` 必须修 0）与 R0 集成。前端既有 110 文件/996 用例、`vue-tsc`、`lint`、`format:check`、`check:comments`、`build` 全绿；`*.spec.ts` 76→**78**、`docs/` 文件 292→**294**（Markdown 151→**153**），views 仍 **77**，版本仍 1.3.0。
- 12-29（**FE-044 全功能真实联调**）：`8d139f4` 新增真实后端隔离全栈联调套件与覆盖报告（`e2e/real-backend/` 13 个 spec、`playwright.real.config.ts`、`npm run test:e2e:real` 经 `scripts/test/integration/podman-verify.sh --fullstack`；默认 `playwright.config.ts` 以 `testIgnore: ['**/real-backend/**']` 排除，默认 E2E 仍 13 spec）；`1c64180` 补 `/profile` 隐藏路由并兼容历史菜单组件名与带前导斜杠组件路径；`15b8605` 登出先清理本地会话并兼容认证中心令牌；`c4970f5` 登记联调记录并同步项目文档。`docs/` Markdown 150→**151**（文件 291→**292**）。
- 12-24～12-26（**FE-042 依赖安全 + 刷新令牌 Cookie 化 + BE-121 低代码整改 + FE-043 目录规范 v2**）：12-24 `a0ef3d8` 升级 axios/follow-redirects/source-map-js 修复生产依赖高危漏洞（high 3→0，echarts moderate 登记 R-17）；`c9706cf` refresh token 改由后端 `HttpOnly` Cookie 下发（移除 localStorage 读写、axios `withCredentials`、401 单飞刷新凭 Cookie 调用）、权限与路由守卫 fail-closed、通知 SSE/知识库问答 401 刷新一次后重放、nginx 增加 CSP/Referrer-Policy/Permissions-Policy 与入口 HTML `no-store`；`79075ad` 固定基础镜像 digest 并补齐前端 CI/release 门禁。12-26 `de869e7` BE-121 低代码平台整改：数据模型/应用模板/导入导出/发布历史、可视化流程设计器、无 eval 表达式求值、i18n、栅格响应式、批量发布/下线、字段拖拽、代理数据源调用、Long 主键字符串化；补 vitest/Playwright 用例与 `npm run test:e2e:real` gated 真实后端 E2E；`736b9fb` FE-043 docs 一级目录收敛为 13 个、图表按类型分子目录（48 对现行 + 22 对归档）、scripts 归并 6 组。单元测试 108 文件 / **988** 用例全绿（`reports/unit/test-results.json`），E2E 13 spec / Chromium 38 通过、Firefox/WebKit 冒烟各 11 通过；`src/views` 73→**77**、`docs/` Markdown 147→**150**（文件 287→**291**）；版本仍 1.3.0。

- 12-24（**FE-042 生产依赖安全修复**）：`npm audit --omit=dev` 复跑发现真实生产依赖漏洞，锁定升级 axios 1.20.0→1.23.0、follow-redirects 1.16.0→1.16.3、source-map-js 1.2.1→1.3.0（`a0ef3d8`，仅 `package-lock.json`），生产依赖 high 3→0；echarts 5.6.0 moderate（GHSA-fgmj-fm8m-jvvx，修复需 6.1.0 跨主版本）登记 R-17；`npm ci`/build/lint/format/comments、90 文件 798 用例、三浏览器 E2E（33/11/11）全绿，记录 `docs/records/2026-12-24-fe042-dependency-security-remediation.md`。
- 12-24（**FE-041 巨型 SFC 拆分与 WebKit 浏览器矩阵**）：`schema.ts`（1103→508）拆出 `schemaParser.ts`；`monitor/dashboard/index.vue`（1217→547）拆出 `useDashboardCharts`/`dashboardFormat`/`dashboard.css`；`system/generator/index.vue`（1181→599）拆出 `useGeneratorManagement`/`useGeneratorWizard`；`system/auth/index.vue`（945→612）拆出 4 个页签 composable；`office/organization/index.vue`（904→517）拆出部门/员工/同步 composable 与 `orgFormat`；`FileUploadEnhanced.vue`（883→758）拆出压缩纯函数与外部样式；`playwright.config.ts` 新增 `webkit` 冒烟 project 与 `test:e2e:webkit`，CI 新增 `e2e` job（Chromium 全量 + Firefox/WebKit 冒烟）；build/lint/format/comments/90 文件 798 用例与三浏览器 E2E 全绿，记录 `docs/records/2026-12-24-fe041-split-large-components-and-browser-matrix.md`。
- 12-23（**FE-040 全量评审整改 F1–F3**）：F1 新增 ESLint 9 flat config 与 `.prettierrc.json`、`lint`/`lint:fix`/`format:check` 脚本并接入 CI build job；F2 新增统一 `logger.ts`（debug/info 仅 DEV）并收敛 20 个生产文件 65 处 `console.*`；F3 抽离 `knowledge-highlight.ts` 并补 4 条 XSS/截断安全单测、CI 增信息性 `dependency-audit` job、刷新单测/覆盖率报告（90 文件 / **798** 用例全绿，行覆盖 77.7%、分支 68.05%）；交付九篇基线回填 `1b87dd9`，记录 `docs/records/2026-12-23-full-frontend-review-remediation.md`；巨型 SFC 拆分与 E2E 浏览器矩阵登记 FE-041（待规划）；版本仍 1.3.0。

- 12-19（**FE-039 低代码可视化设计器、运行期数据源与路由权限**）：`1a6ce32` 设计器改可视化编辑（`FieldPalette`/`FieldPropertyPanel`/`designer-model`，字段名非空唯一、索引越界保护）并接入运行期 `lowcodeDataSource`（分页映射、records/list 归一、`{id}` 占位、仅显式配置 toggleStatus）、`permissionGuard` fail-closed 与 `Forbidden.vue` 403；`baa57b7` 视图注册表放行 `lowcode/components`；`8ef8c76` 刷新单测/覆盖率/E2E 报告；`dce590b` 评审/交付记录/八件套与任务盘收口（R5 复验 APPROVE_WITH_NITS）。单元 86→**89**（794 用例全绿）、E2E 10 spec / **33** 用例、`src/views` 70→**73**、`docs/` 文件 283→**285**（Markdown 143→**145**）。
- 12-18～12-19（**FE-038 低代码平台前端元数据管理/设计器/运行时渲染**）：`df49974` 新增 `api/lowcode.ts`（17 函数对接 `/admin-api/v1/lowcode`）、`components/pro/schema.ts` 表单/页面 Schema 白名单反序列化、`SchemaPage.vue` 与 `views/lowcode/{form,page,form-designer,page-designer,render}.vue` 五页，`router/dynamic.ts` 增 `toPublishedPageRoutes` 动态路由，`constants/permissions.ts` 补 10 个权限码；`2c1ae24` 采纳 R5 建议修（数组标量 null 对齐、乐观锁 version 回传、报告归一化）；`af45f53`/`0f8c364`/`1cb2a4a`/`5df527e` 同步规格、交付记录、独立 R5 复核（`APPROVE_WITH_NITS`）、12-19 R0 关闭与知识快照。`src/views` 65→**70**、`src/api` 40→**41**、`*.test.ts` 31→**32**、`*.spec.ts` 49→**54**（单元测试文件 **86** 个 / 776 用例；E2E **10 spec / 29 用例**）、`docs/` 文件 280→**283**（Markdown 140→**143**）；图表资产仍 48 对；`config/architecture-baseline.json` 基线同步（testFiles=86 / testCases=776 / e2eSpecs=10 / e2eCases=29 / pagesTotal=70）。
- 12-14～12-17（**FE-037 中台/DDD 模板化重构 W3–W6 与类型/schema 化**）：`d2b76c1` 增强 schema 渲染器（ProPage/ProForm/ProTable、tags 控件、defaultValue/loadDetail），`data/document`、`iot/device-rule`、`monitor` 4 页、`system/job/query` 迁移为标准页，`src/types/index.ts` 拆为 16 个域文件并新增 `custom-fields` 与样例，补充组件/组合式/页面/类型回归测试与 E2E 用例（单元测试文件 71→**80**：31 `*.test.ts` + 49 `*.spec.ts`，2026-12-16 实测 720 用例全绿；E2E 9 spec / 24 用例）；`4c807c0` 补齐架构基线/契约生成/断链检查治理脚本与 CI `arch-baseline` job；`475e247` 交付 FE-037 规格/方案/记录/复核文档与 9 对 `mp-review` 图表，`docs/` 文件 255→**280**（Markdown 133→**140**）、图表 39→**48 对**（43 现行 + 5 历史证据）；`src/views` 仍 65、`src/api` 仍 40、`*.test.ts` 仍 31。
- 12-05（**交付就绪整改 + 1.3.0 发布基线**）：治理登记 `docs/07-commercial/delivery`（AGENTS 0.2 + 规范 v1.4 §3.1）、`MEMORY-CARD.md` 门面例外；FE-034 状态统一为「部分实施（W1/W2/W5 已合入）」，图表口径 36→39、契约覆盖改为「31 文件 / 同名 30 / 直接触达 38」；CI 增 `test` job、`.containerignore` 排除 `.runtime` 私钥与日志、`.gitignore` 补 `.freebuff`、`engines` 对齐 Vitest 5；新增 `scripts/build/package-release.sh` 与 `release-notes-1.3.0.md`；**恢复附录 A 冻结区**（`b9ae085` 曾就地改动致哈希漂移，已按 `a79e202` 还原为 `9e9f3cda…`）；版本 1.3.0、CHANGELOG 归档、tag `v1.3.0`。`docs/` 文件 251→**255**（md 129→**133**，含 12-05 追加的契约审计记录）。台账 #160–#163、#167。
- 12-04（**交付文档集补齐**）：新增 `docs/07-commercial/delivery` 八件套（README + 交付范围与基线、交付物清单、需求追踪矩阵、质量与验证计划、风险登记册、变更与配置控制、验收方案、交付交接清单），新增根门面 `CODE_OF_CONDUCT.md`、`SECURITY.md` 与 `.github/PULL_REQUEST_TEMPLATE.md`、`.github/ISSUE_TEMPLATE/{bug_report,feature_request}.md`；治理同步 `check-doc-layout.sh` 白名单（`EXPECTED` 增 `delivery`、`ROOT_ALLOW` 增行为准则/安全策略）与 `docs/README.md` 索引；`docs/` Markdown 119→**129**、文件 241→**251**、一级目录 13→**14**；`src/`、`e2e/`、`package.json` 零改动。台账 #159。
- 12-01～12-02（**FE-034 页面模版化 + FE-035 datetime 契约**）：`0b40935` 收敛页面模版化与权限常量配置、`cf1d7f2` 同步 FE-034 规格/计划/图表与任务台账、`159b880` 修复 `visibleWhen` 空实现与状态文案回退（R5 hotfix）、`9521fb4` 回写实施状态并登记 R5 hotfix；`c45e32e` 日志/会话/监控响应新增 datetime 并下线旧 OAuth2 页签、`06c92bd` 同步 FE-035 契约与任务卡；`de8d61f` 权限码管理按钮对齐后端 `system:permission:*`、`8c8cab7` 私有目录检查放行合规指针文件。`docs/` Markdown 110→**115**（5 篇：`docs/specs/|plans|records`）、图表资产 58→**61 对**（FE-034 新增 3 对）；`src/views` 仍 65、`src/api` 仍 40、`*.test.ts` 仍 31——`src/` 零改动。
- 11-28（**FE-033 文档治理与图表重制**）：治理规范升 v1.3（§3.2 受控归位五项准入、§3.5 允许重制 + `_legacy/` 归档）；`AGENTS.md` 第 0 章新增 **§0.10 附录 A 事实勘误表**（附录 A 正文冻结，700 行哈希 `9e9f3cda…` 复验一致）；`docs/` 受控归位 4 文件（notes 2 篇→records、1 篇→reviews、guides `frontend-backend-integration.md`→`database-config-integration.md`）+ 3 对图表资产随名迁移；图表 **27 对全量重制 + 新增 9 张专题图**，根下共 **36 对（31 现行 + 5 历史证据）**；旧版 22 对入 `docs/archive/diagrams`（5 张 `archived-*` 刻意不重制）；`scripts/` 补总索引与 7 子目录 README（共 8 个）。`docs/` 文件 161→**226**（md 110、svg 58、mmd 58，含 `_legacy/` 44 个历史资产 + 1 个归档 README）；`src/views` 仍 65、`src/api` 仍 40、`*.test.ts` 仍 31——**`src/` 零改动**。

- 11-18（注释评审 + 死代码清理 + 复核收口）：`38e23fc` 全仓注释质量评审整改（仅注释行，零逻辑变更）；`62855d2` 删除 0 引用页 `views/workflow/components/TaskActions.vue`，`src/views` 66→**65**（业务目录仍 15、`src/api` 仍 40、`*.test.ts` 仍 31）；`c611f56`～`93bd38f` 登记 FE-026/027/028 复核要点并置「已完成」，新增 `docs/reviews/2026-11-18-fe026-028-review.md`、`docs/records/2026-11-18-comment-quality-audit.md`，`docs/` Markdown 93→**95**。

- 11-17（联调契约修复）：`8ab7d22` 登记 FE-026 联调任务/方案/记录与契约口径，`docs/` Markdown 91→**93**（`docs/specs/`、`docs/records` 各 1 篇 `2026-11-17-integration-contract-repair.md`）；`331158d` 按真实后端契约对齐办公审批/日历与用户状态（`api/office-approval.ts`、`api/office-calendar.ts` 及对应 `*.test.ts`、`views/office/{approval,calendar}`、`views/system/user`），`src/views`、`src/api`、`*.test.ts` 计数未变。
- 11-16（治理批次 + 目录规范化）：`856e370` 测试报告分层 + `docs/` 目录总览 + 结构自检脚本，`docs/` Markdown 46→**91**（新增 `notes/`、`plans/`、`records/`、`reviews/`、`specs/`、`tasks/` 等治理目录）；`548d1c2` 删除 0 引用遗留页 `views/office/components/PlatformSelector.vue`，`src/views` 67→**66**（业务目录仍 15）；同批 `7d46a81`/`02421f4`/`16af104` 收敛 TypeScript `any` 至 0，`0bdcf6e` 补工作流/租户/办公审批三条 E2E 主链路用例，`fc544e1` 27 张 Mermaid 落地为 `.mmd` + 同名 `.svg`。

- 11-14：`1efc3cf` 知识库前端——新增 `api/knowledge.ts`（238 行，空间/文档/检索/问答四组）、`views/knowledge/` 四页、`types/index.ts` 88 行类型、`router/dynamic.ts` 4 条路由注册；`src/views` 63→67、`src/api` 39→40、`*.test.ts` 30→31，业务目录 14→15。`b67a152` 补 11-13 会话备注（`docs/` 44→46 的计数与用途说明）。
- 11-12：`595bee8` 数据总览与我的事项——概览卡 `FIELD_LABELS` 三源字段中文映射（未登记 key 回退原名）+ 字节格式化，聚合失败改区块级失败态可重试，图表改分类统计柱状图；新增 `composables/useAgenda.ts`（五域并行加载、失败隔离、单域重试）与 `views/dashboard/components/AgendaPanel.vue`（`src/views` 62→63）；办公控制台绑定统计改走 `/bindings/page` 读真实 total；`docs/` Markdown 41→44（聚合评审、优化方案、字段映射方案三篇归档）。
- 11-11：`c75622b` 以 `696dd00` 代码为基线对齐全仓文档、脚本与配置（`docs/` Markdown 38→41，新增 11-10 中台整改三篇归档：调整方案、上线检查清单、评审报告）；`696dd00` 落地套餐语义、统一出口与验证脚本。
- 11-08：`c1d5ae7` 接入通知中心 SSE（`api/notification.ts` + `utils/notification-stream.ts` + `components/NotificationCenter/`）并完成后端路由缺口修复与构建优化；`src/api` 接口文件 38→39、测试 22→24、`docs/` Markdown 37→38。
- 11-07：`d381de0` 修正分片状态查询路径并落地前后端对照评审文档（`docs/` 新增评审记录，Markdown 总数 36→37）。
- 11-05：`a1d46eb` 办公平台 API 层按业务域拆分——`office.ts` / `office-new.ts` 拆为 `office-platform.ts`（平台标识+登录回调+应用配置+绑定审批+组织同步）、`office-approval.ts`、`office-calendar.ts`、`office-document.ts`，并做全仓注释整改；`2602e7f` 补齐前端测试（新增 `office-platform.test.ts` 等契约用例，`*.spec.ts` 覆盖组件/组合式函数/指令/路由/Store/工具），`7abb1ec` 将测试机器可读结果纳入版本管理。
- `d839a04`（29 文件 / +5140）：租户套餐、能力运营、开放平台、集成中心、IoT 设备与规则、统一通知、在线会话、OAuth2 consent 页，登录页接入 MFA 二步。
- 新增 `src/api` 模块：`tenant-package` / `capability` / `open-app` / `integration` / `iot` / `notify` / `session`，并补 `platform.test.ts` 契约用例。
- 11-02 已交付：MFA 二步、consent 匿名页、租户套餐页、开放应用页、能力目录、统一通知、集成中心、IoT 页面、工作台数据总览。

## 7. 待跟进

- 业务侧租户切换器（登录态目前绑定单一租户）。
- IoT 影子 desired 写入依赖后端接口；`office` Store 仍无调用点。
- 补齐 `/api/v2`、`/integration/v1` 新端点封装时同步 `03-contract-map.md`。
