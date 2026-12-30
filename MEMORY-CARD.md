# 记忆卡 · apex-admin-web（管理后台前端）

> **用法**：接手前端或需要改页面时先读本卡（约 3 分钟），细节按文末指针进入 `AGENTS.md` 与 `docs/`。
> **基线**：2026-12-30 实测（`package.json` + 源码 + `git log`）· 版本 1.3.0 · `dev` 分支，末次提交 `18901d7`（12-30，FE-045 中台化重构与 R0 集成；末次功能提交 `74e4fbb` 12-30，业务域路由注册表聚合）
> **仓库基线**：默认工作分支 **`dev`**（长期分支 `master`/`dev`/`test`，`main` 已删除）· 远端 `origin` 见 `delivery-scope.md`（交付渠道提供）· 许可 **MIT**（`package.json` 已声明）
> **权威优先级**：执行代码与类型定义 > `AGENTS.md`（附录 A 核对日 2026-11-13，差异见第 0.10 节勘误表）> `docs/` > 本卡。文档与实现冲突时以代码为准并回改文档。

## 1. 一句话

Apex Scaffold 的管理后台（前后端分离独立工程），消费 `apex-scaffold` 的 HTTP 契约。**只做前端**：不改后端契约、不改其他仓库。

## 2. 技术栈与命令

- Vue 3.5 / Vite 6 / TypeScript ~5.7 / Vue Router 4 / Pinia 2 / Element Plus 2（**unplugin-vue-components 深路径按需引入**，11-08 起）/ Axios / ECharts 5（`utils/echarts.ts` 按需注册）/ CropperJS，Node `^22.12 / ^24 / >=26`（Vitest 5 要求；镜像 Node 22，CI Node 24）。
- 页面统一 `<script setup lang="ts">`；路径别名 `@` → `src/`。

| 命令 | 用途 |
| --- | --- |
| `npm install` | 安装依赖 |
| `npm run dev` | 开发服务（默认 `0.0.0.0:5173`，代理目标 `VITE_API_PROXY_TARGET`，缺省 `http://127.0.0.1:8080`） |
| `npx vue-tsc --noEmit` | 类型检查 |
| `npm run build` | 类型检查 + 生产构建（`dist/`） |
| `npx vitest run` | 单次测试（happy-dom，无覆盖率阈值） |
| `npm run lint` / `lint:fix` / `format:check` / `check:comments` | ESLint 9 + Prettier 全量检查与注释门禁（已接入 CI） |

> 有 `npm run lint` / `format:check` / `check:comments`，**无**独立 typecheck 脚本（用 `npx vue-tsc --noEmit` 或 `npm run build`）。Playwright 已配置（`playwright.config.ts`）：E2E 共 **13 个 spec**，Chromium 全量 **38 用例通过** + Firefox/WebKit 冒烟各 **11 用例通过**（其中 1 个真实后端 spec 需 `REAL_BACKEND_E2E=1` 才执行），其余为接口层打桩，不能宣称具备真实后端全链路覆盖。

## 3. 工程结构

```text
src/
├── api/          41 个按业务域拆分的类型化接口文件（无统一 index.ts）
├── platform/     kernel（会话/权限/请求/路由守卫统一入口）+ contracts（跨仓核心契约类型）
├── features/     11 个业务域路由注册表（features/*/routes.ts）
├── router/       index.ts 静态路由 + dynamic.ts 菜单转路由 + viewRegistry.ts 等价聚合
├── views/        77 个 .vue 页面/组件，16 个业务目录
├── stores/       user / permission / app / office
├── layouts/      AdminLayout（菜单、顶栏、面包屑、未读角标、权限码告警）
├── composables/  useCrud / useTableConfig / useFormDraft / useBreakpoint / useAgenda
├── directives/   permission
├── utils/        request.ts（统一 Axios）、auth.ts（会话）、storage、校验、XSS
├── mock/         仅 DEV 动态加载
└── test/         Vitest 全局准备
```

业务目录：`dashboard` `system` `monitor` `data` `office` `workflow` `integration` `iot` `knowledge` `lowcode` `oauth2` `profile` `public` `login` `demo` `error`。单元测试文件 **110 个**（32 个 `src/api/*.test.ts` 契约测试文件 + 78 个 `*.spec.ts` 单测，含 `components/pro/__tests__` 7 文件、迁移页等价性测试 9 页与 `useCrudPage`/`Pagination` 回归，FE-045 新增平台内核与视图注册表快照 2 文件）；**2026-12-30 实测 996 用例全绿**（`npx vitest run`）。另有 Playwright E2E **13 个 spec**（`npm run test:e2e`，Chromium 全量 38 通过 + Firefox 冒烟 `npm run test:e2e:firefox` + WebKit 冒烟 `npm run test:e2e:webkit` 各 11 通过；含 1 个 `REAL_BACKEND_E2E=1` gated 真实后端 spec）、CI（`.github/workflows/ci.yml`：治理 + 构建 + 规范检查 + 单测 + `e2e` 浏览器矩阵 job + 信息性依赖审计（`reports/audit` 作为 `frontend-dependency-audit` artifact 归档），ESLint/Prettier 门禁已接入）、Lighthouse（`test:perf`）与 autocannon 压测（`test:stress`）。

