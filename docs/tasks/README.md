# 任务管理（docs/tasks）

本目录是任务治理的唯一入口。

- [任务大盘](./project-tasks.md) — 全量任务、优先级、状态、负责人、验收标准与风险登记

规则要点：
1. 仅主控智能体可写 `project-tasks.md`，其余智能体只读。
2. 一个会话只做一件任务；新需求先入表再动手。
3. 任务关闭需在 `docs/records/` 留变更记录。
4. 活跃卡必须有唯一主写、复核人、执行基线、写入范围和依赖/互斥关系；缺项不得进入「执行中」。
5. 并行任务使用独立 worktree/含任务 ID 的短分支，同一文件同一时段只允许一个主写。

## 标准交接包

执行智能体完成后回传以下内容，由主控更新任务状态：

```markdown
- 任务号 / 建议状态：
- 执行基线：分支或 worktree / 起始提交 / 最终提交或 diff
- 写入范围核对：范围内文件 / 范围外文件（应为无）
- 改动清单：新增 / 修改 / 删除
- 验证证据：命令 / 退出码或摘要 / 不可复跑项及交叉证据
- 风险与回滚：未验证边界 / 回滚提交或文件
- 下一步建议：待办 / 阻塞 / 范围外发现
```

主控只采纳完整交接包；R5 独立复核通过后才可置「已完成」。

## 2026-12-16 接收的交接包（主控待补登）

执行体（ZCode，业主直派例外 `AGENTS.md` §0.3.11）已回传中台/DDD 模板化重构（W0–W6 + 后端 W1 + interfaces-enabled 真实化）交接包，**执行体未写任务大盘**；主控请据下列材料补登任务卡并核对状态：

| 材料 | 路径 |
| --- | --- |
| 执行记录（逐波证据/未跑项/后端联动） | `docs/records/2026-12-14-middle-platform-review-delivery.md`（§1–§21） |
| 后端交接包（W1/W2/开关真实化） | `apex-scaffold/docs/records/2026-12-16-w2-generator-rewrite.md` §5（跨仓纯文本） |
| 独立 R5 复核结论 | 前后端各一份同名文件：后端 `apex-scaffold/docs/reviews/2026-12-16-middle-platform-r5-review.md`、前端 `docs/reviews/2026-12-16-middle-platform-r5-review.md`；复验结论均为 **APPROVE_WITH_NITS**（无必须修项，NITS 已处理） |
| 治理基线 | `config/architecture-baseline.json`（interfacesPlacement=component ×6；interfacesEnabledSwitches effective=true ×4） |
| 前端最新验证 | `vue-tsc` exit 0；`vitest run` 80 文件/720 用例；`build` exit 0；`playwright test` 24 passed |
| 后端最新验证 | 全仓 `mvnd -T4 -B verify` 45/45 SUCCESS（21:43 min）；`apex-boot-all` 17/17；独立进程/容器开关实测 |

建议任务卡状态：**待复核**（执行体不得自审自放；独立 R5 首轮 `REQUEST_CHANGES` → 整改 → 复验 `APPROVE_WITH_NITS` 无必须修项，待主控确认后流转）。

> 2026-12-16 续：上表交接包已由执行体按业主直派代登入 `project-tasks.md`（FE-037 / 后端 BE-112），并依据复验结论 **APPROVE_WITH_NITS**（无必须修项、NITS 已处理）置「已完成」；**业主 2026-12-16 在本会话确认关闭（追认）**，主控复核可调整；任务卡最终状态以 `project-tasks.md` 为准（见 `docs/reviews/2026-12-16-middle-platform-r5-review.md` §4.6）。
