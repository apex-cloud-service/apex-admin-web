# 更新日志（Changelog）

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 格式，版本号遵循语义化版本（SemVer）。

## [Unreleased]

（暂无）

## [1.3.0] — 2026-12

### Added
- 交付文档集 `docs/07-commercial/delivery` 八件套（交付范围与基线、交付物清单、需求追踪矩阵、质量与验证计划、风险登记册、变更与配置控制、验收方案、交付交接清单）+ 版本发布说明 `release-notes-1.3.0.md`
- 客户交付类文件：`CODE_OF_CONDUCT.md`、`SECURITY.md`、`.github/PULL_REQUEST_TEMPLATE.md`、`.github/ISSUE_TEMPLATE/{bug_report,feature_request}.md`
- 源码交付包脚本 `scripts/build/package-release.sh`（`git archive` + SHA-256 + 包内 `.env` 白名单校验）
- CI 增加单测 job（`npx vitest run`）与 `permissions: contents: read`、`concurrency`
- 统一权限认证与多租户适配：登录可选 `tenantId` 租户匹配声明（登录页租户输入由 `VITE_AUTH_TENANT_ENABLED` 控制，默认关闭）、租户 ID 会话存取（`apex.admin.tenant-id`）、请求层条件附带 `X-Tenant-Id` 头；评审结论见 `docs/reviews/auth-tenant-adaptation.md`
- 认证配置管理模块（`src/api/auth-config.ts`、`views/system/auth`）：JWT/OAuth2 客户端/权限码/会话/安全策略/登录尝试管理
- SSO 单点登录模块（`src/api/sso.ts`、`views/system/sso`）：SAML/CAS/LDAP/OAuth2/OIDC 提供商、会话、审计
- 代码生成器模块（`src/api/generator.ts`、`views/system/generator`）
- 办公平台集成（飞书/钉钉/企微）：消息/审批/日历/文档/配置/绑定/控制台/组织同步页面与分层的 `office-*` API 模块
- 租户台账/套餐/能力运营、开放平台、集成中心、物联网、统一通知、在线会话、知识库与数据总览
- FE-034 页面模板化：schema 渲染器（`ProSearch`/`ProTable`/`ProForm`/`ProPage`）、`useCrudPage`、权限码常量表、`VIEW_REGISTRY` 一致性守卫（W1/W2/W5）
- FE-035 日期时间响应兼容迁移（新增 `datetime`，兼容旧消费者）
- 令牌无感刷新（`src/utils/request.ts`）：401 单次重放、并发共享刷新、`x-new-access-token` 头支持
- 请求层契约单测（`src/utils/__tests__/`：request/oauth2/auth-config/validate）
- 工程化脚本：性能审计（`scripts/test/performance`）、依赖安全扫描（`scripts/ci/security/security-scan.sh`）、OpenAPI 生成（`npm run generate:api`）
- 文档体系补齐：架构文档（`docs/02-architecture`）、API 接口目录（`docs/03-api`）、测试指南与工具库参考（`docs/reference`）
- 功能配置与数据维护盘点：JWT 配置测试（`POST /admin-api/v1/auth/config/jwt/test`，认证配置页"测试配置"弹窗）；覆盖说明见 `docs/reference/config-maintenance-coverage.md`

### Changed
- 版本号升至 `1.3.0`；`engines.node` 对齐 Vitest 5 要求（`^22.12 || ^24 || >=26`）
- 交付文档与治理登记同步：`AGENTS.md` 0.2 登记 `docs/07-commercial/delivery`、治理规范升 v1.4、图表口径校正为 39 对
- `.containerignore` 排除 `.runtime`（本地私钥）、`logs`、`reports`、`test-results` 与 AI 私有目录；`.gitignore` 补 `.freebuff/`
- `CONTRIBUTING.md` 分支口径改为 `dev`（远端默认 `master`）；`reports/README.md` 修正覆盖率命令

### Fixed
- 代码生成器模块与后端 `GeneratorAdminRouter` 对齐：`generateCode` 改为 `POST /generator/configs/{id}/generate`（原 `/generate` 为不存在的端点）、`listGenerateHistory` 改为按配置 `GET /generator/configs/{id}/history`、`testDataSourceConnection` 改为按已保存数据源 ID `POST /generator/datasources/{id}/test`；移除后端未提供的代码预览、模板管理、历史回滚封装及页面入口（原按钮会 404）
- 文件上传组件与登录页面的类型问题（aa375a3）
- 办公平台授权回调页 `/office/callback` 此前未注册路由导致不可达，已补注册为静态路由（public），与 `office/callback.vue` 头注释及 AGENTS.md 静态路由清单对齐
- 交付文档事实修正：需求追踪矩阵的契约测试覆盖口径、`.env.production` 交付模板表述、治理脚本数量（6 个 + 自测）
- FE-034 状态口径统一为「部分实施（W1/W2/W5 已合入；W3/W4/W6 未执行）」

## [1.2.0] — 2026-09

> 对应提交 c119674（项目结构重组 + 办公平台功能）前后的功能集合。

### Added
- OAuth2 第三方登录（PKCE S256 + 一次性 state）（0b8b95a）
- Mock 数据服务，支持前端独立开发（1e589e9）
- 文档管理与图表管理功能模块（8b5d75b）
- 数据库配置采集页（连接测试/部署配置生成）

### Changed
- 项目结构重组，文档目录归档整理（c119674、4597c87、d9420ac）
- TypeScript 类型系统完善（f3056de）

## [1.1.0]

### Added
- 文件上传组件：`FileUpload`（基础）与 `FileUploadEnhanced`（拖拽/粘贴/裁剪/压缩/进度）（4d7641c、78409a5、6944cde）
- 上传演示页面与静态路由（7c4fc70）

## [1.0.0]

### Added
- 管理后台基座：Vue 3 + Vite 6 + TypeScript + Pinia + Element Plus
- 账号密码登录（图形验证码）、菜单驱动动态路由（VIEW_REGISTRY）、按钮权限指令
- 系统管理（用户/角色/菜单/部门/字典/参数/定时任务）、监控（日志/在线用户/大盘）
- 工作流监控、全局搜索（Meilisearch）、AdminLayout 布局

---

**维护约定**：每次发版前由开发者补充本文件；`Unreleased` 段落随手记录，避免发版时回忆。
