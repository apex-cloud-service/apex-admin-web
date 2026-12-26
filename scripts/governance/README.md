# 治理脚本说明（apex-admin-web）

本目录脚本是「项目任务管理规范」的执行工具，**只读扫描、不改代码、默认只警告**。
规范正文见 `docs/specs/project-governance.md`。

## 1. verify-docs.sh — 文档治理自检

```bash
bash scripts/governance/verify-docs.sh            # 警告模式，永远 exit 0
bash scripts/governance/verify-docs.sh --strict   # 有问题 exit 1（可接 CI）
```

检查项：

| # | 检查 | 判据 |
| --- | --- | --- |
| 1 | 六标准目录与索引 | `docs/{tasks,specs,plans,records,reviews,notes}` 及各自 `README.md` 存在 |
| 2 | 任务大盘口径 | `docs/tasks/project-tasks.md` 含 `P0–P3`、`待规划`、`FE-` |
| 3 | 治理规范 | `AGENTS.md` 含第 0 章；`docs/README.md` 含治理索引 |
| 4 | 私有目录边界 | `.workbuddy/knowledge`、`.zcode/plans` 等不得存放 >10 行业务正文（`MIGRATED.md` 与指针文件除外） |
| 5 | 文档规模快照 | 输出 `docs` 文件数与 md/svg/mmd 数量 |
| 6 | 迁入索引可达 | `docs/reference/ai-knowledge/README.md`、`docs/archive/ai-sessions/zcode-plans/README.md` 存在 |
| 8 | 活文档断链 | 调 `check-doc-refs.sh`；私有路径残留与相对链接断链必须为 0 |
| 9 | 图表资产配对 | 调 `check-diagram-assets.sh`；`.mmd` 必须有同名 `.svg`（根下 48 对） |
| 10 | 目录结构 | 调 `check-doc-layout.sh`；一级目录 README、总览覆盖、根目录散落、reports 分层、scripts 子目录 README、同层文档登记 |

> 架构基线（`check-arch-baseline.sh`：读 `config/architecture-baseline.json` 校验六上下文四层落位、interfaces 位置、`interfaces-enabled` 开关有效性、迁移脚本数、ArchUnit 守卫文件）**不在 verify-docs 内**，由 `.github/workflows/ci.yml` 的 `arch-baseline` job 单独执行。其后端部分依赖同级目录 `../apex-scaffold`，该路径不存在时输出 `[SKIP]` 并仍 exit 0，保证前端仓独立 CI 可运行。

## 2. audit-frontend-rules.sh — 前端红线扫描

```bash
bash scripts/governance/audit-frontend-rules.sh           # 默认警告
bash scripts/governance/audit-frontend-rules.sh --strict   # 有阻断项 exit 1
```

检查项：

| # | 检查 | 说明 |
| --- | --- | --- |
| 1 | 越权 Axios 实例 | `axios.create(` 仅允许出现在 `src/utils/request.ts` |
| 2 | 会话键绕过 | 只查 `localStorage/sessionStorage.(get|set|remove)Item('access_token')`；OAuth2 协议字段名不计入 |
| 3 | `: any` 规模 | 输出命中数（技术债指标，登记 FE-005） |
| 4 | `<script setup>` 覆盖 | `src` 下 `.vue` 未使用 `script setup` 即命中（`App.vue` 豁免） |
| 5 | 死代码注释抽样 | 前 10 条，人工确认 |

已知指标（2026-11-16 第三批）：越权 Axios 0、会话键绕过 0、**`: any` 0 处（仅 CSS `overflow-wrap: anywhere` 会被字面匹配，用 `grep -rnE ": any\b"` 可排除）**、全部 `.vue` 已用 `script setup`。

## 3. 与 pre-commit 的关系

`.githooks/pre-commit` 在提交涉及 `docs/`、`AGENTS.md`、`scripts/governance`、`.githooks/` 时自动跑 `verify-docs.sh`，
另做「图表删除告警」与「>5MB 大文件提醒」。**永不阻断提交**。

