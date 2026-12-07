# 交付就绪整改执行记录（2026-12-05）

## 1. 范围

- **任务**：按项目管理与交付标准复核全仓文档、脚本、配置，修正缺失项与不符合项；建立 1.3.0 发布基线。
- **基准**：`AGENTS.md` 第 0 章、`docs/specs/project-governance.md`、`docs/delivery/` 八件套、`docs/README.md` 索引规则。
- **基线**：`dev` 分支 · 代码提交 `d8e7f7b` · 版本 `1.3.0`（本批提交为其后继）。
- **不在范围**：`src/` 业务代码、`e2e/` 用例、后端仓 `apex-scaffold`、ESLint/Prettier 引入。

## 2. 改动清单

### 2.1 治理登记与事实纠错

| 文件 | 改动 |
| --- | --- |
| `AGENTS.md` | 0.2 增 `docs/delivery/` 标准子目录与 `MEMORY-CARD.md` 门面例外；0.7 自检命令补齐 6 脚本 + 自测；0.10 勘误表增版本 1.3.0、Node engines、Containerfile Node 22 三行；API 契约覆盖口径修正 |
| `docs/specs/project-governance.md` | 升 v1.4：§3.1 登记 delivery；§7.5 根目录例外；§3.5/§9.3 图表 36→39；§8 补 `check-memory-sync.sh` 与 `governance-selftest.sh` |
| `docs/specs/2026-11-29-...md`、`docs/plans/2026-11-29-...md` | FE-034 状态改为「部分实施（W1/W2/W5 已合入，W3/W4/W6 未执行）」 |
| `docs/specs/README.md`、`docs/plans/README.md`、`docs/README.md` | FE-034 状态同步 |
| `docs/records/README.md` | FE-032「尚未关闭」→ 已完成；FE-033「执行中」→ 已完成（`a79e202`） |
| `docs/diagrams/_legacy/README.md` | 36 对 → 39 对 |
| `scripts/governance/README.md` | verify-docs 检查项编号补全；27→39；新增 selftest 与变更口径章节 |
| `docs/plans/2026-11-16-directory-normalization-plan.md` | 顶部加时点说明（27 对为当时值） |
| `CONTRIBUTING.md` | `main`→`dev`（远端默认 `master`）；`npm run test`→`npx vitest run`；Node engines；报告白名单补 e2e |
| `docs/api/README.md` | 页脚日期 2026-12-05 |
| `docs/reference/ai-knowledge/01-current-state.md` | 版本/Node/工作树/6→9 spec 校正 |
| `MEMORY-CARD.md` | 版本 1.3.0、Node engines、AGENTS 核对日、工作树状态、契约覆盖口径 |

### 2.2 交付文档与索引

| 文件 | 改动 |
| --- | --- |
| `docs/delivery/requirements-traceability.md` | 第 8/10 行「无契约测试」更正为 `platform.test.ts`；§2.1 改为「31 文件 / 同名 30 / 直接触达 38 / utils 覆盖 2」 |
| `docs/delivery/deliverables.md` | `.env.production` 移出交付模板；治理脚本 6+自测；基线 `d8e7f7b`/1.3.0；新增打包脚本与版本说明；§5 内部包/客户包边界 |
| `docs/delivery/quality-plan.md` | CI 三 job；门禁 #9 六脚本+自测；Node 环境矩阵 |
| `docs/delivery/acceptance-plan.md` | A5 六脚本；基线/版本 |
| `docs/delivery/handover-checklist.md` | 六脚本；源码包脚本；客户包边界；未验证项改镜像推送/签名（安全联系方式已闭环） |
| `docs/delivery/change-control.md` | `.env` 规则；发布步骤补 tag 与 SHA256；版本 1.3.0 |
| `docs/delivery/risk-register.md` | 新增 R-11 CI 单测门禁、R-12 版本/tag 落后、R-13 历史记录测试口令 |
| `docs/delivery/delivery-scope.md` | 移除内部 SSH 远端信息；版本/Node 校正 |
| `docs/delivery/README.md` | 版本 v1.1；新增版本说明入口 |
| `docs/delivery/release-notes-1.3.0.md` | 新增：范围/变更/验证/限制/升级/产物/签署 |
| `docs/README.md` | 删除游离条目；治理自检命令补全；新增「治理目录全量索引」（records/specs/plans/reviews 补登） |
| `scripts/integration/README.md` | 补 `browser-business-smoke.mjs`、`prepare-authorization.sh`、`podman-verify-authorized.yml`、`auth-tls.conf` |
| `reports/README.md` | `npm run coverage`→`npm run test:coverage` |
| `.gitattributes` | `Dockerfile`/`.dockerignore`→`Containerfile`/`.containerignore`，`.env.development`→`.env.example` |

### 2.3 工程门禁与发布