文档与图表：`docs/` 共 13 个一级目录（2026-12-26 FE-043 目录规范 v2 收敛后，含 `diagrams/`、`07-commercial/delivery`）；图表资产 **48 对 `.mmd`+`.svg`**（43 现行 + 5 历史证据，按类型分子目录），旧件 22 对在 `docs/archive/diagrams`（勿引用）；`docs/` 文件总数 **294**（md **153**）。交付管理八件套 + 版本发布说明见 `docs/07-commercial/delivery`；脚本归并为 6 组，总索引 `scripts/README.md`。

## 4. 契约前缀（后端改路径必查这里）

| 前缀 | 承载 |
| --- | --- |
| `/api/v1/**` | 认证、用户、文件、站内信、办公平台接入、开放应用管理、知识库空间列表/检索/问答 |
| `/api/v2/**` | 租户管理与套餐、能力目录/用量、工作流定义、运维健康、文件分享、会议室与同步向导、统一通知 |
| `/admin-api/v1/**` | 管理接口（角色/权限/菜单、消息模板、组织同步、开放应用 scope 目录、知识库空间与文档管理） |
| `/integration/v1/**` | 集成中心连接器/凭据与物联网设备/规则（`/internal/v1/**` 为内部端点，网关拒绝外部访问） |
| `/auth/v1/**`、`/auth/v2/**` | 认证中心：MFA 登录二步验证、在线会话管理（`/auth/v1/sessions`）、密码找回（`/auth/v2/password-recovery`） |
| `/api/workflow/**` | 工作流高级操作 |
| `/api/office/**` | 办公业务接口 |
| `/api/mfa/**`、`/api/ip-access-control/**` | 认证中心安全能力 |
| `/oauth2/authorize`、`/oauth2/token`、`/oauth2/consent` | 标准 OAuth2 与授权同意 |

同域部署用相对路径；设了绝对 `VITE_API_BASE_URL` 会绕过本地代理，**不能假定所有请求都过 Nginx**。

## 5. 硬约束

1. 新增菜单驱动页面必须同步 `src/router/dynamic.ts` 的 `VIEW_REGISTRY` 与后端菜单 `component` 字段 —— **文件存在 ≠ 路由已注册**。
2. 接口一律走 `src/api/` + `src/utils/request.ts`，页面**不新建 Axios 实例**；Element Plus 上传走 XHR，不经拦截器（401 行为不同属正常）；原生 XHR/SSE 需拼基地址时用 `src/utils/api-base.ts` 的 `apiUrl()`，不要各自拼 `VITE_API_BASE_URL`。
3. 会话读写只用 `src/utils/auth.ts`，不得自造 `access_token` 等存储键。
4. 分页口径**按接口而定**：常规 `page/size` + `list/total`；工作流实例 `pageNum/pageSize` + `records/total`；工作流待办 `pageNum/pageSize` 但响应 `PageResponse` 读 `list/total`；租户分页 `pageNum/pageSize` 且**必填**。不可全局替换。
5. 菜单可见、按钮可见、后端鉴权是三层：前端隐藏**不是**安全边界。
6. `VITE_*` 会进前端产物，**不得**放客户端密钥、数据库口令。

## 6. 高频陷阱

