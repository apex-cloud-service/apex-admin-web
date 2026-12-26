# scripts/（脚本总索引）

> 本目录存放构建、治理、测试、联调、验证类脚本。**业务文档不放这里**（按治理规范第 0.2 节一律进 `docs/`）。
> 脚本改动（改名/移动/改参数）必须同步：本表 + 引用方（`package.json`、`.github/workflows/ci.yml`、`.githooks/*`、其他脚本内部互引）+ `docs/reference/testing.md` 或 `docs/01-guides/deployment.md`。

## 目录一览

| 目录 | 职责 | 入口/如何被调用 | 详见 |
| --- | --- | --- | --- |
| `build/` | 前端镜像构建（Podman + `Containerfile`）、源码交付包、VIEW_REGISTRY 一致性校验 | 手动/CI | [build/README.md](./build/README.md) |
| `data/` | 菜单 SQL 手动补充（**非后端 Flyway 正式种子**）；原 `database/` | 手动执行 | [data/README.md](./data/README.md) |
| `dev/` | 开工/提交前一键预检 | 手动执行 | [dev/README.md](./dev/README.md) |
| `governance/` | 文档治理与前端红线静态自检 + 自测 | CI（`--strict`）、`.githooks/*`、手动 | [governance/README.md](./governance/README.md) |
| `test/` | 测试与验证分组：`integration/`、`performance/`、`verify/` | 见子目录 | [test/README.md](./test/README.md) |
| `ci/` | CI 质量与安全分组：`quality/`、`security/` | 见子目录 | [ci/README.md](./ci/README.md) |

> **2026-12-26 目录规范 v2**：`database/`→`data/`、`integration/`→`test/integration/`、`performance/`→`test/performance/`、`verify/`→`test/verify/`、`quality/`→`ci/quality/`、`security/`→`ci/security/`；`build/dev/governance` 路径保持稳定。

## 子目录索引

| 目录 | 职责 | 入口/如何被调用 | 详见 |
| --- | --- | --- | --- |
| `test/integration/` | API 路由静态审计 + Podman Compose 联调冒烟 | 手动执行 | [test/integration/README.md](./test/integration/README.md) |
| `test/performance/` | Lighthouse / 压测 / 预览服务 | `npm run test:perf`、`npm run test:stress` | [test/performance/README.md](./test/performance/README.md) |
| `test/verify/` | 上线后端到端验证 | `npm run verify:deploy` | [test/verify/README.md](./test/verify/README.md) |
| `ci/quality/` | 注释规范检查、测试报告归一化 | `npm run check:comments`、`npm run test:report` | [ci/quality/README.md](./ci/quality/README.md) |
| `ci/security/` | 依赖安全扫描 | 手动执行 / CI | [ci/security/README.md](./ci/security/README.md) |

## 快速索引：按场景找脚本

| 我要…… | 用这个 | 命令 |
| --- | --- | --- |
| 开工前确认分支/工作区/台账正常 | `dev/apex-preflight.sh` | `bash scripts/dev/apex-preflight.sh` |
| 提交前检查文档治理 | `governance/verify-docs.sh` | `bash scripts/governance/verify-docs.sh` |
| 检查文档断链 | `governance/check-doc-refs.sh` | `bash scripts/governance/check-doc-refs.sh` |
| 检查图表 `.mmd`↔`.svg` 配对 | `governance/check-diagram-assets.sh` | `bash scripts/governance/check-diagram-assets.sh` |
| 检查 docs 目录结构（README/总览/根目录/reports 分层） | `governance/check-doc-layout.sh` | `bash scripts/governance/check-doc-layout.sh` |
| 检查变更台账是否同步 | `governance/check-memory-sync.sh` | `bash scripts/governance/check-memory-sync.sh` |
| 扫描前端红线（越权 Axios / 绕过 auth.ts / `: any` / script setup） | `governance/audit-frontend-rules.sh` | `bash scripts/governance/audit-frontend-rules.sh` |
| 检查注释规范 | `ci/quality/check-comments.mjs` | `npm run check:comments` |
| 构建前端镜像 | `build/build-image.sh` | `bash scripts/build/build-image.sh --tag v1.3.0` |
| 生成源码交付包（含 SHA-256） | `build/package-release.sh` | `bash scripts/build/package-release.sh --version 1.3.0` |
| 镜像签名 / 验签 | `build/sign-image.sh` | `bash scripts/build/sign-image.sh --image <ref@sha256:...> --key cosign.key` |
| 校验路由注册表 | `build/gen-view-registry.mjs` | `npm run check:registry` |
| 静态审计前端 API 与后端路由 | `test/integration/api-route-audit.mjs` | `node scripts/test/integration/api-route-audit.mjs` |
| 起 Podman Compose 联调冒烟 | `test/integration/podman-verify.sh` | `bash scripts/test/integration/podman-verify.sh` |
| Lighthouse 性能基线 | `test/performance/perf-check.mjs` | `npm run test:perf` |
| 静态服务压测 | `test/performance/stress-test.mjs` | `npm run test:stress` |
| 依赖安全审计 | `ci/security/security-scan.sh` 或 `npm run audit` | 见脚本说明 |
| 上线后端到端验证 | `test/verify/post-deploy-check.sh` | `BASE_URL=... npm run verify:deploy` |

## 通用约定

1. **退出码**：治理类脚本默认「只警告」（exit 0），加 `--strict` 才在有问题时 exit 1；CI 全部用 `--strict`。
2. **工作目录**：脚本自行 `cd` 到仓库根，可从任意目录调用。
3. **路径引用**：脚本内部引用其他脚本一律用相对仓库根的路径（`scripts/<dir>/<file>`），移动文件必须同步全部引用。
4. **不入库产物**：脚本产出的报告写 `reports/`（仅有白名单机器可读件入库，见 `reports/README.md`）。
5. **不写入业务正文**：任何脚本都不得把说明写进 `docs/` 之外的受控文档目录。

---

**最后更新**：2026-11-28（FE-033：补总索引与 7 个子目录 README）