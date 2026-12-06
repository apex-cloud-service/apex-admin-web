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
| 正式镜像仓库推送 | 本批在本地 registry 完成闭环并产出离线 OCI 归档；GHCR 需 `write:packages`，两次设备码授权均超时 | 交付渠道用包写权限凭据推送，并记录新 digest 与签名 |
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

**未通过的部分与根因**：

- `GET /integration/v1/connectors` 返回 **HTTP 503 / `code 3007`**（网关熔断降级，`apex-gateway TimeoutException`）。
- 这是**已知的本地环境限制**，非本次改动引入：`docs/records/2026-11-17-integration-contract-repair.md` 记录「网关熔断 TimeLimiter 默认 1s 需放宽」，`2026-11-19-fullstack-integration.md` 多次记录同一 `503/3007` 现象。本地以 12 个 JVM 容器 + 单机 Podman 运行时，网关 `TimeLimiter` 在冷启动/高负载下先把请求降级，早于业务 Handler 返回。
- **结论**：受保护域的"授权材料通路"已实证可用（token 有效、快照可读、权限齐全、页面可达）；业务接口断言受本地网关超时配置限制，**不宣称验证通过**。

**过程中修复的两个真实缺陷**：

1. **联调栈挂载了缺依赖的构建产物**：`apex-system-service/target/*.jar` 缺 21 个依赖条目（含 `com.alibaba.csp.sentinel`），启动即 `ClassNotFoundException` 崩溃；同版本 `dist/apex-scaffold-1.3.1-standard/` 分发包条目完整。改用 dist 产物后 system 正常启动。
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
