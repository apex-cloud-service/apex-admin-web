# scripts/build（镜像构建）

## 用途

用 Podman 基于根目录 `Containerfile` 做多阶段构建，产出运行镜像。

- 构建阶段：`node:22-alpine` + `npm ci` + `npm run build`（含 `vue-tsc --noEmit`）
- 运行阶段：`nginx:1.27-alpine`，静态产物 + `container/nginx.conf` 模板

## 入口

```bash
bash scripts/build/build-image.sh                          # apex-admin-web:latest
bash scripts/build/build-image.sh --tag v1.3.0             # 指定标签
bash scripts/build/build-image.sh --api-base-url https://api.example.com
bash scripts/build/build-image.sh --no-cache               # 禁用构建缓存
```

`--api-base-url` 优先级高于 `.env.production` 的 `VITE_API_BASE_URL`；两者都缺省时留空（同域部署走相对路径）。

## 源码交付包：`package-release.sh`

```bash
bash scripts/build/package-release.sh --version 1.3.0
bash scripts/build/package-release.sh --version 1.3.0 --out /tmp/release
```

- 用 `git archive` 生成 `apex-admin-web-<版本>.tar.gz`，只含受版本控制的文件（自动排除 `node_modules/`、`dist/`、本地 `.env`）。
- 同目录输出 `<包名>.sha256`；脚本会断言包内 `.env*` 仅 `.env.example`、且无构建/报告目录。
- `--version` 必须与 `package.json` `version` 一致，否则退出码 2。
- 退出码：`0` 成功；`1` 包内容校验失败；`2` 参数/版本/仓库错误。

## 镜像签名与验签：`sign-image.sh`

```bash
# 签名（必须按 digest，不接受 tag；默认启用 Rekor 透明日志）
./scripts/build/sign-image.sh --image 127.0.0.1:5001/apex-admin-web@sha256:<digest> \
  --key cosign.key --insecure

# 验签（默认校验透明日志包含性证明）
./scripts/build/sign-image.sh --verify --image 127.0.0.1:5001/apex-admin-web@sha256:<digest> \
  --pub cosign.pub --insecure
```

- 依赖 `cosign`（不在 package.json 内，需单独安装）。
- 拒绝按 tag 签名：tag 可变，签名对象不稳定。
- 私有/本地 registry 用 `--insecure` 跳过 TLS 校验。
- 默认写入并校验 Rekor 透明日志，提供公开可审计性；`--no-tlog` 仅在无外网时降级使用，此时验签同样需 `--no-tlog`，且**只能证明签名与公钥匹配**，交付说明必须写明。
- 私钥由交付方保管，**不入库**；公钥随交付包提供用于验签。

## 退出码

| 码 | 含义 |
| --- | --- |
| 0 | 构建成功 |
| 1 | 未找到 Podman，或构建失败 |
| 2 | 参数错误（`--tag`/`--api-base-url` 缺值） |

## 关键边界

- **构建期注入**：`VITE_API_BASE_URL` 打进产物，运行期改环境变量不能重写已打包 JS。
- **运行期注入**：只有 `API_PROXY_PASS` 经 `container/container-entrypoint.sh` 的 envsubst 生效。
- 全栈编排唯一入口在后端仓库 `podman-compose.yml`，本仓库不再提供第二份 compose。

## 关联

- [部署指南](../../docs/01-guides/deployment.md)
- 图：[guides-deployment-02](../../docs/diagrams/attachments/guides/deployment-02.svg)（镜像设计与运行期注入）
---

## 附：`gen-view-registry.mjs`（VIEW_REGISTRY 一致性校验，FE-034 W5）

### 用途

`src/router/dynamic.ts` 的 `VIEW_REGISTRY` 把「后端菜单 `component` 字符串」映射到前端视图模块。
新增页面时必须手工加一行，是「新增页面必改多处」的主要来源之一。

本脚本**不改运行时行为**，只做校验与生成建议：

1. 注册表每一项是否指向真实存在的 `.vue`（不存在的项会导致菜单 404）；
2. `src/views/**` 中是否遗漏了应注册的页面（与注册表求差集）；
3. key 与视图路径的命名一致性提示（既有人工命名不报错，仅 INFO）。

### 用法

```bash
node scripts/build/gen-view-registry.mjs             # 明细输出
node scripts/build/gen-view-registry.mjs --strict    # 有未注册页则 exit 1（CI 用）
node scripts/build/gen-view-registry.mjs --emit      # 输出可直接替换的注册表片段
npm run check:registry                               # 等价于 --strict
```

### fail-closed 与 allowlist

- 注册表指向不存在的文件 → **无论是否 `--strict` 都视为失败**（运行时必致 404）。
- 未注册页面 → 默认告警，`--strict` 时失败。
- 静态路由页（`login`、`oauth2/*`、`public/*`、`error/*`）、作为子组件的页面
  （`workflow/monitor/*`、`dashboard/components/*`）、演示页（`demo/*`）
  已在脚本内 `ALLOWLIST` 显式登记，不视为缺陷。

### 已知边界

- 只扫描 `src/views/**`，`src/components/` 与 `src/layouts/` 不参与；
- 后端 `component` 的命名约定由脚本推断（`<域>/<页>/index`），与后端种子不一致处需人工登记；
- 「已注册但后端菜单未使用」无法由本仓判定，须对照后端菜单数据核验。
