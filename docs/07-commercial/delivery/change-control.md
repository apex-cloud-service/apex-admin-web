# 变更与配置控制

> **版本**：v1.0
> **核对日期**：2026-12-24
> **代码基线**：`dev` 分支 · 代码提交 `a0ef3d8` · 版本 `1.3.0`（2026-12-24 FE-042 依赖安全修复后回填）
> **维护者**：Apex Admin Web Team

本文档定义版本、分支、配置与契约的受控变更方式。完整治理条文见 [项目治理规范](../../specs/project-governance.md) §5，本文档只保留交付相关口径。

---

## 1. 版本与变更日志

| 项 | 约定 |
| --- | --- |
| 版本号 | SemVer；当前 `1.3.0`（`package.json`） |
| 日志格式 | [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，见 [CHANGELOG.md](../../../CHANGELOG.md) |
| 日常记录 | 改动随手写 `Unreleased` 的 `Added` / `Changed` / `Fixed` |
| 发版 | 把 `Unreleased` 归入 `[版本号] — YYYY-MM`；镜像 tag 与版本一致；构建产物经 `package-release.sh` 生成源码包 + SHA-256 |
| 版本标签 | 发版后在 `dev` 打 annotated tag `v<版本>`；`master`/`test` 按 ff-only 合入后同步 tag |
| 破坏性变更 | 在日志标注影响面与迁移要求；契约变更须先出方案 |

---

## 2. 分支与合并

| 分支 | 用途 | 直接提交 | 合并规则 |
| --- | --- | --- | --- |
| `dev` | 默认工作分支，全部日常开发与文档治理 | 允许 | 唯一日常入口 |
| `test` | 测试/验收环境 | 不允许 | 仅由 `dev` 合入 |
| `master` | 生产基线 | 不允许（紧急热修除外，须当日回合 `dev`） | 仅由 `dev` 合入 |
| 短分支 | 单任务（`feat/FE-nnn`、`fix/<topic>`） | 允许 | 自 `dev` 拉出，完成后回合并删除 |

- 禁止 `push -f`；回滚用 `git revert`。
- 合入前须通过：`verify-docs.sh --strict`、`check-doc-refs.sh --strict`、`npm run build`。
- 分支保护建议见 [GitHub 分支保护指南](../../01-guides/github-branch-protection.md)。

---

## 3. 提交纪律

1. 一次提交只做一类改动：`feat(...)` / `fix(...)` / `docs(...)` / `chore(scripts)` / `refactor(...)`。
2. **文档治理与功能改动禁止同批提交**。
3. 提交信息末行写 `memory: 04-change-memory.md#<条目>`；纯机械改动写 `memory: n/a（原因）`。
4. 他人未提交改动不得清理、覆盖或纳入本次提交。
5. 提交前钩子：`git config core.hooksPath .githooks`（警告模式，不阻断）。

---

## 4. 契约变更控制

| 场景 | 前置动作 |
| --- | --- |
| 新增/修改接口调用 | 先在 `docs/specs/` 出方案 → 与后端契约核对 → 更新 [API 接口目录](../../03-api/README.md) 与类型定义 → 补/改契约测试 |
| 新增页面/路由 | 登记 `src/router/dynamic.ts` 的 `VIEW_REGISTRY` → 同步 `AGENTS.md` 与 [认证与路由架构](../../02-architecture/auth-and-routing.md) |
| 认证/请求层行为变更 | 先在 `docs/specs/` 出方案 → 更新 [认证与路由架构](../../02-architecture/auth-and-routing.md) 与 `AGENTS.md` §4/§5 → 补请求层单测 |
| 分页口径调整 | 禁止全局替换；按接口逐条核对 `MEMORY-CARD.md` §5 |
| 网关前缀新增 | 必须由后端同步放开；前端不得调用 `/internal/v1/**` |

---

## 5. 配置与环境变量控制

| 变量 | 环境 | 作用 | 约束 |
| --- | --- | --- | --- |
| `VITE_API_PROXY_TARGET` | 开发 | Vite 代理目标（默认 `http://127.0.0.1:8080`） | 仅开发使用 |
| `VITE_API_BASE_URL` | 生产（构建期） | 跨域部署时的后端网关地址；同域留空 | 会编译进产物，不得含密钥 |
| `VITE_OAUTH2_CLIENT_ID` | 全部 | OAuth2 客户端 ID | 必须与后端 `client_id` 一致 |
| `VITE_AUTH_TENANT_ENABLED` | 可选 | 是否启用登录页租户标识输入 | 单体部署保持空/false |
| `API_PROXY_PASS` | 容器运行期 | Nginx upstream（默认 `http://apex-gateway:8080`） | 由 `container-entrypoint.sh` 渲染 |

配置纪律：

1. 新增变量须同步 `.env.example`、`src/env.d.ts` 与运行时读取三方一致，并更新 [部署使用指南](../../01-guides/deployment.md) §5。
2. 只提交 `.env.example`；`.env`、`.env.development`、`.env.production`、`.env.local` 均为本地生成文件，不入库、不随源码包（镜像构建读取本机 `.env.production`，无秘密）。
3. `VITE_*` 会进入浏览器，**禁止**放客户端密钥、数据库口令、私钥。

---

## 6. 发布与回滚

### 发布

1. 确认版本号与 `CHANGELOG.md` 一致。
2. `npm ci` → `npm run build` → `./scripts/build/build-image.sh --tag v<版本>`。
3. `./scripts/build/package-release.sh --version <版本>` 生成源码包与 SHA-256。
4. 打 annotated tag `v<版本>`；按分支模型合入 `test`/`master` 后同步推送 tag。
5. 部署后执行 `BASE_URL=https://<站点> npm run verify:deploy`（C1–C13）。
6. 按 [部署使用指南](../../01-guides/deployment.md) §10 冒烟清单逐项确认。

### 回滚

| 形态 | 方式 |
| --- | --- |
| 静态站点（无构建） | 还原上一版 `dist/` 备份目录；浏览器刷新即可（静态文件即改即生效） |
| 静态站点（有构建） | `git revert <sha>` → 重新 `npm run build` → 覆盖发布 |
| 容器 | 回退到上一镜像 tag 重新启动 |
| 配置回滚 | 还原上一版 `container/nginx.conf` 或环境变量后 `nginx -s reload` / 重建容器 |

回滚后必须：跑治理脚本 → 在 `docs/records/` 记录原因与影响面。

---

## 7. 留痕要求

1. 任何交付范围、契约、配置、版本变更：`docs/records/` 一条记录（范围 / 改动清单 / 验证证据 / 影响面 / 回滚方式）。
2. 每次改动：`docs/reference/ai-knowledge/04-change-memory.md` 追加台账条目（日期 / 类型 / 摘要 / 提交 / 证据 / 影响面）。
3. 结构性变化（页面/路由/依赖/契约前缀/分支/许可）：同步 `MEMORY-CARD.md`。
4. 交付文档自身变更：先改 [交付范围与基线](./delivery-scope.md)，再同步本目录索引与 `docs/README.md`。

---

**最后更新**：2026-12-19