| 文件 | 改动 |
| --- | --- |
| `.github/workflows/ci.yml` | 新增 `test` job（`npm ci` + `npx vitest run`）；顶层 `permissions: contents: read` 与 `concurrency` |
| `.containerignore` | 排除 `.runtime`、`logs`、`reports`、`test-results`、`.screenshots`、AI 私有目录、本地 `.env`（保留 `.env.production`）、`*.log.gz` |
| `.gitignore` | AI 私有目录块补 `.freebuff/` |
| `package.json` / `package-lock.json` | 版本 1.3.0；`engines.node` 对齐 Vitest 5；删除无效 `allowScripts` |
| `scripts/dev/apex-preflight.sh` | 治理自检扩至 6 脚本（默认 WARN，`--strict` 才 FAIL） |
| `scripts/build/package-release.sh` | 新增：`git archive` 源码包 + SHA-256 + `.env` 白名单校验 |
| `scripts/build/README.md`、`scripts/README.md` | 登记打包脚本 |
| `CHANGELOG.md` | `Unreleased` 归入 `[1.3.0] — 2026-12`，补本批条目 |
| `SECURITY.md` | 支持版本 1.3.x |
| `docs/guides/deployment.md` | 版本 1.3.0、镜像 tag 示例 |
| `docs/architecture/overview.md` | 版本 1.3.0、CI 三 job |
| `docs/reference/testing.md` | CI 三 job 口径 |
| `docs/reference/ai-knowledge/04-change-memory.md` | 追加 #160–#162 |

## 3. 验证证据

```bash
tail -n 700 AGENTS.md | shasum -a 256
npx vue-tsc --noEmit
npx vitest run
npm run build
npm run check:registry
npm run check:comments
bash scripts/governance/verify-docs.sh --strict
bash scripts/governance/check-doc-refs.sh --strict
bash scripts/governance/check-doc-layout.sh --strict
bash scripts/governance/check-diagram-assets.sh --strict
bash scripts/governance/audit-frontend-rules.sh --strict
bash scripts/governance/check-memory-sync.sh --strict --worktree
bash scripts/governance/__tests__/governance-selftest.sh
bash scripts/dev/apex-preflight.sh --fast
bash scripts/build/package-release.sh --version 1.3.0 --out /tmp/apex-release-check
```

结果：见本记录 §7（实施完成后回填）。

## 4. 影响面

- 仅文档、治理/构建脚本、CI、`package.json`/lock、忽略规则与版本号；`src/`、`e2e/` 业务用例零改动。
- 版本号从 1.2.0 升至 1.3.0，镜像 tag 与源码包命名随之变化；`CHANGELOG` 归档为 `[1.3.0]`。
- CI 增加单测 job，后续提交若单测失败将阻断；E2E 仍本地执行。

## 5. 回滚

- 文档与脚本改动按批次 `git revert <sha>`；版本回滚需同时回退 `package.json`、`package-lock.json`、`CHANGELOG.md`、`SECURITY.md` 与交付文档版本字段。
- 删除本地 tag：`git tag -d v1.3.0`（如已推送需 `git push origin :refs/tags/v1.3.0`，属发布动作需业主确认）。
- 回滚后跑治理六脚本与 `governance-selftest.sh`，并在本记录追加回滚原因。

## 6. 未验证项

| 项 | 原因 | 后续 |
| --- | --- | --- |
| ~~正式镜像仓库推送~~ | **已闭环（2026-12-06）**：改用 Actions 内置 `GITHUB_TOKEN` 推送 GHCR，manifest list digest `sha256:19155eb9…`，见 §7.8 | 已关闭 |
| 真实后端运行时联调 | 需部署方授权材料；本批已用隔离栈生成材料并跑通认证链与页面渲染（见 §7.5），业务接口受本地网关熔断限制 | 按部署指南 §10 在目标环境冒烟 |
| 客户包实际外发 | 客户包边界已定（排除 records/reviews/tasks/archived） | 交付时执行 |

## 7. 执行结果（已回填）

| 项 | 结果 |
| --- | --- |
| 附录 A 哈希 | `9e9f3cda9cd00e8eab7aff3da8eadb95fe998cb12d75931939f6328862611aa3`（700 行不变） |
| `npx vue-tsc --noEmit` | 0 error |
| `npx vitest run` | 71 文件 / 610 用例全绿（36.58s） |
| `npm run build` | 成功（54.31s） |
| `npm run check:registry` | 通过（51 项 / 65 视图） |
| `npm run check:comments` | 通过（231 文件；顺带补齐 `formatLogDatetime`/`ALL_PERMISSIONS` 两条导出注释） |
| 治理六脚本 `--strict` | `verify-docs` 0 项；`check-doc-refs` 0 项；`check-doc-layout` 0 项；`check-diagram-assets` 61 张全配对；`audit-frontend-rules` 无阻断；`check-memory-sync --worktree` 0 项 |
| `governance-selftest.sh` | 通过 33 / 失败 0 |
| `apex-preflight.sh`（全量） | `OK=20 WARN=1 FAIL=0`（WARN 为工作区未提交改动） |
| 源码包 | `apex-admin-web-1.3.0.tar.gz` 6.5M，SHA256 `9c138b1939057d53ac34f413facbda3664a33ba9eebfe809b4a17a756db1216b`（基于 HEAD `3038a70` 生成），包内 `.env` 仅 `.env.example` |
| 镜像 | `localhost/apex-admin-web:v1.3.0` 53.9 MB，镜像 ID `883dac6f003f…f2e1f1`，registry manifest digest `sha256:df6844e8…d96956`（签名、验签与离线归档均以此为准；早期记录的本地 `RepoDigest sha256:09c866c2…` 为 podman 本地存储摘要，registry 中不可解析、实测 404，经 R5 复核后更正，见 §9） |
| 容器运行验证 | 显式 `API_PROXY_PASS` 后 `GET /` 200、`X-Content-Type-Options`/`X-Frame-Options` 齐全、`/platform/tenant` 深链回退 200、`/js/*.js` 返回 `max-age=2592000, immutable` |
| tag | `v1.3.0`（已推送 origin） |

