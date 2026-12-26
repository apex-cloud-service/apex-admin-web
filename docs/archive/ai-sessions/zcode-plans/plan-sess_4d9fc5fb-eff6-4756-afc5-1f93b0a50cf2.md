## Context

本仓已有一轮交付文档补齐（`d8e7f7b`），但对照 `AGENTS.md` 第 0 章、`docs/specs/project-governance.md` 与 `docs/07-commercial/delivery` 自身口径逐项复核后，仍存在四类会直接影响「能否按标准交付」的问题：

1. **治理未登记**：`docs/07-commercial/delivery` 已是 14 个一级目录之一并被治理脚本强制校验，但 `AGENTS.md` 0.2 的标准子目录表与治理规范 §3.1 都没有它；`MEMORY-CARD.md` 作为根目录文档也没有例外说明。
2. **交付文档事实错误**：需求追踪矩阵称 `notify`/`integration`/`iot` 无契约测试，实际 `src/api/platform.test.ts` 已覆盖；交付物清单把未入库的 `.env.production` 列为交付模板；多处写「5 个治理脚本」而实际治理脚本为 6 个（含 `check-memory-sync.sh`）+ 自测。
3. **状态与口径漂移**：FE-034 在 specs/plans README 仍写「待业主确认、未实施」，任务大盘写「已合入 dev/test/master」；图表实际 39 对，治理规范 §3.5/§9.3、`_legacy/README` 仍写 36 对；`CONTRIBUTING.md` 仍写 `main` 为默认分支；`01-current-state.md` 同文件内 6 spec 与 9 spec 并存。
4. **工程门禁与交付卫生缺口**：CI 只有治理 + 构建两个 job，无单测门禁；`.containerignore` 未排除 `.runtime/`（含本地私钥）、`logs/`（130MB）与报告；`.gitignore` 缺 `.freebuff/`；`engines` 声明 Node >=18 与 Vitest 5 实际要求冲突；无源码包 + SHA256 打包脚本、无版本 tag。

目标：在不改业务代码、不改 AGENTS 附录 A 的前提下，完成治理登记、事实纠错、交付文档补齐、工程门禁加固与 1.3.0 发布基线建立。

---

## 批次 A：治理登记与事实纠错（文档）

**A1. `AGENTS.md`（仅第 0 章，附录 A 不动）**
- 0.2.2 表增 `docs/07-commercial/delivery` 行：交付管理（范围/交付物/追踪/质量/风险/变更/验收/交接/版本说明）→ `docs/07-commercial/delivery/README.md`；0.2.1 补一句根目录例外：`MEMORY-CARD.md` 为一页式导航卡，属门面例外（业务正文仍只在 `docs/`）。
- 0.7 自检命令补齐为 6 个脚本 + `governance-selftest.sh`（现只列 3 个）。
- 0.10 勘误表新增 3 行：附录 A §1「版本 1.2.0」→ 1.3.0；§1「Node >=18」→ `^22.12 || ^24 || >=26`（Vitest 5 要求）；§3.3「Node 18 Alpine」→ `Containerfile` 用 `node:22-alpine`。

**A2. `docs/specs/project-governance.md` 升 v1.4**
- 版本头 + 修订点：docs/07-commercial/delivery 登记、图表 39 对、§8 补台账脚本与自测、MEMORY-CARD 根目录例外。
- §3.1 增 `docs/07-commercial/delivery` 说明（不替代治理六目录）；§7.5 根目录洁净补 MEMORY-CARD 例外。
- §3.5 第 5 条与 §9.3 表「36 对」→「39 对（34 现行 + 5 历史证据；22 重制 + 9 专题 + 3 FE-034 规格/计划 + 5 历史）」。
- §8 脚本表补 `check-memory-sync.sh` 与 `__tests__/governance-selftest.sh`。
- §9.4 计数按实施后实测回填。

**A3. FE-034 状态统一（以任务大盘为准：已合入、待复核关闭）**
- `docs/specs/2026-11-29-...md` 头：删除「待业主确认」与「已实施」并存的矛盾句，改为「部分实施（W1/W2/W5 已合入 dev/test/master；W3/W4/W6 未执行）；R5 APPROVE_WITH_NITS，hotfix 已修；任务状态以大盘为准」。
- `docs/plans/2026-11-29-...md` 头：`待业主确认，未执行` → `部分实施（W1/W2/W5 已落地；W3/W4/W6 未执行）`。
- `docs/specs/README.md`、`docs/plans/README.md` 对应行同步；`docs/README.md`「架构扩展方案（待确认）」改「架构扩展方案（部分实施）」并同步描述。

**A4. 记录索引状态纠错**
- `docs/records/README.md`：FE-032「尚未关闭」→「已完成（2026-11-26）」；FE-033 行「（执行中）」→「（已完成，提交 a79e202）」。

