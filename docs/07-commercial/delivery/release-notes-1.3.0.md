# 版本发布说明 1.3.0

> **版本**：1.3.0
> **发布日期**：2026-12-05
> **代码基线**：`dev` 分支 · tag `v1.3.0` → 提交 `3038a70` · 版本 `1.3.0`
> **发布方式**：静态站点（Nginx 托管 `dist/`）或容器镜像 `apex-admin-web:v1.3.0`
> **维护者**：Apex Admin Web Team

> **tag 位置说明**：`v1.3.0` 指向 `3038a70`（发布基线提交）。tag 之后至本说明定稿共 9 个提交（截至 `a87a061`）：`3f398c7`（回填校验和）、`2c2f75e`（清理旧口径）、`2e441ae`（澄清 tag 位置）、`9c980c6`（镜像验证与安全联系）、`d89efdc`/`795906c`（联调与离线交付结论）为**发布后文档与门面回填**；`a879ada`/`b4df0b9` 为**交付工具脚本修正**（契约审计、联调脚本）；`a87a061` 为 **R5 复核整改**。全部不改变 `src/` 逻辑、`package.json` 版本与构建产物，故不重新打 tag。本文档与交付工具随仓库 HEAD（或文档包）提供，tag 源码包只含发布基线时点文件。

本文档记录 1.3.0 的交付范围、主要变更、验证证据、已知限制与升级说明，作为 [交付物清单](./deliverables.md) 的版本附件。

---

## 1. 版本范围

| 项 | 内容 |
| --- | --- |
| 工程 | `apex-admin-web`（Vue 3 前端，前后端分离独立工程） |
| 版本 | `1.3.0`（`package.json`） |
| 对比基线 | `1.2.0`（2026-09） |
| 交付形态 | 源码包 `apex-admin-web-1.3.0.tar.gz` + 镜像 `apex-admin-web:v1.3.0` |
| 后端依赖 | `apex-scaffold` 契约前缀见 [交付范围与基线](./delivery-scope.md) §4 |

---

## 2. 主要变更（自 1.2.0 起）

### 2.1 功能与契约

- 办公平台集成（飞书/钉钉/企业微信）：绑定审批、组织同步、会议室、审批、日历、文档页面与 API 分层。
- 租户台账、租户套餐、能力目录与用量、开放平台应用、集成中心与 IoT 设备/规则。
- 统一通知模板与投递留痕、在线会话管理、MFA/IP 访问控制、认证审计、密码找回。
- 知识库空间/文档/检索/SSE 问答；数据总览 D5 聚合与「我的事项」五域聚合。
- FE-034 页面模板化：schema 渲染器（`ProSearch`/`ProTable`/`ProForm`/`ProPage`）、`useCrudPage`、权限码常量表、`VIEW_REGISTRY` 一致性守卫（W1/W2/W5 已合入）。
- FE-035 日期时间响应兼容迁移（新增 `datetime` 字段，兼容旧消费者）。

### 2.2 工程与治理

- 文档治理：`docs/` 14 个一级目录、39 对图表资产、治理六脚本 + 自测；`docs/07-commercial/delivery` 交付管理八件套。
- CI：治理门禁（文档/断链/红线/台账/自测）+ 构建（`vue-tsc` + `vite build` + `check:registry`）+ 单测（`vitest`）。
- 构建安全：`.containerignore` 排除本地私钥、日志与报告目录；`engines` 与 Vitest 5 对齐。
- 发布资产：新增 `scripts/build/package-release.sh`（源码包 + SHA-256）与本版本说明。

### 2.3 修复

- 代码生成器模块与后端 `GeneratorAdminRouter` 端点对齐（生成、历史、数据源连通性测试）。
- 办公平台授权回调路由 `/office/callback` 注册为 public 静态路由。
- 上传组件与登录页类型问题；FE-032 系列上传/重试/脱敏/脚本缺陷修复。

---

## 3. 验证证据