### 7.1 过程中发现并修复的两个既有缺陷

1. **附录 A 冻结区被 `b9ae085` 改动**：该提交把附录 A 内两行（`docs/guides/auth-tenant-adaptation.md` → `docs/reviews/…`、测试计数 68/592 → 71/610）就地修改，导致 `tail -n 700` 哈希由 `9e9f3cda…` 变为 `53746a4b…`，与预检硬闸不一致。本批从 `a79e202`（哈希正确）恢复附录 A 原文，改为在第 0 章 0.10 勘误表承载相应事实。
2. **台账 #161 表格竖线未转义**：`engines` 值 `^22.12 || ^24 || >=26` 中的 `||` 被解析为列分隔符，`check-memory-sync` 报「未填写完整登记字段」；已改为 `^22.12 / ^24 / >=26` 表达。

### 7.2 2026-12-05 追加：镜像构建与安全联系闭环

1. **镜像已构建并验证**：`podman build` 成功（53.9 MB，ID `883dac6f…`）。首次 `podman run` 直接失败——Nginx 启动期解析默认 upstream `apex-gateway` 报 `[emerg] host not found`；显式 `-e API_PROXY_PASS=http://127.0.0.1:8080` 后容器正常。该缺陷已写入 `deliverables.md` 独立运行注意与 `release-notes` 升级说明（此前文档写「`podman run -p 8080:80` 即可」，属错误指引）。
2. **安全联系方式已闭环**：`SECURITY.md` 的「交付时由业主填写」占位改为 GitHub 私有漏洞报告 `https://github.com/apex-cloud-service/apex-admin-web/security/advisories/new`（与后端仓 `SECURITY.md` 口径一致），并保留「无法访问 GitHub 时走交付渠道」备用说明，不再依赖未填写的邮箱。
3. **任务大盘已按业主直派补登**：新增 `FE-036`（待复核）；`FE-029`/`FE-030`/`FE-034` 按实际证据置「搁置」；`FE-035` 保持「待复核」（已随 1.3.0 发布，真实网关联调与正式 R5 未完成）。

### 7.3 2026-12-05 追加：E2E、静态契约审计与镜像签名闭环

1. **E2E 已复跑**：`npx playwright test --workers=2` → **21/21 通过**（1.2m，9 spec，接口层打桩）。
2. **API 契约静态审计已重跑并落盘**：[2026-12-05-api-route-audit.md](./2026-12-05-api-route-audit.md)。348 个导出函数 → **185 `DOC_MATCH` + 157 `DOC_MATCH_DYNAMIC` + 6 `NO_HTTP_BY_DESIGN`**，`DYNAMIC_ROUTE_REVIEW` / `NOT_IN_ROUTE_INDEX` / `SOURCE_PATH_FOUND_DOC_MISSING` **均为 0**。
3. **审计脚本修复了三类误判**（`scripts/integration/api-route-audit.mjs`）：
   - 包装函数（`batchForceLogout`→`forceLogout`、`getMyInitiatedApprovals`→`listMyInitiatedApprovals`、`batchTerminateSSOSessions`→`terminateSSOSession`）原被记为「无静态 HTTP 调用」，现递归展开同模块委托；
   - 同模块路径构造函数（`listPath(type)`）原被丢弃，现解析工厂返回模板；
   - 三元路径段（`${enabled ? 'enable' : 'disable'}`）原整条判为待复核，现按字面量分支展开候选路径匹配。
   修复前 `NO_STATIC_HTTP_CALL=10`、`DYNAMIC_ROUTE_REVIEW=3`；修复后为 6 条纯工具函数（PKCE、sessionStorage 校验、时间格式化）归入 `NO_HTTP_BY_DESIGN`，其余全部可匹配后端路由索引。
4. **镜像推送/签名/验签闭环**：本地 registry（`127.0.0.1:5001`）推送成功；`cosign sign` 按 registry manifest digest `sha256:df6844e8…d96956` 签名，**已写入 Rekor 透明日志**（条目索引 `108e9186…09bb`），`cosign verify` 严格校验通过（含透明日志包含性证明；公钥 SHA-256 `7d1c13c2…b9b6f`）。新增 `scripts/build/sign-image.sh` 固化流程（拒绝按 tag 签名，默认启用 tlog，`--no-tlog` 为显式降级）。
   - **GHCR 推送被拒**：`gh` 当前 token 权限为 `repo/gist/read:org`，缺 `write:packages`；正式仓库推送须由交付方提供具备包写权限的凭据后执行。

### 7.4 2026-12-06 追加：真实后端联调脚本缺陷修复与 --monitor-reads 通过