```bash
git config core.hooksPath .githooks   # 每人执行一次
git config --unset core.hooksPath     # 临时关闭
```

## 4. 约定

1. 脚本不得修改仓库文件；只允许读与打印。
2. 新增检查项必须同步更新本 README 与 `docs/specs/project-governance.md` §8。
3. macOS 自带 bash 3.2：避免 `case ... ;;` 嵌在命令替换里；变量紧跟中文标点时用 `${VAR}`。
## 5. `check-doc-refs.sh`（活文档指针自检，2026-11-16 新增）

| 项 | 说明 |
| --- | --- |
| 检查 1 | 受控 Markdown 中是否仍指向 AI 私有目录（`.workbuddy/knowledge|reports/`、`.zcode/plans/`、`.trae/documents/`） |
| 检查 2 | Markdown 相对链接是否可达（目标是 `.md` 文件的相对链接） |
| 豁免 | ① `docs/_archive/` 前缀整体豁免 ② `doc-refs-allowlist.txt` 列出的文件 ③ 行内含「原文未入库」 |
| 接入 | `verify-docs.sh` 第 8 项 |
| 严格模式 | `bash scripts/governance/check-doc-refs.sh --strict` |

**为什么新增**：跨仓指针（`apex-scaffold/.trae/documents...`）失效、`docs/archive/legacy-docs` 相对层级写错，旧自检都发现不了。


## 6. `check-memory-sync.sh`（记忆台账同步校验，2026-11-16 新增）

| 项 | 说明 |
| --- | --- |
| 目的 | 强制「任何改动都写入记忆台账」，落实规范 §5.4 |
| 查什么 | ① 本次暂存改动里是否包含记忆台账 `docs/reference/ai-knowledge/04-change-memory.md`（后端仓为 `07-change-memory.md`，脚本自动探测）② 提交信息是否带 `memory:` 标记 |
| 阻断 | 默认**只告警**（exit 0），`--strict` 才 exit 1 |
| 接入点 | `.githooks/pre-commit` 第 0 步（所有提交都跑）+ `.githooks/commit-msg`（校验提交信息） |
| 例外 | 纯机械改动（格式化、改错字）在提交信息写 `memory: n/a（原因）` |

```bash
bash scripts/governance/check-memory-sync.sh
bash scripts/governance/check-memory-sync.sh --msg "$(cat .git/COMMIT_EDITMSG)"
bash scripts/governance/check-memory-sync.sh --strict            # CI 用，缺登记即失败
```

## 7. `check-diagram-assets.sh`（图表资产配对，2026-11-16 第三批新增）

| 项 | 说明 |
| --- | --- |
| 目的 | 落实 FE-007：`docs/` 下每张 Mermaid 图都必须「`.mmd` 源 + 同名 `.svg` 导出件」成对存在 |
| 查什么 | 遍历 `docs/**/*.mmd`，`${f%.mmd}.svg` 不存在即记为缺口 |
| 输出 | `mmd 总数 N · 缺失 M`；缺失逐条打印 `[MISS]` |
| 阻断 | 默认警告（exit 0），`--strict` 有缺口 exit 1 |
| 接入 | `verify-docs.sh` 第 9 项；`.githooks/pre-commit` 间接覆盖 |

```bash
bash scripts/governance/check-diagram-assets.sh            # 警告
bash scripts/governance/check-diagram-assets.sh --strict   # CI
```

重新导出（`mmdc` 10.9.1）：

```bash
for f in docs/diagrams*.mmd; do
  npx -y @mermaid-js/mermaid-cli@10.9.1 -q -i "$f" -o "${f%.mmd}.svg" -b white
done
```

> 命名规则、39 对清单与两个已踩过的语法坑（边标签 `|`、节点标签 `${}`/`/` 开头）见 `docs/diagrams/README.md`。

## 8. `check-doc-layout.sh`（目录结构规范化自检，2026-11-16 新增）

