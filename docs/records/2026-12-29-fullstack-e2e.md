# 2026-12-29 前后端全功能联调记录（FE-044 / BE-123）

## 范围与口径

- 范围：`apex-scaffold` 与 `apex-admin-web` 全部页面、独立路由与 `src/api/*.ts` 模块的真实后端联调。
- 环境：独立 Podman 全栈临时栈（项目 `apex-fe029-verify`，空库 Flyway、MySQL/Redis tmpfs，动态端口），不触碰本机既有 8082 等服务与数据；结束自动清理容器与网络。
- 禁止项：不使用 `page.route` 打桩、不自签 JWT、不跳过真实登录；外部依赖本地可起则真起，缺凭据/不可达项显式 `BLOCKED`。
- 账号：`admin / admin123`，租户 `default`，验证码 `1234`。

## 编排与用例资产

- 隔离编排：`scripts/test/integration/podman-verify.sh --fullstack`，补充聚合（8098）、任务代理（8095）、脱敏（8096）、知识库（8100）与 Meilisearch；新增 `podman-verify-fullstack.yml`（仅暴露前端 127.0.0.1 动态端口）。
- 授权材料：`prepare-authorization.sh --materials-only` 在栈启动前生成临时材料；权限与办公收件人夹具 `fullstack-permissions.sql` 自动执行（仅空库 tmpfs 隔离栈）。
- 真实后端套件：`playwright.real.config.ts` + `e2e/real-backend/`（13 个 spec，覆盖登录/会话、动态菜单、逐页巡检、系统/治理/工作流/办公/数据文件/低代码/集成/知识库，共 29 条用例）。
- 覆盖校验与报告：`check-real-backend-coverage.mjs`（views=61、apis=41、routes=9、specs=13、blocked=5）、`report-real-backend.mjs` 生成 `reports/e2e-real/coverage-matrix.{md,json}`。

## 联调发现并修复的缺陷

### 前端（`apex-admin-web`）

- `src/router/index.ts`：补齐用户下拉 `/profile` 隐藏路由，消除跳转 404。
- `src/router/dynamic.ts`：兼容历史菜单组件名（`system/auth-config/index`、含前导斜杠的 `/system/oauth2-clients/index`）映射至认证配置视图；`src/router/__tests__/dynamic.spec.ts` 增加回归用例。
- `src/layouts/AdminLayout.vue`、`src/stores/user.ts`、`src/api/auth.ts`：退出登录改为先本地清理并使用显式令牌头完成服务端撤销、立即 `replace` 到登录页，避免真实认证中心 RS256 令牌登出 500/停留工作台。
- `playwright.config.ts`：模拟 E2E 排除 `e2e/real-backend/**`，避免真实后端用例误入打桩套件；`package.json` 增加 `check:e2e:coverage`、`test:e2e:real` 走全栈入口。

### 后端（`apex-scaffold`，对应 BE-123）

- 文件域 `DocumentServiceImpl`/`ChartServiceImpl`：`TenantContext.currentTenantIdReactive()` 修复创建静默空响应。
- 知识库/文件/办公/集成/工作流/系统相关响应 DTO 与连接器领域模型：Long 雪花 ID 使用 `ToStringSerializer`，消除前端 `>2^53` 精度丢失导致更新/删除 404。
- `OpenAppAdminHandler`、`ConnectorConfigRepositoryImpl`：补齐功能处理器与仓储 MyBatis 调用的租户上下文，修复开放应用列表 500 与连接器配置接口 500。
- `OverviewPermissionChecker` + `IdentityRelayAuthenticationFilter`：内部权限校验透传内部租户头，概览身份改用系统 `accountId` 主体，修复 `/api/v2/overview` 403。
- `SearchService`/`SearchRepository`/`MeilisearchAdapter`：统一搜索租户参数改为字符串租户编码，修复 `default` 租户触发 `NumberFormatException` 400。
- `JwtConfigDTO`/`SecurityPolicyDTO`/`SessionConfigDTO`：`tenantId` 由 `Long` 修正为 `String` 租户编码，消除空库配置读取 400。
- `AuthHandler`/`AuthService`：登出使用 `TokenVerifier` 验签后主体/会话标识撤销，兼容认证中心 RS256 令牌并保持旧签名接口测试；`JwtAuthenticationFilter` 放行内部权限路径（内部签名过滤器仍校验）。

## 验证结果

- 真实后端隔离全栈（fresh 空库，run13）：**24 passed / 0 failed / 5 skipped**（2.7m）；逐页巡检 1.2m 通过。
- 覆盖校验：`npm run check:e2e:coverage` 通过（views=61, apis=41, routes=9, specs=13, blocked=5）。
- 覆盖矩阵：`reports/e2e-real/coverage-matrix.md` / `.json`（expected=24, unexpected=0, skipped=5, flaky=0）。
- 前端门禁：`npx vue-tsc --noEmit` 通过；`npm run lint` 通过；`npm run format:check` 通过；`npx vitest run` **108 文件 / 989 用例全部通过**；`npm run build` 通过（45.44s）；`node scripts/test/integration/api-route-audit.mjs` 退出 0；`npm run test:e2e` **57 passed / 0 failed / 1 skipped / 3 flaky（WebKit 重试后通过）**（7.1m）。
- 后端门禁：受影响 13 模块及依赖单测 `BUILD SUCCESS`、spotless 检查通过、红线扫描无阻断、文档治理自检 0 问题；全量回归门禁范围见后端联调记录。

## `BLOCKED` / 未覆盖边界

- 5 个外部依赖用例标记 `BLOCKED` 并跳过：Keycloak OIDC/SSO 登录、EMQX/MQTT 设备接入、Meilisearch 外部模型 RAG 问答凭据、外部对象存储、XXL/Seata 真实 TC；未用 mock 冒充通过。
- 逐页巡检验证页面可达/无白屏/无运行期异常与前端发起的真实接口请求；未对每个页面每个按钮做全路径表单提交矩阵。
- 未提交、未推送 Git；保留两仓既有未提交文档改动。
