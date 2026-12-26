# 中台架构与模板化重构执行计划（2026-12-14）

> **状态：已执行完成（2026-12-16）**——W0/W1/W2/W3/W4/W5/W6 全部落地；逐波结果见 [执行记录](../records/2026-12-14-middle-platform-review-delivery.md)（§11–§18）。原文保留为计划依据。
> **对应规格**：[2026-12-14-middle-platform-ddd-template-review.md](../specs/2026-12-14-middle-platform-ddd-template-review.md)
> **业主确认的节奏**：按域一次性全量切换；后端契约不变；允许较大范围技术选型；前端引入第三方低代码引擎（须过 W0 门槛）。
> **任务卡状态**：本计划对应任务卡**待主控补登**（依 `AGENTS.md` §0.3.11 业主直派例外，执行体不写任务大盘）。

---

## 1. 波次总图

![分波次实施与回滚路径](../diagrams/attachments/reviews/08-wave-rollback.svg)

> 图源：[08-wave-rollback.mmd](../diagrams/attachments/reviews/08-wave-rollback.mmd)

---

## 2. W0 兼容性 Spike 与落位裁决（门槛波次）

**状态：已执行（2026-12-14），裁决为「不引入第三方引擎」**

| 任务 | 结果 |
| --- | --- |
| W0-1 引擎兼容性验证 | **已完成**。候选包名更正为 `@form-create/element-ui@3.3.6`（原方案写的 `@form-create/element-plus` 在 npm 上 404）。5 项原判据 + 2 项补充判据全部实测：EP2 兼容 ✅、8 控件覆盖 ✅（`tree-select` 退化为 `el-tree`）、包体 +55.96KB gzip ✅、纯 TS 消费 ✅；**但补充判据 A（是否提供表格）❌，B（样板分布表格 573 处 > 表单 428 处）→ 覆盖面错配** |
| W0-2 ADR-002 落位裁决 | **已裁决并落地**（方案乙，后端 W1 178 文件迁移 + interfaces-enabled 真实化，见 §3 与执行记录 §17/§18） |
| W0-3 契约快照 | 部分完成（469 条路由数、DOM 语义基线已在 W3 迁移中以等价性测试固化） |

**裁决**：不引入 `@form-create/element-ui`，走预先声明的 `ProPage` 扩建回退分支。完整实测数据见 [Spike 实测记录](../notes/2026-12-14-lowcode-engine-spike-scope.md)。

**关键理由**：引擎只做表单（引擎覆盖 428 处 `el-form-item`），**不提供表格**（573 处 `el-table-column` / 44 页）——而表格是本项目样板的大头。包体占优（+55.96KB < 150KB 门槛）不足以推翻覆盖面错配。

**回退分支**：`ProPage` 扩建（已在 4 个真实页面生产验证）。**未引入任何新依赖**，`package.json` 未改动。

---

## 3. W1 后端 interfaces 落位统一

**范围**：仅移动协议层落位，不改业务逻辑、不改 HTTP 契约。

| 步骤 | 动作 | 验证 |
| --- | --- | --- |
| W1-1 | 按 ADR-002 裁决，逐域搬迁 interfaces（system 与 integration 为大头） | 每域搬迁后 ArchUnit 7 组全绿 |
| W1-2 | 收敛两个 `*AutoConfiguration` 装配路径为一条 | `mvnd -T4 -B clean verify` 通过 |
| W1-3 | 处置 3 处 `interfaces-enabled` 死配置：补齐实现 或 删除开关并同步文档 | `check-arch-baseline.sh --strict` 通过 |
| W1-4 | `apex-boot-all` 单一适配 | 单进程档真实启动验证 |

**出口条件（缺一不得进 W2）**：

```bash
# 后端
mvnd -T4 -B clean verify
bash scripts/governance/check-service-data-ownership.sh --strict
# 契约对拍：469 条路由注册行逐条比对，零变化
```

**回滚**：每域独立 commit，`git revert` 单域即回到原落位。

**已知风险**：`apex-boot-all` 全量装配历史上「可能因业务库之间装配冲突而失败」（`BootAllApplication` 类注释原文），W1-4 必须实测而非推断。

---

## 4. W2 后端生成器重写

**范围**：`apex-tools-parent/apex-generator/**`。

| 步骤 | 动作 | 理由 |
| --- | --- | --- |
| W2-1 | `routerFragment.ftl` → 产出可直接落位的 `XRouter.java` | 消除「待粘贴片段」断点 |
| W2-2 | `migrationFragment.ftl` → 产出正式版本号迁移文件 | 同上 |
| W2-3 | 重写 4 个前端模板：改为产出 `schema.ts` + 3 行 `index.vue` | 现模板产出旧式手写页，与 schema 路线矛盾 |
| W2-4 | 新增 `VIEW_REGISTRY` 与权限码片段产出 | 消除「新增页面必改 4 处」中的 2 处 |
| W2-5 | 加 `--dry-run`，默认不写文件 | 降低误生成风险 |