| 断言 | 内容 |
| --- | --- |
| 1 | `docs/` 下每个一级目录**都有 `README.md`** |
| 2 | 一级目录在脚本 `EXPECTED` 白名单内（新增目录要同步脚本） |
| 3 | `docs/README.md` 的「🗂 目录总览」覆盖全部一级目录 |
| 4 | 仓库根目录无散落业务 Markdown（白名单：门面 + 许可 + 行为准则 + 安全策略） |
| 5 | `reports/` 已按测试类型分层（`e2e`/`unit`/`coverage`/`lighthouse`/`stress`）+ `reports/README.md` 存在（`audit` 可选） |
| 阻断 | 默认警告（exit 0），`--strict` 有问题 exit 1 |
| 接入 | `verify-docs.sh` 第 10 项 |

```bash
bash scripts/governance/check-doc-layout.sh            # 明细
bash scripts/governance/check-doc-layout.sh --strict   # CI
```

## 9. `__tests__/governance-selftest.sh`（治理脚本自测）

| 项 | 说明 |
| --- | --- |
| 目的 | 验证治理脚本本身能识别违规、放行合规样例，防止「脚本静默失效」 |
| 用法 | `bash scripts/governance/__tests__/governance-selftest.sh` |
| 输出 | 逐条 `[OK]/[FAIL]` 与总数；全部通过 exit 0，任一失败 exit 1 |
| 接入 | `.github/workflows/ci.yml` 的 `docs-and-rules` job |
| 约定 | 自测只读运行，不修改仓库文件；新增检查项时补对应正反样例 |

## 10. `check-arch-baseline.sh`（架构基线校验，2026-12-14 新增）

| 项 | 说明 |
| --- | --- |
| 目的 | 把「当前认定为正确的架构形态」声明为数据（`config/architecture-baseline.json`），使形态变化成为一次**显式配置改动**，而非隐式漂移 |
| 判据 | ① 基线文件存在且为合法 JSON；② schema 渲染器文件 / 消费者页面 / 样例齐全；③ 页面总数与 `el-table-column` 计数漂移告警；④ 六上下文组件模块与 `layersPresent` 四层目录；⑤ `interfacesPlacement` 与目录实际位置一致（`find -maxdepth 2`，同时覆盖包根与子域）；⑥ `effective=false` 的 `interfaces-enabled` 开关确实未被实现；⑦ ArchUnit 守卫文件齐全 |
| 用法 | `bash scripts/governance/check-arch-baseline.sh`（警告）/ `--strict`（CI，有缺口 exit 1） |
| 后端依赖 | 读 `backend.repoPath`（默认 `../apex-scaffold`）。**路径不存在时第 3–5 项整体 SKIP 并仍 exit 0**，SKIP 会打印原因，不会被误读为「后端校验通过」 |
| 自测 | `bash scripts/governance/__tests__/arch-baseline-selftest.sh`（临时目录合成仓库，10 项正反用例） |
| 断链检查器自测 | `bash scripts/governance/__tests__/doc-refs-selftest.sh`（7 项；含「未跟踪文件断链」专项回归——`check-doc-refs.py` 早期只扫已跟踪文件，会漏报新增文档的断链） |
| API 生成器自测 | `bash scripts/governance/__tests__/gen-api-selftest.sh`（8 项；含「嵌套泛型漏检」「驼峰子串误匹配」两个真 bug 的回归——见 `scripts/build/gen-api-from-routes.mjs` 头注） |
| 接入 | `.github/workflows/ci.yml` 的 `arch-baseline` job |
| 变更约束 | 改基线 = 改架构预期，必须先走 `docs/specs` 方案评审；**不允许为通过校验而放宽** |

## 11. 变更口径

治理脚本的行为（新增/修改检查项、退出码、输出格式）属受控变更：必须同步本 README、`docs/specs/project-governance.md` §8 与 `.github/workflows/ci.yml`，并在 `docs/records/` 留痕。