| 现象 | 优先核对 |
| --- | --- |
| 菜单页 404 | 后端 `component`、`VIEW_REGISTRY`、有效 children、动态注册是否成功 |
| 有 URL 但侧边栏无菜单 | `visible=0` / `meta.hidden`，不是路由缺失 |
| 401 后未恢复 | refreshToken、认证端点排除、`authRetried`、刷新结果是否含 `accessToken` |
| 工作流待办空或 404 | 必须是 `/api/v1/workflows/tasks/pending`；办理仅 `complete` + `comment` |
| 站内信收件箱分页异常 | inbox/sent 返回**纯数组**（total 取 length）；接收人须为绑定办公员工的系统用户 ID |
| 站内信无实时推送 | WS 升级（vite `ws: true` / nginx 专用 location）、`office.messages.allowed-origins` 含当前 Origin、`ROUTE_OFFICE_WS_URI` 与 HTTP 路由同实例 |
| 租户页空列表或 400 | `pageNum/pageSize` 必填；生命周期动作只收小写 `disable/enable/freeze/unfreeze/deactivate/archive` |
| 租户配额清空失败 | 后端以 `null` 表示不限，前端须提交 `null` 而非 `0` |
| MFA / IP 页无数据 | `/api/mfa/configs`、`/api/ip-access-control/whitelist\|blacklist` 返回**裸数组**；IP 写操作走 query 参数 |
| 工作流定义编辑无数据 | 写接口返回领域对象（`workflowCode/workflowName/dagJson/enabled:number`），查询返回 DTO（`code/name/enabled:boolean`），字段名不可混用 |
| 办公审批列表空白 / 400 | 列表字段为 `processName/currentNode/createdAt`；路径参数用 `processInstanceId`；`approverId` 不能是空串 |
| 会议室设备为空 | 列表返回 Entity，`equipment` 可能是 JSON 字符串，详情接口才是数组 |
| 密码找回不可用 | 依赖 `/auth/v2/password-recovery/**` 与已绑邮箱/手机号；`sessionRevocation=PENDING` 不等于失败 |
| 组织部门保存后无 ID | createDepartment 响应不含生成 id（需刷新列表）；`deptLevel/deptPath` 后端照抄不计算 |
| 授权同意提交 401 | consent 页是 public 匿名页（方案口径），但同意提交须登录主体——页面已做「未登录先登录后回跳」 |
| 登录报缺 accessToken | 登录响应 `mfaRequired=true` 时不签发令牌，须 `POST /auth/v1/mfa/verify` 二步交换 |
| 套餐保存后菜单缺父级 | `menuIds` 须含父链；`menuIds`/`permissionCodes` 空集合 = 该维度**全量放行**（不是无权限），`features` 空集合 = **未订阅**（全量须显式提交能力目录全部编码） |
| 套餐/能力/集成页 404 | 网关已显式覆盖（dev/prod/Nacos + 契约测试）；仍 404 核验目标环境配置是否滚动 |
| 数据总览无数据 | 页面走 `GET /api/v2/overview`（权限 `system:monitor:view`）；单源 DEGRADED 属正常，勿改调内部端点 |
| IoT 规则 404 / 影子空 | 规则分页与影子查询端点已补（V85/V86 种子）；存量环境需执行迁移；未上报过遥测的设备影子为空属正常 |
| 集成/IoT/在线会话/密码找回页 404 或返回 HTML | 代理须覆盖 `/integration/v1`、`/auth/v1\|v2`（带版本前缀，勿用裸 `/integration` 撞菜单路由）；`/oauth2/consent` 仅 POST 反代 |
| 站内信模板编辑/删除 404 | 网关 office 路由须含 `/admin-api/v1/message-templates/**`（后端已修，环境需滚动新配置） |

## 7. 当前状态（2026-12-30）

