# 2026-12-26 双仓「AI 项目目录规范 v2」统一重构（FE-043 / BE-122）

## 范围

- 依据：`apex-scaffold/docs/plans/2026-12-26-ai-project-layout-reorg-plan.md`（业主 2026-12-26 确认「全面重构 / 图表按类型分子目录并重命名 / 归档区按新结构整理」）。
- 对象：`apex-admin-web`（本仓，FE-043）与 `apex-scaffold`（BE-122）的 `docs/`、`docs/diagrams/`、`scripts/` 目录结构、全部链接与治理门禁；**不改业务代码与测试断言**。
- 映射清单：[2026-12-26-ai-project-layout-map.tsv](./2026-12-26-ai-project-layout-map.tsv)（本仓 231 条 `old → new`）。

## 改动清单

### 1) docs 一级目录归并（本仓，13 个）

| 原路径 | 新路径 |
| --- | --- |
| `docs/guides/` | `docs/01-guides/` |
| `docs/features/` | `docs/01-guides/features/` |
| `docs/architecture/` | `docs/02-architecture/` |
| `docs/api/` | `docs/03-api/` |
| `docs/delivery/` | `docs/07-commercial/delivery/` |
| `docs/archived/ai-sessions/` | `docs/archive/ai-sessions/` |
| `docs/archived/project-reports/` | `docs/archive/project-reports/` |
| `docs/archived/` 根下历史 md | `docs/archive/legacy-docs/` |
| `docs/archived/README.md` | `docs/archive/README.md` |
| `docs/diagrams/_legacy/` | `docs/archive/diagrams/` |

一级目录白名单：`01-guides 02-architecture 03-api 07-commercial archive diagrams notes plans records reference reviews specs tasks`。

### 2) 图表分类 + 重命名（本仓）

- 现行图 48 对按类型迁入 `docs/diagrams/{architecture,flow,sequence,state,attachments/{api,architecture,guides,reviews,plans,specs,archived}}/`；历史图 22 对迁入 `docs/archive/diagrams/{attachments/...}/`；文件名统一小写 kebab-case 语义名（去数字前缀与来源前缀）。
- 计数不变：**SVG 70 / MMD 70**（现行 48 + 归档 22），配对缺口 0。
- 重建 `docs/diagrams/README.md`、`docs/archive/diagrams/README.md`。

### 3) scripts 分组归并（本仓，6 组）

`database/`→`data/`、`integration/`→`test/integration/`、`performance/`→`test/performance/`、`verify/`→`test/verify/`、`quality/`→`ci/quality/`、`security/`→`ci/security/`；`build/`、`dev/`、`governance/` 保持稳定。新增 `scripts/test/README.md`、`scripts/ci/README.md`；迁入脚本内部相对根路径同步上移一级（`ci/quality` 的 `ROOT`、`ci/security`、`test/integration`、`test/performance`），已 `bash -n` 校验。

### 4) 链接、索引与配置

- 全仓 Markdown/HTML 相对链接、路径字面量、跨仓 `../apex-scaffold/...` 引用、`package.json`/`config/architecture-baseline.json`/CI workflow/hooks 中的脚本与文档路径按映射改写；归档区链接同步改写为可达路径。
- 重建 `docs/README.md` 目录总览与归置规则、新增 `docs/07-commercial/README.md`、更新 `docs/archive/README.md`、`scripts/README.md` 及各分组 README。

### 5) 治理条款与门禁

- `AGENTS.md` 第 0 章 §0.2 改写为 v2 布局与图表规则；附录 A 中 7 类被移动路径改写为新路径，并按治理重钉 `scripts/dev/apex-preflight.sh` 的 `H_EXPECT`（`e96bbdbc…`，行数 700 不变）。
- `scripts/governance/check-doc-layout.sh`：新 13 目录白名单 + scripts 6 组白名单（一级/二级 README）+ `docs/diagrams/` 禁平铺与子目录白名单；`check-diagram-assets.sh` 递归扫描类型子目录；`check-doc-refs.py` `ARCHIVE_PREFIX="docs/archive/"`；`doc-refs-allowlist.txt` 路径随迁。

## 验证证据（本仓，2026-12-26 实跑）

| 命令 | 结果 |
| --- | --- |
| `bash scripts/governance/check-doc-layout.sh --strict` | 通过（0 项） |
| `bash scripts/governance/check-diagram-assets.sh --strict` | 通过（现行 48 张 + 归档 22 张 = 70 张，缺失 0） |
| `bash scripts/governance/check-doc-refs.sh --strict` | 0 项（无私有目录路径残留、无断链） |
| `bash scripts/governance/verify-docs.sh --strict` | 0 项问题（SVG 70 / MMD 70） |
| `bash scripts/dev/apex-preflight.sh --fast` | FAIL=0（AGENTS.md 附录 A 新哈希校验通过） |
| `npm run lint` | 0 error（33 warning，与基线一致） |
| `npm run format:check` | All matched files use Prettier code style |
| `npm run build`（`vue-tsc --noEmit && vite build`） | 通过（✓ built in 44.02s） |
| `npx vitest run` | 108 个测试文件 / **988 用例全部通过** |
| `npm run test:report` | 通过；`scripts/ci/quality/normalize-test-report.mjs` 正常执行（归一化完成：3 个文件已改写） |
| `npm run check:registry` | VIEW_REGISTRY 校验通过（59 项，77 个视图） |
| `npm run check:comments` | 通过（325 个文件注释规范齐全） |
| 全量 SVG XML 解析（70 个） | 全部有效、0 损坏 |
| `npx playwright test --project=chromium` | 38 passed / 1 skipped |
| `npx playwright test --project=firefox --workers=1 e2e/auth.spec.ts e2e/pro-page.spec.ts` | 11 passed |
| `npx playwright test --project=webkit --workers=1 e2e/auth.spec.ts e2e/pro-page.spec.ts` | 11 passed |

## 影响面

- 仅文档、图表资产、脚本目录/路径与配置中的路径引用；业务前端源码与测试断言未改动。
- 旧路径残留仅存在于：迁移记录/清单、README/AGENTS 的「v2 归并说明」、历史归档正文叙述（`docs/archive/**`）、图表 SVG/MMD 内文字标签。

## 未验证项

- 无（2026-12-26 补验：`npm run build`、`lint`、`format:check`、`vitest` 全量、`test:report`、`check:registry`、`check:comments` 均通过；SVG XML 完整性通过）。
- 说明：未重绘任何 SVG（仅移动与改名，内容未改）；Playwright 默认并行全量运行时 firefox `pro-page.spec.ts` 出现 4 例偶发失败（单例/串行复跑均通过，属并行负载 flake，非本次改动回归）；真实后端 `npm run test:e2e:real` 未在本轮执行（需启动真实后端栈，属独立运行条件）。

## 回滚方式

- 未提交前：`git restore --staged --worktree .` 并按清单反向 `git mv`；禁止 `git reset --hard`。
- 已提交后：`git revert <commit>`。
