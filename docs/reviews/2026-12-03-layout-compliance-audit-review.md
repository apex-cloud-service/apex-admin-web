# 目录归位合规审计（2026-12-03）

> 评审对象：全仓文档 / 脚本 / 配置文件目录布局（基准：`docs/specs/project-governance.md` v1.3）。
> 审计方式：机器校验（治理脚本 `--strict`）+ 内容级逐文件职责比对（文件标题/正文职责 vs 所在目录职责）。
> 业主决策：以现行规范为唯一基准做逐文件受控归位，不动既有目录名；根目录工具链配置文件保持不动。

## 1. 审计范围与结论

| 范围 | 方式 | 结论 |
| --- | --- | --- |
| `docs/` 13 个一级目录 | `check-doc-layout.sh --strict`（README 齐全、总览覆盖、同层登记） | ✅ 0 项 |
| 全仓 Markdown 链接 | `check-doc-refs.sh --strict`（活文档断链 + 私有路径残留） | ✅ 0 项 |
| 图表资产 | `check-diagram-assets.sh`（39 现行 + 22 legacy 成对） | ✅ 缺失 0 |
| 根目录洁净 | `check-doc-layout.sh` 第 4 项（仅门面/治理文档） | ✅ 5 个白名单文件 |
| `scripts/` 9 子目录 | README 登记 + 子目录无散落脚本 | ✅ 合规 |
| 内容级职责比对 | 逐文件标题/正文 vs 目录职责（§3.1 六目录 + 既有目录） | ⚠️ 2 处偏差（已归位） |
| 配置文件一致性 | 只核不动（见 §3） | ✅ 0 偏差 |

## 2. 归位偏差明细（已处置）

| 文件 | 原目录 → 新目录 | 依据 | 处置 |
| --- | --- | --- | --- |
| `auth-tenant-adaptation.md` | `docs/01-guides` → `docs/reviews/` | 正文为「统一权限认证与多租户前端适配**评审**」（2026-10-26），评审结论应归 `docs/reviews/`（规范 §3.1） | `git mv` + 全部活引用更新 + [MIGRATED.md 指针](../01-guides/MIGRATED.md) |
| `config-maintenance-coverage.md` | `docs/01-guides` → `docs/reference/` | 正文为「功能配置与数据维护能力**覆盖说明**」持续维护基线，应归 `docs/reference/`（规范 §3.1） | 同上 |

两文件**只移动不改名**（§3.4 命名规范只约束新产出；改名放大链接改动面，违背最小变更）。迁移清单与引用更新明细见[迁移留痕](../records/2026-12-03-docs-layout-compliance-audit.md)。

不迁移项（审计确认职责相符）：`docs/01-guides` 其余 5 篇均为操作性指南；`docs/specs|plans|records|reviews|tasks|notes|api|architecture|features|archived|diagrams|reference` 各文件与目录职责一致；`scripts/` 各子目录文件与 README 描述一致（`scripts/data/archive` 历史件已在 README 登记）。

## 3. 配置文件一致性审计（只核不动）

| 审计项 | 结果 |
| --- | --- |
| `.env.example`（4 键）↔ `src/env.d.ts`（4 键）↔ 运行时使用 | ✅ 一致；`VITE_API_PROXY_TARGET` 仅 `vite.config.ts`（dev 代理）使用，其余 3 键在 `src/` 经 `import.meta.env` 使用 |
| `package.json` scripts ↔ `scripts/README.md` + 各子目录 README ↔ `AGENTS.md` §2 ↔ `.github/workflows/ci.yml` | ✅ 四方一致；CI 引用的治理脚本与 npm scripts 全部真实存在 |
| `.githooks/`（commit-msg / pre-commit / pre-push） | ✅ 规范 §5.2/§8 有说明（`git config core.hooksPath .githooks`，pre-commit 只警告不阻断） |
| `container/nginx.conf`、`Containerfile`、`.containerignore` | ✅ 文件存在且被 `docs/01-guides/deployment.md` 引用，路径可达 |
| AI 私有目录（.workbuddy/.zcode 等） | ✅ 被 `.gitignore` 整体忽略，符合规范 §4/§5 |

## 4. 验证证据

```text
verify-docs.sh --strict       → ✅ 文档治理自检通过（0 项问题）
check-doc-refs.sh --strict    → == 结果：0 项 ==
check-doc-layout.sh --strict  → 目录结构自检通过（0 项）
check-diagram-assets.sh       → 合计 mmd 61 张 · 缺失 0 [OK] 全部配对
audit-frontend-rules.sh       → ✅ 前端红线扫描无阻断项
npm run check:registry        → ✅ VIEW_REGISTRY 校验通过（51 项，65 个视图）
git diff --check              → 干净
```

## 5. 结论与后续

- **APPROVE**（自检口径）：目录布局在受控归位后与规范 v1.3 完全一致，全部活文档链接可达，配置文件引用零偏差。
- 后续约定：新产出按 §3.1 六目录 + 既有目录归位；归位类改动沿用本轮模式（git mv + 引用同批更新 + MIGRATED.md 指针 + records 留痕 + 台账登记）。

---

**最后更新**：2026-12-03