**A5. 图表与脚本口径**
- `docs/archive/diagrams/README.md`「36 对」→「39 对」。
- `scripts/governance/README.md`：verify-docs 检查项编号 1–6、9 补全为 1–10（补断链、目录结构）；「27 张清单」→「39 对」；新增 selftest 章节。
- `docs/plans/2026-11-16-directory-normalization-plan.md` 顶部加时点说明（27 对为 2026-11-16 快照，现状见 diagrams README），不改历史正文。

**A6. 门面与现状文档纠错**
- `CONTRIBUTING.md`：`main` → `dev`（远端默认分支 `master`）；质量门 `npm run test` → `npx vitest run`；Node >=18 → `^22.12 || ^24 || >=26`；§7 报告白名单补 `reports/e2e/e2e-results.xml`（「三份」→「四份」）。
- `docs/03-api/README.md` 页脚日期 → 2026-12-05。
- `docs/reference/ai-knowledge/01-current-state.md`：标题日期、`6 个 spec` → `9 个 spec / 21 用例`、工作树「未提交」→「已随 d8e7f7b 入库，本次核对时干净」、基线说明。
- `MEMORY-CARD.md`：版本 1.3.0、Node 要求、AGENTS 核对日 2026-11-13、工作树状态；计数实施后回填。

## 批次 B：交付文档与索引补齐

**B1. 交付事实纠错**
- `docs/07-commercial/delivery/requirements-traceability.md`：
  - 第 8/10 行「无契约测试」→ 指向 `platform.test.ts`（统一通知/集成中心/物联网分组）。
  - §2.1 改为精确口径：`src/api/*.test.ts` 共 31 个文件，其中 `platform.test.ts` 为跨模块用例；同名契约测试覆盖 30 个模块，`src/api` 直接触达 38 个模块；`auth-config`/`oauth2` 由 `utils/__tests__` 契约测试覆盖。
- `docs/07-commercial/delivery/deliverables.md`：`.env.production` 从交付模板移除，明确唯一入库模板为 `.env.example`；治理脚本 5 → 6 + selftest；基线改 `d8e7f7b`（本批提交为其后继）；新增 `scripts/build/package-release.sh` 与版本说明资产；§5 区分「内部包（全量 docs/）」与「客户包（不含 records/archived/tasks/reviews 内部留痕）」。
- `quality-plan.md`：CI 改 3 job（新增单测 job）；门禁 #9 改 6 脚本 + selftest；Node 环境矩阵校正。
- `acceptance-plan.md` A5、`handover-checklist.md` §1 同步 6 脚本；handover 移除 `.env.production`、增客户包边界与「安全联系方式未填写」未验证项。
- `change-control.md`：`.env` 规则改「只提交 `.env.example`；`.env.production`/`.env.development` 本地生成、不入库」；发布步骤补 tag 与 SHA256。
- `risk-register.md`：新增 R-11「CI 缺单测门禁」（本批缓解）、R-12「版本与 tag 落后于交付内容」（本批关闭）、R-13「历史记录含本地测试口令，客户包需排除内部留痕」（缓解中）。
- `delivery-scope.md`：origin SSH 地址与 443 细节改为「仓库地址由交付渠道提供」；版本 1.3.0；Node 行校正。
- `docs/07-commercial/delivery/README.md`：清单改「八件套 + 版本发布说明」；基线同步。

**B2. 索引与登记补齐**
- `docs/README.md`：新增「治理目录全量索引」小节，登记当前未收录的 12 篇 records、1 篇 spec（2026-11-26）、3 篇 plans、4 篇 reviews；新增版本说明入口；修正顶部/底部游离条目。
- `scripts/test/integration/README.md`：补 `prepare-authorization.sh`、`podman-verify-authorized.yml`、`auth-tls.conf`、`browser-business-smoke.mjs` 四行。
- `reports/README.md`：`npm run coverage` → `npm run test:coverage`。
- `.gitattributes`：`Dockerfile`/`.dockerignore` 行替换为 `Containerfile`/`.containerignore`。

**B3. 新增交付文档**
- `docs/07-commercial/delivery/release-notes-1.3.0.md`：版本、日期、范围、主要变更、验证证据、已知限制、升级说明、产物与校验和、签署位。
- `docs/records/2026-12-05-delivery-readiness-remediation.md`：范围/改动清单/验证证据/影响面/回滚/未验证项 + 标准交接包（标注「待主控补登 FE-036」）。

## 批次 C：工程门禁与交付安全

**C1. CI（`.github/workflows/ci.yml`）**
- 新增 `test` job：`npm ci` → `npx vitest run`（Node 24，`permissions: contents: read`）。
- 顶层加 `concurrency`（同分支取消旧运行）。
- E2E 暂不纳入 CI：并行冷启动存在历史 flaky，且需 Chromium 依赖；在 quality-plan 明确记录该决策与本地门禁要求。