**出口条件**：用生成器从零生成 1 个真实模块（含后端四层 + 前端 schema），生成物直接被 ArchUnit 与 `vue-tsc` 接受。

**回滚**：生成器是独立工具模块，停用即回退；已生成代码属业务提交，单独回滚。

---

## 5. W3 前端适配层与试点

| 步骤 | 动作 | 验证 |
| --- | --- | --- |
| W3-1 | 引擎选型已裁决为**不引入**；ProPage 扩建为唯一路线 | — |
| W3-2 | 补齐缺失能力 | 见下表 |
| W3-3 | 迁移 3 个试点页 | 已完成 2 页，1 页按判据保留手写 |

**W3-2 能力补齐结果（2026-12-14 完成）**：

| 能力 | 实现 | 测试 |
| --- | --- | --- |
| 上传控件 | `FieldControl: 'file-upload'`，复用 `FileUpload` 组件，`accept` 由 schema 透传，成功写回 `url` | `custom-fields.spec.ts` 2 用例 |
| 配额三态数字 | `FieldControl: 'nullable-number'`：空=不限、`min` 默认 1（不接受 0） | 5 用例，含与普通 `number` 的差异对照 |
| 可注册自定义控件 | `custom-fields.ts` 注册表 + `FieldControl: 'custom'` + `customRender` 键；未注册时渲染**可见告警**而非静默回落 | 9 用例，含重复注册抛错、空键抛错、未注册告警 |
| 富文本 | **不抽象**：全仓仅 1 处需求，抽象成本高于收益，保留手写 | — |

**已提前完成的部分（2026-12-14 同日）**：

| 项 | 状态 | 证据 |
| --- | --- | --- |
| `ProPage` 读取 `schema.toolbar` | **已修复** | 三级优先级；`ProPage-ProForm.spec.ts` 4 用例 |
| `ProForm` 实现 `tree-select` | **已修复** | `el-tree-select` + `check-strictly` + `filterable`；6 用例 |
| `FieldOption.children` / `FormField.filterable` | **已扩展** | schema 类型层 |
| `FieldRule.validator: 'json'` | **已实现** | `useCrudPage` VALIDATORS 注册表；未注册名字 fail-loud |
| `PageSchema.defaultPageSize` | **已实现** | 缺省 20；device-rule 声明 10 |
| W3-3 试点页 1：`monitor/loginlog` | **已迁移** | 9 个等价性用例 + 1 组 E2E |
| W3-3 试点页 2：`iot/device-rule` | **已迁移**（混合模式） | 10 个等价性用例 + 1 组 E2E |
| W3-3 试点页 3：`system/dict` | **按判据保留手写** | 主从联动超出单列表模型 |

**W3-3 迁移暴露并修复的 4 个渲染器缺陷**（只有迁真实页面才会发现）：

1. `mapPageParams` 换名后 `api.page` 仍读 `pageNum` → `NaN`；
2. 每页条数硬编码 20（device-rule 原为 10）；
3. `FieldRule` 无法表达 JSON 语法校验；
4. 渲染器内置 `toggle` 键会覆盖页面自定义成功文案（且页面若再调一次会发两次请求）。

**W3-2 剩余项**：无。全部能力已补齐或明确不抽象。

**W3-3 剩余项**：`system/dict` 保留手写（主从联动超出单列表模型），非缺陷、非阻塞。

**出口条件**：

```bash
npx vue-tsc --noEmit
npx vitest run
npm run build
npm run test:e2e
npm run check:registry
bash scripts/governance/check-arch-baseline.sh --strict
```

> **2026-12-14 实测**：W3 全部出口条件已通过——`vue-tsc` exit 0；`vitest` **76 文件 / 671 用例**全绿；`build` 22.99s；`test:e2e` **23 passed**（连续 3 轮无 flaky）；`check:registry` 通过（51 项/65 视图）；`check-arch-baseline --strict` exit 0。

**回滚**：每页一 commit。

**W3 期间修复的 E2E 竞态**：`pro-page.spec.ts` 的知识空间搜索用例原先在 `poll` 命中后就断言 `urls[后一项]`，而首屏请求可能仍在飞行中 → 并发下偶发失败。已改为按「含 keyword 的请求」定位再断言分页口径，**未放宽任何重试配置**。连续 3 轮 23/23 验证稳定。