| 项 | 命令 | 结果 |
| --- | --- | --- |
| 类型检查 | `npx vue-tsc --noEmit` | 0 error（2026-12-05 执行） |
| 单元/组件测试 | `npx vitest run` | 71 文件 / 610 用例全绿（2026-12-05 复跑；本批仅 2 处注释补充，无逻辑变更） |
| 生产构建 | `npm run build` | 成功（54.31s，2026-12-05） |
| 路由注册表 | `npm run check:registry` | 通过（51 项 / 65 视图） |
| E2E（本地） | `npm run test:e2e` | **21/21 通过**（9 spec，接口层打桩；2026-12-05 复跑） |
| 真实后端联调 | `VERIFY_BROWSER_MODE=--monitor-reads bash scripts/test/integration/podman-verify.sh` | **通过**：auth 迁移 23/0、system 迁移 92/0；登录/身份/角色/权限/菜单 200/code 0；monitor overview/system/middleware/governance/business 五接口 200/code 0；页面渲染断言 passed（2026-12-06） |
| 文档治理 | 6 个治理脚本 `--strict` + `governance-selftest.sh` | 0 项 / 33 passed（2026-12-05 执行） |
| 附录 A 冻结区 | `tail -n 700 AGENTS.md \| shasum -a 256` | `9e9f3cda…1aa3` 不变 |
| 源码包 | `scripts/build/package-release.sh --version 1.3.0` | 包内仅 `.env.example`，SHA-256 已生成 |
| 镜像 | `build-image.sh --tag v1.3.0` | 构建成功（53.9 MB）；容器实测 `GET /` 200、安全头齐全、SPA 深链回退 200、静态资源 `immutable` 长缓存（2026-12-05） |

---

## 4. 已知限制与未验证项

1. **E2E 为接口层打桩**：不覆盖真实网关、租户隔离、第三方平台 OAuth、生产 Nginx 反代；上线边界以 `npm run verify:deploy`（C1–C13）为准。
2. **镜像运行前置**：Nginx 启动时解析 upstream，独立运行（非 Compose）必须显式传 `-e API_PROXY_PASS=http://<可达网关>:8080`，否则因 `apex-gateway` 不可解析而 `[emerg]` 退出（本批实测）。
3. **真实后端联调**：`--monitor-reads` 已在真实后端隔离栈通过（登录/身份/角色/权限/菜单 + monitor 五接口全部 HTTP 200、code 0，页面渲染断言通过，2026-12-06）。`--integration-reads` 的授权材料通路（reader token、JWKS、权限快照含 `integration:connector:read`、页面渲染）亦已实证通过；`GET /integration/v1/connectors` 的 503/`code 3007` 已定位为**联调栈熔断配置缺口**并在 `podman-verify.yml` 修复，其后的纯 403 已定位为**后端切面缺陷**（`IntegrationSecurityAspect` 重建 `Mono` 后脱离租户上下文，日志为「租户上下文未装配，拒绝执行租户 SQL」），按仓库边界不在本仓修改。详见[执行记录 §7.7](../../records/2026-12-05-delivery-readiness-remediation.md)。生产环境沿用后端默认配置，不受影响。
4. **镜像推送**：本地 registry（`127.0.0.1:5001`）已完成推送→签名→透明日志→严格验签闭环，并产出**离线 OCI 归档 + SHA-256**（`apex-admin-web-1.3.0-oci.tar`，manifest digest 与签名对象一致）。**GHCR 正式推送已完成**（2026-12-06）：改用 `.github/workflows/release-image.yml`，以 Actions 内置 `GITHUB_TOKEN` + `permissions: packages: write` 推送，绕开个人 PAT 缺 `write:packages` 的授权前置；产物 `ghcr.io/apex-cloud-service/apex-admin-web:v1.3.0`，多架构 manifest list digest `sha256:19155eb9d1db4510e239b7e54df96cd899fc448faf9e37a6653f62b8497a0fe8`（linux/amd64 + linux/arm64）。验签请使用该 digest 而非 tag。
5. **覆盖率**：默认口径行 81.16%，全量口径行 20.83%；无强制阈值，见 [质量与验证计划](./quality-plan.md) §3。