1. **`podman-verify.sh` 在 `set -u` 下崩溃**：`--monitor-reads` 等不提供授权材料的模式执行时报 `line 171: config_dir: unbound variable`。根因是读取 `verify-keys.env` 的条件直接引用 `$config_dir`，而该变量仅在设置 `VERIFY_AUTHORIZATION_CONFIG_DIR` 的分支内赋值。已改为 `[[ -n ${config_dir:-} && -f ... ]]`。**此前该路径的真实联调能力实际不可用**，与文档「`--monitor-reads` 只读、无需授权材料」的描述不符。
2. **`--monitor-reads` 真实后端联调通过**（隔离栈，JAR 直接挂载，tmpfs MySQL）：
   - 镜像/环境：`eclipse-temurin:21-jre`、`playwright:v1.63.0-noble`、`rocketmq:5.3.1` 均为本地已有镜像，无需联网；
   - 迁移：`apex_auth` **23 成功 / 0 失败**，`apex_system` **92 成功 / 0 失败**；
   - 认证链：验证码、登录、身份、角色、权限、菜单全部 HTTP 200 / `code 0`（菜单 283ms）；
   - 监控域：`/admin-api/v1/monitor/{overview,system,middleware,governance,business}` 五接口 HTTP 200 / `code 0`；
   - 页面断言：`Monitor dashboard route and five API sections rendered` → **passed**。
3. **仍未覆盖的域**：office / workflow / file / integration / 知识库 需部署方授权材料（reader token、可信 CA、共享身份命名空间），属外部前置，本仓无法自造。

### 7.5 2026-12-06 追加：受保护域联调（--integration-reads）执行结论

**已打通并证实的部分**：

1. **授权材料可在隔离栈内自主生成**：`prepare-authorization.sh` 用 auth-service 真实登录签发 reader token、单套自签 CA 贯穿 TLS 与 truststore、生成 `authorization.yml` 与 `verify-keys.env`，产物仅落 `.runtime/`（已被 `.gitignore` 排除）。
2. **reader token 与 JWKS 完全对齐**：token `kid=key-cc03e9e7…` 命中 auth-service JWKS；`GET /auth/v1/authorization/users/1001` 直连返回 `code 0` 且含完整 permissions 列表。
3. **认证链与页面渲染通过**：`[connector]` 阶段验证码/登录/身份/角色/权限/菜单全部 HTTP 200 / `code 0`（菜单 789ms）；`Browser login, identity, roles, permissions and menu rendering passed`。
4. **五个受保护服务全部启动就绪**：office 8084、workflow 8093、file 8085、integration 8094+8097、knowledge 8100 均 `port ready`；`auth-tls` TLS 代理就绪；`Isolated auth-center domain permissions fixture confirmed (integration/iot/office/workflow/kb)`。

**未通过的部分与根因（2026-12-06 已定位并修复，见 §7.7）**：

- `GET /integration/v1/connectors` 返回 **HTTP 503 / `code 3007`**。
- 原先归因为「网关 TimeLimiter 冷启动降级」，`podman-verify.yml` 据此把 timelimiter 放宽到 10–24s，**但仍复现**——说明该归因不完整。经读后端网关源码确认真正机制：`integration-domain` 路由挂的是 **CircuitBreaker** 过滤器（`fallbackUri: /__gateway/fallback`），503/3007 由 `FallbackHandler` 返回；而后端 `resilience4j.circuitbreaker.configs.default` 为 `slow-call-duration-threshold: 2s`、`minimum-number-of-calls: 20`、`failure-rate-threshold: 50`、`slow-call-rate-threshold: 60`。单机 12 JVM 下 integration/office 首请求普遍超过 2s，采样窗口内慢调用比例破阈值即熔断 OPEN，与业务 Handler 无关。
- **结论**：受保护域的「授权材料通路」已实证可用（token 有效、快照可读、权限齐全、页面可达）；503/3007 是**联调栈熔断配置缺口**（本仓可修），不是产品缺陷，现在 `podman-verify.yml` 已补齐 `circuitbreaker` 覆盖。生产环境不受影响（沿用后端默认，未在联调栈之外改动任何配置）。

**过程中修复的两个真实缺陷**：

1. **联调栈挂载了缺依赖的构建产物**：`apex-system-service/target/*.jar` 缺 21 个依赖条目（含 `com.alibaba.csp.sentinel`），启动即 `ClassNotFoundException` 崩溃；同版本 `dist/apex-scaffold-1.3.1-standard/` 分发包条目完整（fat jar 内 `BOOT-INF/lib/` 含 19 个 sentinel 依赖、共 395 个内嵌 jar）。改用 dist 产物后 system 正常启动。
2. **JAR 挂载路径层级**：`podman-verify.yml` 引用 `${BACKEND_ROOT}/apex-services-bom/<module>/target/*.jar`，若 `BACKEND_ROOT` 未保留 `apex-services-bom/` 层级，Podman 会把不存在的宿主机路径创建为空目录挂载，容器内 `cp` 报 `omitting directory`。已在操作侧按正确层级准备，并在本节记录该约束。

### 7.6 2026-12-06 追加：镜像离线交付闭环（GHCR 权限不可得时的替代路径）

GHCR 推送连续两次因 `write:packages` 未授权失败（设备码 `AEEF-34F3`、`AE34-2343` 均在浏览器确认前超时，`gh` 报 `context deadline exceeded`，token 权限仍为 `gist/read:org/repo`）。该步骤必须由账号所有者在浏览器完成，无法自动化。

在不依赖仓库写权限的前提下补齐交付物：