---

## 6. W4 按域整域切换

按业主选择「按域一次性全量切换」，顺序按耦合度从低到高：

| 序 | 域 | 页面数 | 说明 |
| --- | --- | --- | --- |
| 1 | monitor | 9 | 含大盘（保留手写），其余为日志/会话列表 |
| 2 | data | 3 | 含图表页（保留手写） |
| 3 | knowledge | 4 | 已有 1 页迁移完成 |
| 4 | system | 18 | 含 generator 向导 / sso 多协议（保留手写） |
| 5 | office | 11 | 含日历 / 文档（保留手写） |
| 6 | integration / iot | 3 | `connector.vue` / `device.vue` 双列表，评估后定 |

**每域出口条件**：该域迁移页测试覆盖 ≥ 80%；全量 610 用例不减少；E2E 断言不改即通过。

**整域切换的资源约束（强制）**：

`docs/07-commercial/delivery/risk-register.md` R-14 记录「9-JVM 栈在 6C/8GiB 上 OOM」。因此：

- 整域切换必须「逐域 + 短窗口并行」，禁止多域同时处于过渡态；
- 本地验证走 `apex-boot-all` 单进程档，不靠加机器解决；
- 每域切换完成后立即回到单形态，不留长期双轨。

---

## 7. W5 类型收敛

| 步骤 | 动作 |
| --- | --- |
| W5-1 | `types/index.ts`（1,776 行 / 124 接口）拆为分域文件，`index.ts` 保留再导出以零破坏 |
| W5-2 | 消解 2 组已知 DTO 冲突：`ApprovalRecord`（`approverId` 类型与枚举值冲突）、`OnlineUser`（`api/auth-config.ts` 与 `types/index.ts` 形状不同） |
| W5-3 | 分页口径适配器统一：`PageQuery{page,size}` 与 `pageNum/pageSize` 两型并存是事实，不要求后端统一 |

**出口条件**：`vue-tsc` 零错误；同名 DTO 冲突 = 0。

**回滚**：`index.ts` 保留再导出，回滚切回原单文件，调用方 import 路径不变。

---

## 8. W6 前后端贯通

**目标**：后端 OpenAPI → 前端 schema 自动产出，实现「后端加一个模块 = 前端零手写」。

| 前置 | 状态 |
| --- | --- |
| 后端 OpenAPI 导出 | 已有 `docs/03-api/openapi/openapi-latest.json`，但**成稿于 2026-10-01**，覆盖不全（78 路径 / 101 操作，而实际注册 469 条路由） |
| `openapitools.json` 配置 | 已有 `typescript-axios` → `src/api/generated`，但 `openapi.json` 与 `src/api/generated/` 均不存在，脚本从未跑通 |

**W6 必须先解决**：OpenAPI 导出覆盖率不足，无法支撑「零手写」。因此 W6 第一步是让后端导出完整 OpenAPI，第二步才是前端生成。

---

## 9. 波次依赖与并行约束

```
W0 ──► W1 ──► W2 ──► W3 ──► W4 ──► W5 ──► W6
        │                    │
        └── 与 FE-034 串行    └── 与 FE-030 不重叠（vite.config.ts 归 FE-030）
```

- W1 与 W3 可并行（不同仓库、不同文件）；
- W2 依赖 W1 的落位裁决（否则生成器产出错误落位）；
- W4 依赖 W3 的渲染器定型；
- 同一时段只允许 1 名主写执行体（AGENTS.md §0.3.9）。

---

## 10. 每波通用门禁

```bash
# 前端
npx vue-tsc --noEmit
npx vitest run
npm run build
npm run check:registry
node scripts/build/gen-schema-sample.mjs --check

# 治理
bash scripts/governance/verify-docs.sh --strict
bash scripts/governance/check-doc-refs.sh --strict
bash scripts/governance/check-doc-layout.sh --strict
bash scripts/governance/check-diagram-assets.sh --strict
bash scripts/governance/check-arch-baseline.sh --strict
bash scripts/governance/audit-frontend-rules.sh --strict
bash scripts/governance/check-memory-sync.sh --strict --worktree

# 后端（W1/W2）
mvnd -T4 -B clean verify
```

任一不过即停，不得放宽校验、不得加 `// @ts-ignore`。

---

## 11. 独立复核

- R5 必须由未参与执行的独立上下文承担，**不得自审自放**；
- 结论绑定待复核版本（commit），必改项清零后才可关闭；
- 未验证边界（真实网关联调 / 真实 K8s / 浏览器真实 OAuth 跳转）必须显式列出，不得以「历史环境已验证」代替当前结论。