- 12-30（**FE-045 双仓中台化零风险重构**）：`e9b545e` 收敛 `src/platform/kernel` 与 `src/platform/contracts`（会话/权限/请求/路由守卫统一入口，旧 `router/permissionGuard` 保留再导出）；`74e4fbb` 按 11 个业务域拆分 `src/features/*/routes.ts` 并由 `src/router/viewRegistry.ts` 等价聚合（61 项视图映射）；`480d1f9` 新增 `check:contracts`/`check:boundaries`/`check:registry` 脚本与基线并接入 CI（契约三类字段集合互斥、`@JsonIgnore` 归位、边界 0 违规、注册表逐项等价）；`09b7db5` 补齐 `playwright.real.config.ts` 头注释；`612c524`/`18901d7` 落盘执行计划、记录、R5 两轮复核（首轮 `REQUEST_CHANGES` 4 项整改、复验 `APPROVE_WITH_NITS` 必须修 0）与 R0 集成。前端既有 110 文件/996 用例、`vue-tsc`、`lint`、`format:check`、`check:comments`、`build` 全绿；`*.spec.ts` 76→**78**、`docs/` 文件 292→**294**（Markdown 151→**153**），views 仍 **77**，版本仍 1.3.0。
- 12-29（**FE-044 全功能真实联调**）：`8d139f4` 新增真实后端隔离全栈联调套件（`e2e/real-backend/` 13 个 spec、`playwright.real.config.ts`、`npm run test:e2e:real` 经 `scripts/test/integration/podman-verify.sh --fullstack` 驱动，隔离栈扩至聚合/任务/脱敏/知识库与 Meilisearch，新增覆盖清单校验、覆盖矩阵报告与 API 路由审计；默认 `playwright.config.ts` 以 `testIgnore: ['**/real-backend/**']` 排除该套件，默认 E2E 仍 13 spec 打桩）；`1c64180` 补 `/profile` 隐藏路由并兼容历史菜单组件名与带前导斜杠组件路径；`15b8605` 登出先清理本地会话并兼容认证中心令牌；`c4970f5` 登记联调记录并同步项目文档。`docs/` Markdown 150→**151**（文件 291→**292**）。
- 12-24～12-26（**BE-118 前端配套 + BE-121 低代码整改 + FE-043 目录规范 v2**）：12-24 `a0ef3d8` FE-042 升级 axios/follow-redirects/source-map-js 修复生产依赖高危漏洞（high 3→0）、`c9706cf` refresh token 改由后端 `HttpOnly` Cookie 下发（移除 localStorage 读写、axios `withCredentials`、401 单飞刷新凭 Cookie）、权限与路由守卫 fail-closed、通知 SSE/知识库问答 401 刷新重放、nginx 安全头；`79075ad` 固定基础镜像 digest 并补齐前端 CI/release 门禁。12-26 `de869e7` BE-121 低代码平台整改：数据模型/应用模板/导入导出/发布历史、可视化流程设计器、无 eval 表达式求值、i18n、栅格响应式、代理数据源与 Long 主键字符串化，新增 `views/lowcode/data-model`、`views/lowcode/package`、`ReleaseHistoryDrawer.vue`、`views/workflow/designer` 四页（views 73→**77**），单测 108 文件/**988** 用例全绿、E2E 13 spec（Chromium 38 通过）、版本仍 1.3.0；`736b9fb` FE-043 docs 一级目录收敛为 13 个、图表按类型分子目录（48 对现行 + 22 对归档，SVG/MMD 各 70）、scripts 归并 6 组，`docs/` Markdown 147→**150**（文件 287→**291**）。

- 12-24（**FE-041 巨型 SFC 拆分与 WebKit 浏览器矩阵**）：`schema.ts`（1103→508）拆出 `schemaParser.ts`；`monitor/dashboard/index.vue`（1217→547）拆出 `useDashboardCharts`/`dashboardFormat`/`dashboard.css`；`system/generator/index.vue`（1181→599）拆出管理/向导两个 composable；`system/auth/index.vue`（945→612）拆出 4 个页签 composable；`office/organization/index.vue`（904→517）拆出部门/员工/同步 composable 与 `orgFormat`；`FileUploadEnhanced.vue`（883→758）拆出压缩纯函数与外部样式；`playwright.config.ts` 增 `webkit` project、`package.json` 增 `test:e2e:webkit`，CI 增 `e2e` job（Chromium 全量 + Firefox/WebKit 冒烟，上传 `reports/e2e` artifact）；build/lint/format/comments/90 文件 798 用例与三浏览器矩阵全绿，记录 `docs/records/2026-12-24-fe041-split-large-components-and-browser-matrix.md`。

- 12-23（**FE-040 全量评审整改 F1–F3**）：F1 新增 `eslint.config.mjs`（ESLint 9 flat config，存量 warn 暴露）与 `.prettierrc.json`，`package.json` 增 `lint`/`lint:fix`/`format:check`，CI build job 接入 lint/check:comments/format:check；F2 新增 `src/utils/logger.ts`（debug/info 仅 DEV 输出），20 个生产源文件 65 处 `console.*` 收敛为 `logger.*`，`performance.spec.ts` 同步断言；F3 抽离 `src/utils/knowledge-highlight.ts`（先全量转义仅放行 `<em>`）并补 4 条安全单测、CI 增信息性 `dependency-audit` job、`test:report` 刷新报告。单元测试文件 89→**90**（32 `*.test.ts` + 58 `*.spec.ts`）/**798** 用例全绿（`npm run test:report`，行覆盖 77.7%、分支 68.05%）；E2E 10 spec / **33** 用例（Chromium 全量 + Firefox 冒烟）；测试报告不再入库（CI artifact 归档），`format:check` 全量覆盖 `src`/`e2e`；`docs/` 文件 285→**286**（Markdown 145→**146**），交付九篇基线回填 `1b87dd9`；巨型 SFC 拆分与 E2E 浏览器矩阵登记 FE-041（待规划）；版本仍 1.3.0。

- 12-19（**FE-039 低代码可视化设计器、运行期数据源与路由权限**）：`1a6ce32` 新增 `FieldPalette`/`FieldPropertyPanel` 与 `designer-model`（索引越界保护、字段名非空唯一、控件专属属性），两个设计器改为物料/属性/排序/预览可视化编辑并保留高级 JSON；`SchemaPage` 优先级改为显式 api > preview > dataSource，新增 `lowcodeDataSource`（分页映射、records/list 归一、`{id}` 占位、仅显式配置 toggleStatus）；新增 `permissionGuard`（fail-closed）与 `Forbidden.vue` 403；`baa57b7` 视图注册表放行 `lowcode/components`；`8ef8c76` 刷新单测/覆盖率/E2E 报告；`dce590b` 评审/交付记录/八件套与任务盘收口（独立 R5 首轮 REQUEST_CHANGES 2 项在后端 → 复验 APPROVE_WITH_NITS）。单元测试文件 86→**89**（32 `*.test.ts` + 57 `*.spec.ts`，2026-12-19 实测 **794** 用例全绿）；E2E 10 spec / **33** 用例；`src/views` 70→**73**、`docs/` 文件 283→**285**（Markdown 143→**145**）；版本仍 1.3.0。
- 12-18～12-19（**FE-038 低代码平台前端元数据管理/设计器/运行时渲染**）：`df49974` 新增 `api/lowcode.ts`（17 个函数对接 `/admin-api/v1/lowcode`）、`components/pro/schema.ts` 表单/页面 Schema 白名单反序列化、`SchemaPage.vue` 渲染封装与 `views/lowcode/{form,page,form-designer,page-designer,render}.vue` 五页，`router/dynamic.ts` 增 `toPublishedPageRoutes` 注册已发布页面动态路由，`constants/permissions.ts` 补 10 个权限码；`2c1ae24` 采纳 R5 建议修（数组标量 null 对齐、乐观锁 version 回传、报告归一化）；`af45f53`/`0f8c364`/`1cb2a4a`/`5df527e` 同步规格/交付记录/R5 复核/任务盘关闭与知识快照；`src/views` 65→**70**（业务目录 15→**16**）、`src/api` 40→**41**、`*.test.ts` 31→**32**、`*.spec.ts` 49→**54**（单元测试文件 **86** 个 / 776 用例；E2E 9→**10 spec / 29 用例**）、`docs/` Markdown 140→**143**（文件 280→**283**）；图表资产仍 48 对；`config/architecture-baseline.json` 基线同步（testFiles=86 / testCases=776 / e2eSpecs=10 / e2eCases=29 / pagesTotal=70）。
- 12-14～12-17（**FE-037 中台/DDD 模板化重构 W3–W6 与类型/schema 化**）：`d2b76c1` 增强 schema 渲染器（ProPage/ProForm/ProTable、tags 控件、defaultValue/loadDetail），`data/document`、`iot/device-rule`、`monitor` 4 页、`system/job/query` 迁移为标准页，类型桶由 `types/index.ts` 拆为 16 个域文件并新增 `custom-fields` 与样例，补充组件/组合式/页面/类型回归测试与 E2E 用例（单元测试文件 71→**80**：31 `*.test.ts` + 49 `*.spec.ts`，2026-12-16 实测 720 用例全绿；E2E 9 spec / 24 用例）；`4c807c0` 补齐架构基线/契约生成/断链检查治理脚本与 CI `arch-baseline` job；`475e247` 交付 FE-037 规格/方案/记录/复核文档与 9 对 `mp-review` 图表，`docs/` 文件 255→**280**（Markdown 133→**140**）、图表 39→**48 对**（43 现行 + 5 历史证据）；`src/views` 仍 65、`src/api` 仍 40、`*.test.ts` 仍 31。
- 12-05（**交付就绪整改 + 1.3.0 基线**）：治理登记 `docs/07-commercial/delivery` 与 `MEMORY-CARD` 门面例外；治理规范升 **v1.4**；FE-034 状态统一「部分实施（W1/W2/W5 已合入，W3/W4/W6 未执行）」；图表口径 36→**39 对**；契约测试口径改「31 文件 / 同名 30 模块 / `src/api/*.test.ts` 直接触达 38 / `auth-config`+`oauth2` 由 utils 覆盖」；CI 增单测 job、`.containerignore` 排除 `.runtime` 私钥与日志、`engines` 对齐 Vitest 5；新增 `package-release.sh` 与 `release-notes-1.3.0.md`；**恢复附录 A 冻结区**（`b9ae085` 曾就地改动两行致哈希漂移，已按 `a79e202` 还原 `9e9f3cda…`）；版本 **1.3.0**、CHANGELOG 归档 `[1.3.0] — 2026-12`、tag `v1.3.0`。`docs/` 文件 251→**255**（md 129→**133**，含 12-05 追加的契约审计记录）。台账 #160–#163、#167。
- 12-04（**交付文档集补齐**）：新增 `docs/07-commercial/delivery` 八件套（README + 交付范围与基线、交付物清单、需求追踪矩阵、质量与验证计划、风险登记册、变更与配置控制、验收方案、交付交接清单），口径对照后端 `apex-scaffold` 的 `docs/08-project-management/delivery/` 并按本仓实测改写；新增根门面 `CODE_OF_CONDUCT.md`、`SECURITY.md`（联系方式留业主填写占位）与 `.github/PULL_REQUEST_TEMPLATE.md`、`.github/ISSUE_TEMPLATE/{bug_report,feature_request}.md`；`check-doc-layout.sh` 白名单增 `delivery` 与两个根文件，`docs/README.md` 增交付导航/总览行/结构树；`docs/` Markdown 119→**129**、文件 241→**251**、一级目录 13→**14**；`src/`、`e2e/`、`package.json` 零改动。台账 #159。
- 12-03（**目录归位合规审计 + 受控归位**）：以治理规范 v1.3 为基准复核全仓 docs/scripts/configs 布局（机器校验全 strict 0 项），内容级逐文件职责比对发现 2 处偏差并归位——`docs/01-guides/auth-tenant-adaptation.md`（评审结论）→ `docs/reviews`、`docs/01-guides/config-maintenance-coverage.md`（覆盖基线）→ `docs/reference`，`git mv` 不改名，新增 `docs/01-guides/MIGRATED.md` 指针；同批更新 8 处活文档引用与三个目录 README 索引（CHANGELOG/archived 历史条目 §3.6 豁免不改）；配置一致性审计零偏差（.env/env.d.ts/运行时三方一致、scripts 四方一致）；新增 [归位审计评审](docs/reviews/2026-12-03-layout-compliance-audit-review.md) 与 [迁移留痕](docs/records/2026-12-03-docs-layout-compliance-audit.md)。`docs/01-guides` 5→**3** 篇指南；零 `src/` 零配置改动；`docs/` 文件 241（md 119）。台账 #158。
- 12-03（**文档/脚本/配置全量对齐代码实现**）：修正 8 处陈旧口径——`AGENTS.md` §0.10 勘误表与 §9（66/486→**71/610**、E2E 3→**9 spec/21 用例**、API 契约「39 全有」→「40 中 31」）、`docs/reference/testing.md`（计数 + CI「无」→ 已配置 `ci.yml` 治理/构建门禁 + 覆盖率双口径实测回填）、`docs/02-architecture/overview.md` §7、`docs/README.md`（图表 36→**39 对**、E2E 9 spec）、`docs/diagrams/README.md`（39 对 + 补 FE-034 规格/计划 3 张图清单）、`docs/specs/project-governance.md` §9.4 快照（docs 237 文件 = md 115 / svg 61 / mmd 61）、`MEMORY-CARD.md` §3；同步测试代码：`e2e/pro-page.spec.ts` 状态标签 locator 与 FE-034 渲染器行内「停用/启用」toggle 按钮对齐（strict mode 冲突修复）。重新生成 `reports/unit|coverage|e2e` 产物并新增[测试报告（2026-12-03）](docs/archive/project-reports/test-report-2026-12-03.md)。实测 **71 文件 / 610 用例全绿、E2E 21/21、vue-tsc 0、build 36.66s**；覆盖率默认口径行 81.16% / 全量口径行 20.83%。台账 #157。
- 12-01～12-02（**FE-034 页面模版化 + FE-035 datetime 契约**）：`0b40935` 收敛页面模版化与权限常量配置、`cf1d7f2` 同步 FE-034 规格/计划/图表与任务台账、`159b880` 修复 `visibleWhen` 空实现与状态文案回退（R5 hotfix）、`9521fb4` 回写实施状态；`c45e32e` 日志/会话/监控响应新增 datetime 并下线旧 OAuth2 页签、`06c92bd` 同步 FE-035 契约与任务卡；`de8d61f` 权限码管理按钮对齐后端 `system:permission:*`、`8c8cab7` 私有目录检查放行合规指针文件。`docs/` Markdown 110→**115**（5 篇：`docs/specs|plans|records`）；`src/views` 仍 **65**、`src/api` 仍 **40**、`*.test.ts` 仍 **31**。
- 11-28（**FE-033 文档治理与图表重制**）：治理规范升 **v1.3**（§3.2 受控归位五项准入、§3.5 允许重制 + `_legacy/` 归档）；`AGENTS.md` 第 0 章新增 **§0.10 附录 A 事实勘误表**，附录 A 正文冻结不变（700 行哈希 `9e9f3cda…` 复验通过）；`docs/` 受控归位 4 文件 + 3 对图表资产随名迁移；**图表 27 对全量重制 + 新增 9 张专题图**，根下共 **36 对（31 现行 + 5 历史证据）**；旧版 22 对入 `docs/archive/diagrams`（5 张 `archived-*` 刻意不重制）；`scripts/` 补总索引 + 7 子目录 README。`docs/` 文件 161→**226**、Markdown 107→**110**、图表资产 27→**36 对**；`src/views` 仍 **65**、`src/api` 仍 **40**、`*.test.ts` 仍 **31**（`src/` 零改动）；测试实测 **68 文件 / 592 用例全绿**。
- 11-24～11-25（发布聚合与请求缓存修复）：`8a839cb` 发布工作区更新，新增 6 篇 `docs/specs|plans|records|reviews` 文档（11-23 前端韧性方案、API 契约矩阵、FE-030 Wave A 基线与测试报告、任务归属交接），`docs/` Markdown 98→**104**；`748a8f6` 澄清历史 AI 缓存引用口径；`71d8230` 修复 `utils` 请求缓存并发缺陷（仅 `src/utils`，页面与接口文件数不变）。`src/views` 仍 **65**、`src/api` 仍 **40**、`*.test.ts` 仍 **31**。
- 11-19～11-21（全栈联调与记忆同步）：`a0be46bb`/`52a4e5c` 提交全栈联调验证变更（容器化与联调脚本收口）、`f41e385` 隔离 Podman 验证、`aec9c44` 登记三仓全栈分支同步留痕，新增 `docs/specs/2026-11-18-fullstack-integration.md`、`docs/records/2026-11-19-fullstack-integration.md`、`docs/records/2026-11-19-api-route-matrix.md`，`docs/` Markdown 95→**98**；`src/views` 仍 **65**、`src/api` 仍 **40**、`*.test.ts` 仍 **31**。
- 11-18（注释评审 + 死代码清理 + 复核收口）：`38e23fc` 全仓注释质量评审整改（仅注释行，零逻辑变更）；`62855d2` 清理范围外死代码并修复无效加载态，删除 0 引用页 `views/workflow/components/TaskActions.vue`，`src/views` 66→**65**（业务目录仍 15、`src/api` 仍 **40**、`*.test.ts` 仍 **31**）；`c611f56`～`93bd38f`/`371095d`/`f03bb68` 登记 FE-026/027/028 复核要点、三卡置「已完成」并将协作规则升级 v1.2，新增 `docs/reviews/2026-11-18-fe026-028-review.md`、`docs/records/2026-11-18-comment-quality-audit.md`，`docs/` Markdown 93→**95**。

- 11-17（联调契约修复）：`8ab7d22` 登记 FE-026 联调任务/方案/记录与契约口径，`docs/` Markdown 91→**93**（`docs/specs`、`docs/records` 各 1 篇 `2026-11-17-integration-contract-repair.md`）；`331158d` 按真实后端契约对齐办公审批/日历与用户状态（`api/office-approval.ts`、`api/office-calendar.ts` 及对应 `*.test.ts`、`views/office/{approval,calendar}`、`views/system/user`），`src/views` 仍 **66**、`src/api` 仍 **40**、`*.test.ts` 仍 **31**。
- 11-16（治理批次 + 目录规范化）：`856e370` 测试报告分层 + `docs/` 目录总览 + 结构自检脚本，`docs/` Markdown 46→**91**（新增 `notes/`、`plans/`、`records/`、`reviews/`、`specs/`、`tasks/` 等治理目录）；`548d1c2` 删除 0 引用遗留页 `views/office/components/PlatformSelector.vue`，`src/views` 67→**66**（业务目录仍 15、`src/api` 仍 40、`*.test.ts` 仍 31）。同批 `7d46a81`/`02421f4`/`16af104` 将 TypeScript `any` 收敛至 0。
- 11-14（`1efc3cf` 知识库前端）：新增 `api/knowledge.ts`（知识空间/文档/检索/问答四组接口，含 `/admin-api/v1/kb/**` 管理与 `/api/v1/kb/**` 用户侧）与 `views/knowledge/{space,document,search,chat}` 四页，`src/types/index.ts` 补 88 行类型、`router/dynamic.ts` 注册 4 条路由；`src/views` 63→**67**、`src/api` 39→**40**、`*.test.ts` 30→**31**，业务目录 14→**15**。同日 `b67a152` 补 11-13 会话备注（`docs/` 44→46 计数说明）。
- 11-13（四任务整改：文档对齐 + 测试体系 + 图谱 + 注释）：**文档**清理幽灵端点（api/README MFA 5 项、同步向导 2 函数、IP `removeIpRuleByAddress`、`/inbox/cursor` 口径、CHANGELOG TraceQuery）；**测试** 28→**65** 文件 / 221→**475** 用例（39 个 API 模块契约全覆盖 + utils/stores/composables/组件补齐），首建 Playwright E2E（`playwright.config.ts` + `e2e/`，6 条打桩用例，`npm run test:e2e`）、Lighthouse（`test:perf`，静态基线 perf 95）与 autocannon 压测（`test:stress`，devDep 新增 autocannon）；**图谱**新增 `docs/02-architecture/domain-and-state-diagrams.md`（类图 + 工作流/租户/绑定三状态机 + 我的事项与数据总览时序图）；**注释**补 `useAgenda.ts` 头注等 3 处，`check:comments` 213 文件全绿。`docs/` Markdown 44→**46**（测试报告与领域状态图两篇）。报告见 [测试报告（2026-11-13）](docs/archive/project-reports/test-report-2026-11-13.md)。
- 11-12（`595bee8` 数据总览与我的事项）：数据总览登记三源字段中文映射 `FIELD_LABELS` 与字节格式化、聚合失败改区块级失败态可重试、图表改分类统计柱状图；新增 `composables/useAgenda.ts` + `views/dashboard/components/AgendaPanel.vue`（五域并行加载、失败隔离、单域重试），`src/views` 62→**63**；办公控制台绑定统计改走 `/bindings/page` 读真实 total；`docs/` Markdown 41→**44**（聚合评审、优化方案、字段映射方案三篇归档）。
- 11-11（`c75622b` 文档对齐）：以 `696dd00` 代码为基线，对齐全仓 `docs/`、脚本与配置；`docs/` Markdown 38→41（新增 11-10 中台整改调整方案、上线检查清单、评审报告三篇归档）。代码无功能变更。
- 11-10（`696dd00` 中台整改与上线前校验）：**套餐 features 空集合改「未订阅」语义**（全量须显式提交目录全部编码，租户开通套餐必选、去掉手输编码）；**上传组件与通知 SSE 统一经 `api-base.ts#apiUrl` 拼接**（跨域部署正确指向网关）；`showError` 对授权类 403 追加能力运营页引导、AdminLayout 顶栏加「未获得权限码」告警；Nginx 补 20m 请求体上限、产物目录缓存与安全头、consent 仅 POST 反代、SSE/WS 精确匹配；新增 `scripts/test/verify/post-deploy-check.sh`（C1–C13，`npm run verify:deploy`）。详见 [上线检查清单](docs/archive/project-reports/frontend-middle-platform-go-live-checklist-2026-11-10.md)。
- 11-08（二批）：**通知中心 SSE 接入**（api/notification.ts + utils/notification-stream.ts fetch 流式客户端 + NotificationCenter 面板）；E2E 拉起真实环境验证并修复后端三处 SSE 阻断（Sinks autoCancel、网关 notification-stream 路由、NettyConfig 读超时边界，均 apex-scaffold）；`nginx -t` 容器内通过。SSE 请求必须带 `Accept: text/event-stream`。
- 11-08：前后端路由端点评审落地——修复代理缺口（vite/nginx 补 `/auth/v1|v2`、`/integration/v1`、`/oauth2/consent` POST）与后端网关死角（`/admin-api/v1/message-templates/**`，apex-scaffold）；构建优化：EP 按需引入 + ECharts 按需注册（JS 2988→2236 KB，-25%）、79 处错误提示统一 `showError`。详见 [评审报告](docs/archive/project-reports/frontend-backend-review-2026-11-08.md)。
- 11-07：`d381de0` 修正分片状态查询路径，落地前后端对照评审文档。
- 11-05：办公平台 API 层重构——`office.ts` / `office-new.ts` 拆为 `office-platform.ts`（平台标识+登录回调+应用配置+绑定审批+组织同步）、`office-approval.ts`、`office-calendar.ts`、`office-document.ts`；`OfficePlatform` 与 `PLATFORM_NAMES` 收敛为单一定义。同步全仓注释整改、清理死类型与连续空行。
- 11-03 提交 `d839a04`（29 文件 / +5140）：新增租户套餐、能力运营、开放平台、集成中心、物联网、统一通知、在线会话、OAuth2 授权同意页，并接入 MFA 二步登录。
- 11-02 交付（已在库）：MFA 二步登录、OAuth2 consent 匿名页（public + 登录回跳）、在线会话页、租户套餐页、开放应用页、能力目录与用量页、统一通知页、集成中心（连接器+凭据）、IoT 设备页（影子/遥测/命令下发与历史）与规则页、工作台数据总览。
- 后端同批补齐（apex-scaffold）：网关路由（integration 独立路由 + `/api/v2/**` 逐前缀显式覆盖，dev/prod/Nacos + 契约测试）、`GET /api/v1/open-apps/scopes`、`GET /api/v2/overview`、IoT 规则分页/影子/命令端点、V85 权限种子与 V86/V87 菜单与业务种子。
- 已知能力缺口：**业务侧无租户切换器**（登录态绑定单一租户，仅平台侧有租户台账页）；`office` Store 无调用点；`generator` 历史回滚无前端入口；IoT 影子 desired 写接口后端未实现。

## 8. 指针

| 想知道 | 去哪 |
| --- | --- |
| 开发入口与全部约束 | `AGENTS.md`（§1 约束、§10 排障表） |
| 项目知识库 | `docs/reference/ai-knowledge/README.md` |
| 后端契约源 | `/Users/work/apex-scaffold` 的 Router/Handler 与 `docs/03-api/API_ROUTES.md` |
| 认证与路由详解 | `docs/02-architecture/auth-and-routing.md` |
| 接口文档索引 | `docs/03-api/README.md` |
| 部署与代理 | `docs/01-guides/deployment.md`、`vite.config.ts`、`container/nginx.conf` |
| **变更流水台账（每次改动登记）** | `docs/reference/ai-knowledge/04-change-memory.md` |

## 9. 维护规则

- 结构变化（新增业务目录、契约前缀变更、新增构建/校验脚本）当天更新本卡。
- **变更必登记**：任何改动都要在 `docs/reference/ai-knowledge/04-change-memory.md` 追加一条（六字段：日期/类型/摘要/提交/证据/影响面），提交信息末行写 `memory: 04-change-memory.md#<条目>`；规则见 `docs/specs/project-governance.md` §5.4。
- 与后端契约相关的结论，必须能指到具体 Router 或 `src/api/*.ts`。
- 本卡只留结论与指针，细节写 `AGENTS.md` 与 `docs/`。