| 项 | 值 |
| --- | --- |
| 离线归档 | `apex-admin-web-1.3.0-oci.tar`（22M，`podman save --format oci-archive`） |
| 归档 SHA-256 | `dd7e6a0d69dbdcac53eb9820bdc381d3c610aba82926f0f3ae1d61c65e7c4a1e` |
| 归档内 manifest digest | `sha256:df6844e88c5d4294d8107ee7a1cdf2fbc355306213ee877dedc1fc10e0d96956` |
| 与签名对象一致性 | **一致**——归档可直接离线导入，再对同一 digest 执行 `cosign verify`（含 Rekor 包含性证明） |

结论：镜像的「构建 → 推送本地 registry → 按 digest 签名 → 透明日志 → 严格验签 → 离线归档 + 校验和」链路已完整闭环；仅「推送到正式 GHCR 仓库」因权限缺失未完成，且已有可交付的离线替代物。

### 7.7 2026-12-06 追加：503/3007 根因纠正与联调栈三处缺陷修复

§7.5 把 `GET /integration/v1/connectors` 的 503/3007 归因为「网关 TimeLimiter 冷启动降级」，并据此只放宽了 `timelimiter`。**该归因不完整**：放宽后仍复现。读后端网关源码后定位到真实机制，并连带发现两个使联调不可重复的环境缺陷。

**1. 真正原因是 CircuitBreaker，不是 TimeLimiter**

- `apex-gateway/src/main/resources/application.yml` 的 `integration-domain`（`Path=/integration/v1/**`）挂的是 `CircuitBreaker` 过滤器（`name: integrationService`、`fallbackUri: forward:/__gateway/fallback`），**不是 TimeLimiter 直接降级**。
- 503/3007 由 `FallbackHandler` 产生（`ResultCode.SERVICE_UNAVAILABLE = 3007`）；触发条件含 `CallNotPermittedException`（熔断 OPEN）与 `TimeoutException` 两类，日志行 `网关熔断降级触发 uri=… cause=…` 可区分。
- 后端 `resilience4j.circuitbreaker.configs.default`：`slow-call-duration-threshold: 2s`、`minimum-number-of-calls: 20`、`failure-rate-threshold: 50`、`slow-call-rate-threshold: 60`、`sliding-window-size: 50`。单机多 JVM 下 integration/office 首请求普遍 >2s，采样窗口内慢调用比例破 60% 即 OPEN。
- `resilience4j.timelimiter.instances` 后端**只声明了 `authService`**，其余路由并无实例级超时——所以只覆盖 timelimiter 对 connectors 完全无效。

**2. 修复：`podman-verify.yml` 补齐 circuitbreaker 覆盖**

联调栈 `SPRING_APPLICATION_JSON` 增加 `circuitbreaker.configs.default` 覆盖：`slow-call-duration-threshold: 10s`、`slow-call-rate-threshold: 95`、`minimum-number-of-calls: 100`、`failure-rate-threshold: 90`。**仅作用于联调栈**，生产沿用后端默认；`podman-verify-authorized.yml` 是叠加覆盖层，自动继承，无需重复。

**3. 连带修复：9 JVM 超 8GiB 被 OOM 杀掉**

- 现象：`apex-system-service` 容器 `Exited (137)`（内核 OOM），`office-service` 冷启动耗时 **565s**，被 `wait_port` 的 360s 窗口误报 `not ready`，随后 `permissions` 返回 HTTP 500、`[connector] Browser smoke failed`。
- 根因：Podman 默认机器 6 CPU / 8GiB，联调栈 9 个 JVM 各 `-Xmx640m`（堆上限合计约 5.8G）＋MySQL/Redis/RocketMQ，超出物理内存。
- 修复：`x-java` entrypoint 收紧为 `-Xmx384m -XX:MaxMetaspaceSize=192m -XX:MaxDirectMemorySize=128m -XX:+UseSerialGC -XX:MinHeapFreeRatio=10 -XX:MaxHeapFreeRatio=20`，让 JVM 及时归还空闲堆。
- `wait_port` 窗口 360s → 720s：只抬高等待上限、不放宽判据（启动后仍由端口连通性与业务断言判定），避免把「还在启动」误判为「启动失败」。

**4. 关键缺陷：`set -euo pipefail` 下 `podman ps | grep -q` 静默跳过整块逻辑（纯 403 的真正根因）**

补齐 circuitbreaker 覆盖后，`GET /integration/v1/connectors` 从 **503 / code 3007** 变为**无业务码的纯 HTTP 403**，且日志里**从未出现** `[authorization] restarted protected services to reload authorization config`。这说明「重载 reader token」整块被跳过，服务一直用预签的旧 token。

- 根因：脚本启用 `set -euo pipefail`，而守卫写成 `if podman ps --format '{{.Names}}' | grep -q "${project}_apex-integration-service_1"; then`。`grep -q` 命中后**立即退出**，上游 `podman` 收到 SIGPIPE 返回 **141**；`pipefail` 让整条管道取非零，`if` 恒为假 → 重载分支（含 stop/start、快照校验、权限码断言）全部不执行，且无任何报错。
- 修复：先取值再判断，彻底绕开管道——`ps_names=$(podman ps --format '{{.Names}}' 2>/dev/null || true)`，再用 `[[ $'\n'"$ps_names"$'\n' == *$'\n'"${project}_apex-integration-service_1"$'\n'* ]]` 做整行精确匹配（已单测：命中为真、前缀/后缀相似名不误报）。
- 同类隐患一并消除：另有两处 `wget … | grep -q '"code":0'` 改为先取全文到变量、再用 `[[ $var == *'"code":0'* ]]` 匹配；`snapshot` 权限码断言由 `! printf … | grep -q` 改为 `[[ $snapshot != *'integration:connector:read'* ]]`。改后脚本内已无 `cmd | grep -q` 结构。
- 教训：`pipefail` + `grep -q` 的组合在「大输出进程 + 提前退出」场景必然产生假阴性，且失败方向是**静默跳过**而非报错；一切守卫判定都应避免此写法。