**C2. 构建与忽略安全**
- `.containerignore` 增：`.runtime`、`logs`、`reports`、`test-results`、`.screenshots`、AI 私有目录、`.env`/`.env.development`/`.env.local`、`*.log.gz`；**保留 `.env.production`**（构建期需要 OAuth2 客户端 ID，且无秘密）。
- `.gitignore` AI 私有目录块补 `.freebuff/`。

**C3. 工具链与预检**
- `package.json`：version 1.3.0；`engines.node` 改为 `^22.12.0 || ^24.0.0 || >=26.0.0`；删除无效的 `allowScripts` 字段；同步 `package-lock.json` 顶层与 `packages[""]` 版本。
- `scripts/dev/apex-preflight.sh`：治理自检从 2 个脚本扩到 6 个（`verify-docs`、`check-doc-refs`、`check-doc-layout`、`check-diagram-assets`、`audit-frontend-rules`、`check-memory-sync --worktree`），沿用「默认 WARN、--strict 才 FAIL」语义。

**C4. 打包资产**
- 新增 `scripts/build/package-release.sh`：`--version` + `--out`，用 `git archive` 生成 `apex-admin-web-<版本>.tar.gz`（只含受控文件），输出 `.sha256`，并校验包内 `.env` 仅 `.env.example`。
- 更新 `scripts/build/README.md`、`scripts/README.md` 快速索引。

**C5. 发布基线（批次 D 合并执行）**
- `CHANGELOG.md`：`Unreleased` 全量归入 `[1.3.0] — 2026-12`，补本批 Added/Changed/Fixed/Security 条目。
- `SECURITY.md` 支持版本 1.3.x；`docs/01-guides/deployment.md` 版本与镜像 tag 示例；`docs/02-architecture/overview.md` 版本 + CI 三 job；`docs/reference/testing.md` CI 行改三 job。
- 提交完成后创建本地 annotated tag `v1.3.0`（不推送；推送命令留作交付动作）。

---

## 提交与留痕（按治理规范分批）

1. `docs(governance): 登记 delivery 目录并纠正交付事实与状态口径`（批次 A+B）
2. `chore(ci): 补单测门禁、构建上下文与预检加固`（批次 C1–C4）
3. `chore(release): 1.3.0 版本、发布说明与交付基线`（批次 C5 + D）

每批在 `04-change-memory.md` 追加一条台账（#160–#162），提交信息末行带 `memory:` 标记；**不写任务大盘**（主控权限），交接包写入记录并标注「待主控补登 FE-036」。

## 不做什么

- 不改 `AGENTS.md` 附录 A（保持 700 行哈希 `9e9f3cda…`），版本/Node 事实走 0.10 勘误表。
- 不改 `src/`、`e2e/`、业务逻辑与后端契约。
- 不重写历史 records（append-only），历史测试口令只在客户包边界与风险登记中处置，不回改原文。
- 不引入 ESLint/Prettier，不把 E2E 强行塞进 CI。
- 不推送远端、不推送 tag（需你另行确认）。

## 验证（全部只读或本地命令）

```bash
# 1. 附录 A 冻结区未变
tail -n 700 AGENTS.md | shasum -a 256   # 期望 9e9f3cda9cd00e8eab7aff3da8eadb95fe998cb12d75931939f6328862611aa3

# 2. 类型、单测、构建（无 src 改动，回归确认）
npx vue-tsc --noEmit
npx vitest run
npm run build
npm run check:registry
npm run check:comments

# 3. 治理六脚本 + 自测（全 strict）
bash scripts/governance/verify-docs.sh --strict
bash scripts/governance/check-doc-refs.sh --strict
bash scripts/governance/check-doc-layout.sh --strict
bash scripts/governance/check-diagram-assets.sh --strict
bash scripts/governance/audit-frontend-rules.sh --strict
bash scripts/governance/check-memory-sync.sh --strict --worktree
bash scripts/governance/__tests__/governance-selftest.sh

# 4. 预检与脚本语法
bash scripts/dev/apex-preflight.sh --fast
bash -n scripts/build/package-release.sh scripts/dev/apex-preflight.sh

# 5. 打包脚本实跑（输出到 /tmp）
bash scripts/build/package-release.sh --version 1.3.0 --out /tmp/apex-release-check
tar -tzf /tmp/apex-release-check/apex-admin-web-1.3.0.tar.gz | grep -E '\.env'   # 仅 .env.example
shasum -a 256 -c /tmp/apex-release-check/*.sha256

# 6. 版本一致性
grep -n '"version"' package.json package-lock.json
git tag -l 'v1.3.0'
```

验收口径：治理脚本 0 项、单测全绿、build 成功、打包校验通过、附录 A 哈希不变、tag 存在；未执行项（E2E、真实后端、镜像构建如无 Podman）在记录中显式标注为未验证。