---

## 5. 升级说明

1. **后端前置**：确认 `apex-scaffold` 已滚动到支持 `/api/v2`、`/integration/v1`、`/auth/v1|v2` 的版本，并执行对应 Flyway 迁移（V85–V92 等，以目标后端版本为准）。
2. **构建**：`npm ci` → `npm run build`；构建期变量 `VITE_API_BASE_URL`、`VITE_OAUTH2_CLIENT_ID` 按环境注入。
3. **镜像**：`./scripts/build/build-image.sh --tag v1.3.0`；运行期 `API_PROXY_PASS` 必须指向可达网关（独立运行时显式传 `-e API_PROXY_PASS=...`）。
4. **配置**：复制 `.env.example` 生成本地 `.env.production`（不入库）；`VITE_AUTH_TENANT_ENABLED` 仅多租户部署启用。
5. **回滚**：静态站点还原上一版 `dist/`；容器回退上一镜像 tag；配置回滚 `container/nginx.conf` 或环境变量后重建。

---

## 6. 交付产物与校验

| 产物 | 路径/标识 | 校验 |
| --- | --- | --- |
| 源码包 | `apex-admin-web-1.3.0.tar.gz`（6.5M） | SHA-256 `9c138b1939057d53ac34f413facbda3664a33ba9eebfe809b4a17a756db1216b`（基于 tag `v1.3.0` 生成，只含发布基线时点文件；重新打包须重新计算） |
| 镜像 | `apex-admin-web:v1.3.0` | 镜像 ID `883dac6f003f45386cdeb125e73991e5b3a9830bf750b5bc986bd5a259f2e1f1`；registry manifest digest `sha256:df6844e88c5d4294d8107ee7a1cdf2fbc355306213ee877dedc1fc10e0d96956`（签名、验签与离线归档共同引用；`podman images --digests` 显示的 `sha256:09c866c2…` 为本地存储摘要，registry 中不可解析、实测 404，**不作为交付引用**） |
| 镜像签名 | `scripts/build/sign-image.sh`（cosign v3.1.6；随仓库 HEAD/文档包提供，不在 tag 源码包内） | 按 registry manifest digest `sha256:df6844e88c5d4294d8107ee7a1cdf2fbc355306213ee877dedc1fc10e0d96956` 签名；**已写入 Rekor 透明日志**（条目索引 `108e9186e8c5677a05f409e0b7da24deac885dc30443e841b95eb99beb09b47f28523dc06cc909bb`），严格验签通过（公钥 SHA-256 `7d1c13c2…b9b6f`） |
| 离线镜像归档 | `podman save --format oci-archive` | `apex-admin-web-1.3.0-oci.tar`（22M）；SHA-256 `dd7e6a0d69dbdcac53eb9820bdc381d3c610aba82926f0f3ae1d61c65e7c4a1e`；归档 `index.json` 中 manifest digest 与上面**签名对象一致**（`sha256:df6844e8…d96956`），可离线导入后直接验签 |
| 版本标签 | Git annotated tag `v1.3.0` | `git tag -l 'v1.3.0'` |
| 文档包 | 见 [交付物清单](./deliverables.md) §5（内部包/客户包边界） | 文档治理脚本 0 项 |

> **源码包与交付工具边界**：源码包按 tag `v1.3.0` 生成，只含发布基线时点的源码与文档；tag 后新增的本文档、`scripts/build/sign-image.sh`、契约审计与联调脚本修正随仓库 HEAD（或文档包）提供，不重复打入源码包。验签脚本与公钥随文档包交付即可，不影响 tag 源码包的可构建性。

---

## 7. 签署

| 角色 | 姓名 | 结论 | 日期 |
| --- | --- | --- | --- |
| 产品/需求方 |  |  |  |
| 前端负责人 |  |  |  |
| 测试负责人 |  |  |  |
| 运维/部署负责人 |  |  |  |

> 签署人由业主在交付时填写；本表只提供格式，不预填姓名或结论。

---

**最后更新**：2026-12-05