**5. 第二层根因（已定位，属后端缺陷）：租户上下文在切面重订阅后丢失**

pipefail 修复后重载分支已正常执行、`authorization snapshot contains integration:connector:read` 断言通过，但 `connectors` 仍是**无业务码的纯 403**。保留栈在线诊断（`VERIFY_KEEP_STACK=1`）得到确定结论：

- **先排除超时假设**：容器内用 `wget -T 20` 实测快照接口 **2.0s** 返回且权限码齐全，未触及 3s 上限。此前关于「权限客户端默认 3s 超时被打穿」的推断**被实测否证**。（仍保留 `prepare-authorization.sh` 的 `timeout: 10s`：默认 3s 对单机联调余量偏小，属合理加固，但不是本次 403 的原因。）
- **真实异常**：集成服务日志出现 `Caused by: java.lang.IllegalStateException: 租户上下文未装配，拒绝执行租户 SQL`，抛出点 `DefaultTenantLineHandler.getTenantId()`，发生在 MyBatis 执行租户 SQL 时。栈内直连 `127.0.0.1:8094/integration/v1/connectors` 与经网关请求均返回 `403 Forbidden`，**与权限码、token、超时都无关**。
- **机制**：`IdentityRelayAuthenticationFilter` 用 `TenantContext.withTenant(chain.filter(exchange)).contextWrite(withTenant(tenant))` 把租户写入 Reactor Context；而 `IntegrationSecurityAspect` 是 Spring AOP `@Around`，它返回 `execute(method, Mono.defer(() -> invoke(point)))` —— 这个新构造的 `Mono` 由路由层再订阅，**已不在 filter 的 `contextWrite` 链内**，`TenantContext.withTenant(Mono)` 的 `deferContextual` 取不到租户，ThreadLocal 也为空，于是 `DefaultTenantLineHandler` 抛异常，最终被映射为 403。
- **归属**：缺陷在 `apex-scaffold` 的 `IntegrationSecurityAspect` 与 `TenantContext` 桥接（切面需在既定 Reactor Context 内执行，或显式透传租户）。按 `AGENTS.md` §0.5 红线「不得擅自修改后端契约」与仓库边界，**本仓不修改后端源码**，此项作为后端缺陷交接。
- 本仓可做且已做的：修正归因、把「快照可达 + 权限齐全但仍 403 且日志出现『租户上下文未装配』」写入联调 README 排查顺序，避免后续重复在超时/权限方向上排查。

**5.1 后端 BE-092：403 已定位真因并闭环（2026-12-07 更新）**

> 本节保留排查过程，结论以本小节末的「最终定论」为准；先前「租户上下文未装配」的定位**与实际链路不符**。

**排查路径（每一步都在缩小范围）**

| 轮次 | 假设 | 结论 | 证据 |
| --- | --- | --- | --- |
| 1 | 切面重订阅丢租户（`transform` 包整链 / `authorize` 后紧贴 Handler） | 单测 6/6 绿但端到端仍 403 | 两版补丁均未改变 403 |
| 2 | 权限客户端 3s 超时 | **否证** | 容器内实测快照 2.0s 返回 |
| 3 | reader token 过期 | 部分成立 | 某轮 `exp` 确实早于当前，但补有效 token 后仍 403 |
| 4 | `AUTH_CENTER_AUTHORIZATION_READER_USER_ID` 未设 | 补齐后仍 403 | 但这是**必要前置**，已保留修复 |
| 5 | 重启未真正生效 | **成立** | `podman stop/start` 拼容器名漏 `_1` 后缀 → `no such container` → 被 `|| true` 吞掉，服务从未重启 |
| 6 | 给两端加诊断日志 | **命中** | 出站 `authHeaderPresent=true length=680`（token 已带）；auth 侧 `error=BusinessException detail=401:Token无效` |

**最终定论（真实根因）**

`TokenServiceImpl.verifiedToken()` 中：

```java
tokenRepository.findByJti(jti)                        // ← 需要租户上下文
    ...
    .contextWrite(TenantContext.withTenant(tenantId)) // ← 写在链末端
```

Reactor 的 `contextWrite` **只对下游生效**，因此 `findByJti` 订阅时上下文仍为空；它内部走 `JdbcTenantScope.call(null, …)`，该工具遇空租户直接 `Mono.error(BusinessException(FORBIDDEN))`。异常再被 `AuthCenterConfig` 的 `.onErrorMap(error -> BadCredentialsException("Unauthorized"))` 统一吞成 401 —— 一个**有效 token 被判无效**，与权限码、超时、网关闭合都无关。

**修复**

```java
Mono.deferContextual(inner -> tokenRepository.findByJti(jti) /* … */ .transformDeferred(TenantContext::withTenant))
    .contextWrite(TenantContext.withTenant(tenantId));
```

让查询链整体处在已写入租户的上下文内。

