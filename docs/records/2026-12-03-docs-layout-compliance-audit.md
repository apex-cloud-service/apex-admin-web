# 目录归位合规审计执行记录（2026-12-03）

> 任务：按 AI 项目管理规范（`docs/specs/project-governance.md` v1.3）对全仓文档/脚本/配置做目录归位审计与受控归位。
> 基线：`dev` 分支工作区（含同日未提交的文档对齐批次）；评审报告见 [2026-12-03-layout-compliance-audit-review.md](../reviews/2026-12-03-layout-compliance-audit-review.md)。

## 1. 迁移清单（规范 §3.2 受控归位五项准入）

| # | 原路径 | 新路径 | 迁移理由（一句话） |
| --- | --- | --- | --- |
| 1 | `docs/01-guides/auth-tenant-adaptation.md` | `docs/reviews/auth-tenant-adaptation.md` | 正文是评审结论（标题自证「评审」），职责 ≠ 指南目录 |
| 2 | `docs/01-guides/config-maintenance-coverage.md` | `docs/reference/config-maintenance-coverage.md` | 正文是持续维护的覆盖基线说明，职责 ≠ 指南目录 |

- 迁移方式：`git mv`（保留历史，可单独 `git revert`）；文件名不变（旧名不复用，规范 §3.2 条件 4）。
- 指针：新增 `docs/01-guides/MIGRATED.md`（原目录可发现性，规范 §3.3）。
- 未做整目录搬迁；除上述 2 文件外全仓零移动（审计确认其余文件职责相符）。

## 2. 引用更新清单（同批完成，活文档全量）

| 文件 | 改动 |
| --- | --- |
| `README.md` | §关键约定 L153 链接改 `docs/reviews/auth-tenant-adaptation.md` |
| `AGENTS.md` | §租户适配路径 L154 改 `docs/reviews/auth-tenant-adaptation.md` |
| `docs/README.md` | 「开发指南」移出 2 条；「评审」小节 +1（reviews/auth-tenant-adaptation.md）；「参考文档」+1（reference/config-maintenance-coverage.md） |
| `docs/01-guides/README.md` | 删除 2 条旧索引；新增 MIGRATED.md 登记行 + 「已迁出」小节；用途边界补「评审 → reviews、参考基线 → reference」 |
| `docs/reviews/README.md` | 索引 +1（2026-10-26 auth-tenant-adaptation.md，注明归位来源） |
| `docs/reference/README.md` | 索引 +1（config-maintenance-coverage.md，注明归位来源） |
| `docs/reference/config-maintenance-coverage.md` | 文内配套评审链接改 `../reviews/auth-tenant-adaptation.md`，文首注归位说明 |
| `docs/02-architecture/auth-and-routing.md` | L28 链接改 `../reviews/auth-tenant-adaptation.md` |

历史豁免（规范 §3.6，白名单已覆盖，未改动）：`CHANGELOG.md`、`MEMORY-CARD.md` 历史条目、`docs/archive/legacy-docs**`（均为行内代码路径）。

## 3. 配置审计结论（只核不动）

- `.env.example` / `src/env.d.ts` / 运行时使用三方一致（4 键）；`VITE_API_PROXY_TARGET` 仅 vite.config.ts 使用。
- `package.json` scripts ↔ scripts 各 README ↔ AGENTS.md §2 ↔ CI 四方一致。
- `.githooks/`、`container/*`、`Containerfile`、`.containerignore` 文档引用路径全部可达。
- 零偏差，未修改任何配置文件。

## 4. 验证

```text
npx vitest（未触发：本轮零 src 改动）
verify-docs.sh --strict / check-doc-refs.sh --strict / check-doc-layout.sh --strict
check-diagram-assets.sh / audit-frontend-rules.sh --strict / npm run check:registry
git diff --check
→ 迁移批次结束后全部归 0（输出见评审报告 §4）
```

## 5. 回滚

`git revert` 本批涉及文件（2 个 git mv + 8 处引用 + 3 个新文档），或按文件逐一恢复原路径并还原引用。

---

**最后更新**：2026-12-03