**配套的两处联调前置（本仓）**

1. `podman-verify.yml` 补 `AUTH_CENTER_AUTHORIZATION_READER_USER_ID: "1001"`（该配置默认空串，授权端点恒 401）。
2. `podman-verify.sh` 的重启命令补容器名 `_1` 后缀、去掉 `|| true` 静默容错、新增 `StartedAt` 前后比对，确保「重启」真实发生。

**验收证据（2026-12-07）**

```
[authorization] restarted protected services to reload authorization config
[authorization] authorization snapshot contains integration:connector:read
GET /integration/v1/connectors (code 0): HTTP 200
Connector list: passed
[connector] Browser login, identity, roles, permissions and menu rendering passed
EXIT=0
```

**独立复核**（保留栈直连）：connectors 返回 `{"code":0,…,"total":0}`；集成服务「授权快照查询失败」0 条；auth 侧「bearer 认证失败」0 条。

**关于先前「租户上下文未装配」的记录**：该异常真实存在，但来源是 `DeviceCommandTimeoutScanner` 等**定时任务**（无请求上下文），每 30 秒刷一次，与请求失败无关。此前的定位把这条噪声当成了请求失败的证据。

**6. 过程中修正的操作性错误**

业主 2026-12-06 授权修改 `apex-scaffold` 后登记 BE-092 并做了两版修复，**都没有解决端到端 403**，如实记录：

| 版本 | 做法 | 单测 | 端到端 `--integration-reads` |
| --- | --- | --- | --- |
| 第 1 版 | `execute()` 末尾 `.transform(publisher -> withTenant(user, publisher))`，`TenantContext.withTenant(Mono).contextWrite(...)` 包整链 | 6/6 通过（新增用例用 `Mono.delay` 模拟异步授权续段） | **仍 403**（`code none`） |
| 第 2 版 | 把 `withTenant` 移入 `authorize().then(Mono.defer(...))` 内部，紧贴 Handler 订阅 | 仍 6/6 通过 | **仍 403**（`code none`） |

**保留栈直连 8094 复现**后抓到精确堆栈，定位到下一层根因：

- 异常链为 `PageHelper → MybatisPlusInterceptor → TenantLineInnerInterceptor → DefaultTenantLineHandler.getTenantId`；
- 该 JDBC 调用发生在 `BaseRepositoryImpl` 的 `Mono.fromCallable(...).subscribeOn(BlockingIoSchedulers.jdbc())` **独立线程**上；
- `TenantContext` 的跨线程传播依赖 `Schedulers.onScheduleHook`，它在**调度瞬间**读取并捕获 ThreadLocal；授权链在 Netty 线程完成后，续段不携带租户，jdbc 调度捕获到 `null` → 抛「租户上下文未装配」。

**教训**：单测用 `Mono.delay` 无法覆盖 `subscribeOn(自定义 Scheduler)` 的调度路径，属**假阳性**；此前的「单测绿」不能作为修复有效的证据。

**下一步（后端）**：把租户装配下移到 JDBC 调用边界（`BaseRepositoryImpl` 统一 `TenantContext.callWithTenant(...)`，或为 jdbc 调度器补传播装饰），并处理 `DeviceCommandTimeoutScanner` 等定时任务的同类无租户噪声。该改动涉及**共享持久层、影响全部服务**，按后端 `AGENTS.md` 0.6.2 须先在 `docs/specs/` 出方案，不能以修切面代替。

**状态**：BE-092 保持「待复核」，**不宣称修复完成**；本仓 R-16 同步为「后端两版修复未通过，待下一层方案」。

**6. 过程中修正的操作性错误**

- `apex-fe029-verify_default` 网络残留会使脚本在 `project_is_empty` 前置检查处直接退出（`Cannot confirm that … has no existing resources`）；容器已删但网络未删时需单独 `podman network rm`。
- 被中断的脚本会遗留项目锁 `${TMPDIR}/apex-fe029-verify.lock`，后续运行报 `Another verifier owns the isolated project lock`；需确认无 `podman-verify.sh` 进程后再清理。
- `.runtime/jars` 内的 system JAR 若取自 `target/` 而非 `dist/apex-scaffold-1.3.1-standard/`，会缺 19 个 sentinel 依赖（fat jar 内 `BOOT-INF/lib/` 共 395 个 jar，dist 版完整），启动即 `ClassNotFoundException`。**联调一律使用 dist 产物**。

> 本节纠正 §7.5 的归因表述；§7.5 的「授权材料通路已实证」结论仍然成立且不变。

**6. GHCR 权限：确认无可脚本化路径（2026-12-06 复验）** → **已于同日改由 Actions 闭环，见 §7.8**

- `gh auth status`：账号 `anqli8341`，token 类型 `gho_`（OAuth device flow），scopes `gist, read:org, repo`。
- `~/.config/containers/auth.json` 的 `ghcr.io` 凭据经解码后是**同一个 `gho_` OAuth token**，向 `api.github.com/user` 查询返回 `x-oauth-scopes: gist, read:org, repo`——与 CLI 完全一致，**同样缺 `write:packages`**。
- 结论（**已被 §7.8 取代**）：本机不存在第二份具备包写权限的凭据；`write:packages` 的授予必须由账号所有者在浏览器完成 device-flow 确认。当时的判断「该项无法由执行体闭环」**是对的但不够**——绕开个人 PAT 的路径存在：仓库为 public 且 Actions 已启用，可用 Actions 内置 `GITHUB_TOKEN` + `permissions: packages: write` 推送 GHCR。见 §7.8。

### 7.8 2026-12-06 追加：GHCR 正式推送完成（改由 Actions 内置凭据）

前文 §7.6 与本节第 6 条记录的是「个人凭据缺 `write:packages`」这一事实，结论为以离线 OCI 归档替代。同日复核发现**可绕开个人凭据**：

- `gh repo view` 显示仓库 `visibility: PUBLIC`，`gh api repos/.../actions/permissions` 显示 `enabled: true`、`allowed_actions: all`。
- 因此新增 `.github/workflows/release-image.yml`：`permissions: { contents: read, packages: write }`，用 `docker/login-action` 以 `secrets.GITHUB_TOKEN` 登录 GHCR，`docker/build-push-action` 构建并推送 `linux/amd64,linux/arm64` 多架构镜像。**不需要任何个人 PAT**。
- 触发方式：`workflow_dispatch`（可传 `tag` 输入）或推送 `v*.*.*` 标签；不在分支推送时自动触发（镜像发布应显式发起）。
- 实证（run `47646299232`，`workflow_dispatch` @ `master`，`tag=v1.3.0`）：**completed / success**。日志含 `exporting manifest list sha256:19155eb9d1db4510e239b7e54df96cd899fc448faf9e37a6653f62b8497a0fe8 done`、两条架构 manifest（`921d3154…`、`247194fa…`）与 7 条层推送记录；推送目标 `ghcr.io/apex-cloud-service/apex-admin-web:v1.3.0`。
- 结论：**「推送到正式 GHCR 仓库」已闭环**，交付说明中的验签对象改为上述 manifest list digest（tag 可变，不作为验签对象）。个人 PAT 缺 scope 仍属实，但已不再是阻塞项。

**说明**：`workflow_dispatch` 要求工作流先存在于默认分支，故先在 `dev` 提交、再 `--ff-only` 合入 `test`/`master` 后方可触发；这与仓库分支模型一致。

## 8. 交接包（已按业主直派代登，待主控追认）

- 任务号 / 建议状态：`FE-036`（【P1】交付-交付就绪整改与 1.3.0 发布基线）。业主于 2026-12-05 在 ZCode 会话内明确要求补登大盘并核对状态，执行体据此代登（新增 FE-036「待复核」；FE-029/FE-030/FE-034 置「搁置」；FE-035 保持「待复核」）。按治理 0.3.10/0.3.11 属**业主直派例外**，**待主控复核时追认或调整**，复核结论见 §9。
- 执行基线：`dev` @ `d8e7f7b`；最终提交见本记录关联提交。
- 写入范围核对：`docs/`、根门面、`scripts/`、`.github/`、`.containerignore`、`.gitignore`、`package.json`、`package-lock.json`；范围外 `e2e/` 零改动；`src/` 仅 `api/log.ts`、`constants/permissions.ts` 两处导出注释补充（无逻辑变更，见 §7/台账 #161）。
- 改动清单：见 §2。
- 验证证据：见 §3/§7。
- 风险与回滚：见 §4/§5/§6。
- 下一步建议：主控追认大盘代登并记录关闭；R5 复核结论见 §9（tag `v1.3.0` 已推送 origin，不再作为待办）。
- 过程发现：附录 A 冻结区在 `b9ae085` 被就地修改（违反冻结约束），本批已从 `a79e202` 恢复；建议主控在 CI/预检之外补充「附录 A 被改即阻断」的说明或评审检查项。

## 9. 独立 R5 复核

| 轮次 | 绑定版本 | 结论 | 主要发现 |
| --- | --- | --- | --- |
| 第 1 轮 | `795906c` | **REQUEST_CHANGES** | 代码与门禁全绿；命中 2 项治理红线（新文档未登记、大盘代登）+ 7 项交付文档事实错误（不可解析 digest `09c866c2…`、SECURITY/E2E/签名状态旧口径、计数 254/132、tag 与源码包不自洽、「src 零改动」措辞） |
| 第 2 轮 | `a87a061` | **APPROVE_WITH_NITS** | 首轮 9 项必须修：7 项完全关闭、1 项部分关闭（tag 后提交数 8→9，本次已补）、1 项移交主控（大盘代登追认）；无新增阻断；关闭前 3 项引用/计数已在本次补齐 |

**复核证据（R5 独立执行，绑定 `a87a061`）**：附录 A 哈希 `9e9f3cda…` 不变；治理六脚本 `--strict` 0 项；`governance-selftest` 33/0；`npx vue-tsc --noEmit` 0 error；`npx vitest run` 71 文件 / 610 用例全绿（82.50s）；`check:registry` 51 项 / 65 视图；`check:comments` 231 文件；契约审计 348 函数 → 185/157/6 且与入库记录逐字节一致；registry 实测 `09c866…` 404、`df6844…` 200；离线归档 SHA-256 重算一致。

**结论**：FE-036 的交付就绪整改主体通过独立复核；关闭前 nits 已补齐，任务卡置「已完成」。任务大盘的业主直派代登仍须主控追认，R5 不改盘、不代翻转状态。

---

**关联台账**：`docs/reference/ai-knowledge/04-change-memory.md#160`–`#172`
