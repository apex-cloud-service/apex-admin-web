# 中台架构与模板化重构评审方案（2026-12-14）

> **状态：已实施完成（2026-12-16）**——本文件为评审方案正文；执行结果与逐波证据见 [执行记录](../records/2026-12-14-middle-platform-review-delivery.md) §11–§18。
> **评审对象**：前端 `apex-admin-web`（`dev`，`23c34b3`）+ 后端 `apex-scaffold`（根 POM `1.3.1`）
> **业主指令**（2026-12-14 直派）：分析两仓代码实现，确认是否可重构为真正的微服务框架中台架构、采用 DDD、尽可能模板化尤其前端、尽可能通过配置完成功能。
> **业主确认的四项边界**：① 后端「契约不变的内部重构」；② 迁移节奏「按域一次性全量切换」；③ 允许较大范围技术选型；④ 前端路线「引入第三方低代码引擎」；配置范围=治理基线声明 + schema 样例 + CI 门禁；测试口径=仅新脚本 selftest。

---

## 1. 背景

### 1.1 为什么现在要评审

两仓已分别演进到「功能齐全」阶段，但**是否该重构成「真微服务中台 + DDD」**这个问题从未被系统性回答过。此前相关文档只覆盖局部：

| 既有文档 | 覆盖范围 | 未覆盖 |
| --- | --- | --- |
| 后端 ADR-001（2026-09-04） | 决策「DDD 四层 + 依赖倒置」，模块化单体优先 | 当时尚未拆分为 11 个运行模块 |
| 后端 BE-073（2026-11-29，已完成） | 容器化 / 云原生 / 数据所有权收敛 | 明确声明「继续拆分 system 为更多服务」不在范围 |
| 前端 FE-034（2026-11-29，部分实施） | 页面 schema 化 W1/W2/W5 | W3/W4/W6 未启动，且未评估第三方引擎 |
| 前端 FE-030（搁置） | 性能韧性与发布链路 | 不含模板化 |

即：**「要不要重构成新骨架」这个判断本身缺一份基于实测的结论**。本文件补上这一环。

### 1.2 结论先行

**后端已经是真正的微服务中台 + DDD 四层，不需要重构成新骨架。** 实测证据见 §2。强行重写会造成净损失：45 个 reactor、3,084 个 Java 文件、约 303k 行主代码已有 7 组 ArchUnit 守卫、一服务一库、跨上下文零 import。

**真正需要改造的是三处结构不一致**（§3 的 A/B/C），以及**前端真实的模板化洼地**（§4）。

### 1.3 现状总览

![现状实况与成熟度矩阵](../diagrams/attachments/reviews/01-current-state.svg)

> 图源：[01-current-state.mmd](../diagrams/attachments/reviews/01-current-state.mmd)

---

## 2. 事实基线（全部可复现）

### 2.1 后端：微服务中台已成立

| 判定项 | 实测证据 | 结论 |
| --- | --- | --- |
| 物理微服务拆分 | 11 个可部署模块：gateway 8080 / auth 8081 / system 8082 / office 8084 / file 8085 / workflow 8093 / integration 8094 / job 8095 / masking 8096 / aggregation 8098 / knowledge 8100 | 成立 |
| 数据所有权 | 一服务一库（8 库）+ 独立 Flyway 链（system 92 / auth 23 / workflow 6 / file 7 / office 12 / integration 4）+ `check-service-data-ownership.sh` 机器校验 | 成立 |
| DDD 四层 | 6 个上下文组件库真实存在分层：system 168/262/231/212 文件（domain/application/infrastructure/interfaces） | 成立 |
| 分层纪律 | ArchUnit 7 组：`LayeringArchTest`、`ContextBoundaryArchTest`、`NoAutowiredArchTest`、`TenantIsolationArchTest`、`TimeFieldArchTest`、`GatewayArchTest`、`KnowledgeLayeringArchTest` | 成立 |
| 跨上下文隔离 | `ContextBoundaryArchTest` 实测跨上下文 import = 0；跨域只经 `/internal/v1/**` + HMAC | 成立 |
| 服务间通信 | WebClient only；生产零 Feign、零 RestTemplate | 成立 |
| 限界上下文定义 | `docs/02-architecture/context-map.md` 定义 8 个上下文（客户-供应商 / ACL / 事件驱动 / 共享内核） | 成立 |
| 已有权威决策 | ADR-001「DDD 四层 + 依赖倒置」已采纳；BE-073 容器化/云原生已完成（2026-12-09 复核 APPROVE_WITH_NITS） | 成立 |
| 聚合根建模 | `@AggregateRoot` 全仓仅 `UserEntity` 1 处；有行为的是 `TenantEntity`（生命周期状态机 + `assertUserQuota`）、`TenantQuota`、`ApprovalProcess` | **部分成立** |

### 2.2 后端聚合建模的定性判断

多数 domain 实体是 `@Data` POJO + repository 接口。这是**贫血域模型**，但：

- system 有 54 个 repository 端口 + 9 个 gateway 端口，端口划分是健康的；
- 管理后台类系统的业务不变式本就稀少，「把 `getter/setter` 包装成方法」不产生真实价值；
- 全量重写为充血模型需要重跑 6,305 个单测 + 405 个集成测试，回归面不可控。

**决策：择点充实，不全量重写。** 只对「有状态机 / 有不变式」的 3–5 个聚合补齐行为，其余维持贫血。

### 2.3 前端：模板化洼地

| 事实 | 数值 | 证据 |
| --- | --- | --- |
| 页面总数 / 行数 | 65 个 `.vue` / 25,402 行 | `find src/views -name '*.vue' \| wc -l` |
| schema 渲染器 | `ProPage`+`ProTable`+`ProForm`+`ProSearch`+`schema.ts` = 970 行 / 5 文件 | 文件实测 |
| 渲染器生产消费者 | **仅 2 页**（`system/config`、`knowledge/space`） | `grep -rl ProPage src/views` |
| 待配置化样板 | 586 `<el-table-column>` / 74 `<el-dialog>` / 44 处内联 `FormRules` / 53 处 `ElMessageBox.confirm` | `grep -r` 统计 |
| 四个 composable 生产消费者 | **0**（`useCrud` / `useTableConfig` / `useFormDraft` / `useBreakpoint`） | grep 排除 spec |
| 类型桶 | `types/index.ts` 1,776 行 / 124 interface；已知 DTO 冲突 2 组 | 文件实测 |
| 路由注册表 | `VIEW_REGISTRY` 51 条硬编码 | `src/router/dynamic.ts` |
| 权限码 | `constants/permissions.ts` 164 行 / 94 码；页面引用 123 处 `v-permission` | grep 统计 |

---

## 3. 三个真实缺口

### A. interfaces 层落位不统一（后端最高价值项）

| 上下文 | 协议层位置 | Autoconfiguration 处理 |
| --- | --- | --- |
| system | **业务库内**（31 Router + 54 Handler） | 无协议层子开关；注释明写「按现行约定保留在业务库」 |
| integration | **业务库内**（connector / device 子域各自 interfaces） | 两个子域各一套 autoconfigure |
| auth / workflow / file / office | **运行模块内**（`apex-*-service/interfaces/router`） | 有 `interfaces-enabled` 开关，但 `AuthInterfacesConfiguration` 是**空实现** |
| knowledge | **运行模块内** | — |

**三条后果**：

1. 新增模块时「四层怎么摆」没有唯一答案，新人必然要翻 6 个不同模块抄样板；
2. `apex.component.auth.interfaces-enabled` / `workflow` / `file` 三处是**死配置**——开关存在、配置类体内无扫描逻辑、改值不改变任何装配行为（`AuthComponentAutoConfiguration` 注释自认「不再扫描不存在的包」）；
3. `apex-boot-all` 组合部署必须为两类落位写不同适配。

![interfaces 落位 before/after](../diagrams/attachments/reviews/03-interfaces-placement.svg)

> 图源：[03-interfaces-placement.mmd](../diagrams/attachments/reviews/03-interfaces-placement.mmd)

**本方案不预设裁决结果。** 统一到「运行模块」或「业务库」各有理由（前者让业务库真正与协议解耦，后者让 `apex-boot-all` 能按域装配协议层）。裁决必须走 ADR-002，并在 `config/architecture-baseline.json` 登记后才改变校验预期。

### B. 领域层偏贫血 —— 只择点充实

见 §2.2。本方案不为纯度重写实体。

### C. 生成器与前端约定脱节

`apex-generator` 已有 13 个后端模板 + 4 个前端模板，但存在三处断点：

| 断点 | 现状 | 后果 |
| --- | --- | --- |
| 后端 fragment 未升级 | `routerFragment.ftl` / `migrationFragment.ftl` 只产出「待手工粘贴的片段」 | 生成器到不了「可直接编译通过」的完成度 |
| 前端模板路线冲突 | `frontendList.ftl` 产出旧式手写页（内联 `el-table` + `el-form` + 内联 `FormRules`） | 与 `ProPage` schema 路线直接矛盾，生成的正是本轮要消灭的样板 |
| 不产出注册与权限 | 不产出 `VIEW_REGISTRY` 条目、权限码常量、正式迁移版本号 | 「新增页面必改 4 处」里的 2 处仍需手写 |

**生成器是最佳现成杠杆，但必须重写前端 4 模板 + 把 2 个 fragment 升级为正式文件。**

---

## 4. 目标架构

![目标态中台分层与模板化闭环](../diagrams/attachments/reviews/02-target-arch.svg)

> 图源：[02-target-arch.mmd](../diagrams/attachments/reviews/02-target-arch.mmd)

### 4.1 后端不变的部分

拓扑、库划分、通信方式、认证与租户语义、469 条路由全部不变。变的是「新增一个模块的唯一姿势」：

![新增一个业务模块的全链路](../diagrams/attachments/reviews/04-new-module-flow.svg)

> 图源：[04-new-module-flow.mmd](../diagrams/attachments/reviews/04-new-module-flow.mmd)

### 4.2 前端目标态：schema 是唯一事实源

![schema → 渲染器 → DOM 的运行时序](../diagrams/attachments/reviews/05-schema-render.svg)

> 图源：[05-schema-render.mmd](../diagrams/attachments/reviews/05-schema-render.mmd)

关键约束：**schema 在构建期（TS 文件、入库、受 `vue-tsc` 与 CI 校验）**，不是运行期从后端拉的元数据。这一点已由业主确认为「构建期 schema」路线，本方案不实现运行期元数据表与设计器 UI。

### 4.3 页面迁移判据

![页面迁移决策树](../diagrams/attachments/reviews/06-page-migration-tree.svg)

> 图源：[06-page-migration-tree.mmd](../diagrams/attachments/reviews/06-page-migration-tree.mmd)

判据是**可表达性**，不是行数：能落入 8 种内置控件 + 状态机行操作的就套 schema，需要向导/多标签/富文本/上传/图表联动的一律保留手写并列入清单。

### 4.4 三方对齐：菜单 → 路由 → 权限码

![菜单、路由、权限码三方对齐](../diagrams/attachments/reviews/07-perm-route-align.svg)

> 图源：[07-perm-route-align.mmd](../diagrams/attachments/reviews/07-perm-route-align.mmd)

---

## 5. 低代码引擎选型（业主指令：引入第三方引擎）

### 5.1 授权前提

`AGENTS.md` §0.5 红线原文：「技术栈不得擅自升级或替换」。业主本轮已明确授权「较大范围技术选型」，可覆盖该红线。**本节的选型结论即在该授权下作出。**

### 5.2 实测结论（2026-12-14，W0 Spike 已执行）

**候选包名更正**：原方案写的 `@form-create/element-plus` 在 npm 上**不存在**（HTTP 404）。真实包名是 **`@form-create/element-ui@3.3.6`**（历史命名遗留，实际面向 Element Plus 2）。

**五项判据实测**：

| # | 判据 | 结果 | 数据 |
| --- | --- | --- | --- |
| 1 | EP 2.14.5 + Vue 3.5.13 + TS 5.7 兼容 | 通过 | peer `vue ^3.5.12`；devDep `element-plus ^2.14.0`；`vue-tsc` exit 0；真实挂载产出 `el-form` + `el-input` |
| 2 | 覆盖 8 种 `FieldControl` | 部分 | 7 种等价；`tree-select` 退化为 `el-tree`（非 `el-tree-select`） |
| 3 | 列级自定义 slot | 不适用 | 表单字段 slot 可用，但引擎**不提供表格组件** |
| 4 | 包体增量 ≤ 150KB gzip | 通过 | **+55.96 KB gzip**（377.15 → 433.11） |
| 5 | 消费纯 TS schema | 通过 | 对象字面量直接传 `create()`，类型可约束 |

**补充判据（决定裁决）**：

| # | 判据 | 结果 |
| --- | --- | --- |
| A | 是否提供表格渲染 | 不提供。`subForm` 渲染为嵌套 `el-form`，不是 `el-table` |
| B | 本项目样板分布 | `el-form-item` **428 处**（引擎可覆盖）vs `el-table-column` **573 处 / 44 页**（引擎**不**覆盖） |

### 5.3 裁决：不引入该引擎，走 `ProPage` 扩建路线

理由按权重：

1. **覆盖面错配**：引擎只做表单（428 处），表格（573 处，多 34%）完全不覆盖，而表格正是 `ProTable` 已解决的问题。
2. **替换成本高于收益**：引入后只需重写 `ProForm`/`ProSearch`，`ProTable` 保持不变，收益仅限表单部分，且要维护两套 schema 类型体系。
3. **`tree-select` 语义不等价**：引擎给 `el-tree`，本项目已实现 `el-tree-select`；要等价需自行注册自定义组件，等于重做。
4. **包体占优不足以推翻**：+55.96KB 是成本项而非收益项。

**该结论不否定引擎本身**：`@form-create/element-ui` 在其定位（表单构建器）上是合格产品。若未来出现「表单密集、表格稀少」的场景，可重新评估。

完整实测数据见 [低代码引擎 Spike 实测记录](../notes/2026-12-14-lowcode-engine-spike-scope.md)。

### 5.4 等价扩展能力已自行补齐

不引入引擎不等于放弃扩展性。W3-2 已实现：

| 能力 | 实现 | 相当于引擎的 |
| --- | --- | --- |
| 可注册自定义控件 | `custom-fields.ts` 注册表 + `control: 'custom'` + `customRender` | 自定义组件机制 |
| 上传控件 | `control: 'file-upload'`（复用 `FileUpload`） | 上传组件 |
| 配额三态数字 | `control: 'nullable-number'`（空=不限，不接受 0） | 需业务特化的数字控件 |
| JSON 语义校验 | `FieldRule.validator: 'json'` | 校验器机制 |

**未注册的自定义控件渲染可见告警，不静默回落**——这是从 W3 的 `tree-select` 静默回落缺陷中得到的教训。

---

## 6. 影响面

### 6.1 代码范围

| 波次 | 触及路径 | 是否改契约 |
| --- | --- | --- |
| W0 | `docs/`、隔离实验目录 | 否 |
| W1 | 后端 `apex-components-parent/**/interfaces`、`apex-services-bom/**/interfaces`、`*AutoConfiguration.java`、`apex-boot-all` | **否**（仅移动落位） |
| W2 | 后端 `apex-tools-parent/apex-generator/**` | 否（工具模块） |
| W3–W4 | 前端 `src/components/pro/**`、`src/views/**`、`src/api/**`（仅类型层） | 否 |
| W5 | 前端 `src/types/**` | 否（仅编译期） |
| W6 | 两仓生成器与 schema 约定 | 否 |

### 6.2 本轮已交付的部分（文档 / 脚本 / 配置 / 测试）

| 类别 | 交付物 | 状态 |
| --- | --- | --- |
| 配置 | `config/architecture-baseline.json` | 已落地 |
| 脚本 | `scripts/governance/check-arch-baseline.sh` | 已落地，实测通过 |
| 脚本 | `scripts/governance/__tests__/arch-baseline-selftest.sh` | 已落地，10 项自测全绿 |
| 脚本 | `scripts/build/gen-schema-sample.mjs` | 已落地，`--check` 通过 |
| 配置 | `src/components/pro/samples/tenant-lifecycle.schema.ts` | 已落地 |
| 配置 | `src/components/pro/samples/login-log.schema.ts` | 已落地 |
| 测试 | `src/components/pro/__tests__/schema-samples.spec.ts` | 已落地，15 用例全绿 |
| CI | `.github/workflows/ci.yml` 新增 `arch-baseline` job | 已落地，YAML 已验证 |
| 图表 | `docs/diagrams/mp-review-01..09` 共 9 对 | 已落地，SVG 已导出 |

### 6.3 与既有任务的边界

| 既有任务 | 关系 |
| --- | --- |
| FE-034（搁置，W3/W4/W6 未启动） | 本方案是 FE-034 的**续作与再评估**：保留其 schema 路线，但重新评估「是否引入第三方引擎」，并补上 FE-034 未覆盖的生成器断点（缺口 C） |
| FE-030（搁置） | 不重叠：`vite.config.ts` 分包与图标策略仍归 FE-030 |
| BE-073（已完成） | 不重叠：容器化/云原生已完成，本方案不动部署层 |
| BE-074 / BE-076（待复核） | 不重叠：配置修复与企业版中间件 |
| ADR-001（已采纳） | 本方案是其延续：ADR-002 只裁决 interfaces 落位，不推翻四层决策 |

---

## 7. 兼容性

1. **不改 HTTP 契约**：路径、请求/响应 DTO、权限码、分页口径、认证/租户/令牌语义全部不变；
2. **不改技术栈版本**（除业主授权的低代码引擎，且需过 W0 门槛）：Vue 3.5 / Vite 6 / TS ~5.7 / Element Plus 2 / Pinia 2 / Vue Router 4；
3. **不改前端红线**：`<script setup lang="ts">`、`@` → `src/`、统一 `request/get/post/put/del`、会话仅经 `utils/auth.ts`；
4. **不改后端红线**：Handler + RouterFunction（不新增 `@Controller`）、无 `@Autowired`、Lombok / MapStruct only、JDK 21 + mvnd；
5. **迁移页面行为等价**：列顺序、搜索语义、校验文案、权限码、分页默认值、操作后刷新时机均不变，以对拍验证；
6. **复杂页允许保留手写**：模板化是可选能力，不为抽象牺牲 `generator` 向导 / `sso` 多协议 / `monitor` 大盘的可用性。

---

## 8. 回滚方案

![分波次实施与回滚路径](../diagrams/attachments/reviews/08-wave-rollback.svg)

> 图源：[08-wave-rollback.mmd](../diagrams/attachments/reviews/08-wave-rollback.mmd)

| 波次 | 回滚方式 |
| --- | --- |
| W0 | 只读 + 隔离实验，无生产改动，删除实验目录即可 |
| W1 | 每域独立 commit，`git revert` 单域即回到原落位 |
| W2 | 生成器是独立工具模块，停用即回退 |
| W3–W4 | 每页 / 每域一 commit，revert 单个 commit；渲染器保留继续服务其他页 |
| W5 | `types/index.ts` 保留再导出，回滚切回原单文件，import 路径不变 |
| W6 | 生成物入库可手改，回滚删除生成物 |

统一约束：`git revert` 为准，**禁止 `reset --hard`**（AGENTS.md §0.6.6）。

---

## 9. 验收标准

### 9.1 定量指标

| 指标 | 当前基线（实测） | 目标 | 验证方式 |
| --- | --- | --- | --- |
| 后端 interfaces 落位一致性 | 两类并存（3 处死配置） | 1 类 + 0 死配置 | `check-arch-baseline.sh --strict` |
| 后端路由数 | 469 条注册行 | **不变** | 逐条对拍 |
| 后端跨上下文 import | 0 | 0 | `ContextBoundaryArchTest` |
| 前端 schema 消费者 | 2 / 65 | 按域切换后 ≥ 只读+标准 CRUD 页全量 | `grep -rl ProPage src/views` |
| 内联权限码 | 页面引用 123 处 | 迁移页 0 处内联，全经 `PERMISSIONS` | grep |
| 内联 `FormRules` | 44 处 | 迁移页 0 | grep |
| 页面组件测试 | 2 / 65 | 迁移页 100% 有 schema 契约用例 | `find src/views -name '*.spec.ts'` |
| 同名 DTO 冲突 | 2 组 | 0 | `vue-tsc` + 人工清单 |

### 9.2 定性验收

- 迁移页与迁移前在同一打桩数据集下产出**相同 DOM 语义**；
- 新增一个标准列表页只需写 schema，无需改动渲染器；
- 生成器产出可直接编译，不再是「待粘贴片段」；
- 全体既有 E2E 用例不改断言即通过；
- 独立 R5 复核最终 diff，必改项清零。

### 9.3 本轮已交付部分的验收（已实测）

见 [执行记录](../records/2026-12-14-middle-platform-review-delivery.md)，含逐条命令与退出码。

---

## 10. 契约不变的对拍验收链路

![契约不变的对拍验收链路](../diagrams/attachments/reviews/09-contract-diff.svg)

> 图源：[09-contract-diff.mmd](../diagrams/attachments/reviews/09-contract-diff.mmd)

---

## 11. 明确不做

| 不做项 | 理由 |
| --- | --- |
| 重写后端为「新中台骨架」 | 已是微服务 + DDD；重写投入大、收益负 |
| 全量重写领域实体为充血模型 | 管理后台不变式稀少；回归面 6,305 单测 + 405 集成测试不可控 |
| 运行期元数据表 + 低代码设计器 | 业主已确认「构建期 schema」路线 |
| 改 `vite.config.ts` 分包与图标策略 | FE-030 范围 |
| 改认证 / 租户 / 令牌 / 分页契约 | 红线 |
| 本轮引入低代码引擎并改代码 | 网络不可达，兼容性未验证；须先过 W0 门槛 |
| 写 `docs/tasks/project-tasks.md` | 主控唯一可写；按 §0.3.11 业主直派例外标注「待主控补登」 |

---

## 12. 未验证边界（必须显式声明）

本方案的以下结论**未经实测**，实施阶段须逐项补证：

| 项 | 原因 |
| --- | --- |
| 低代码引擎与 EP 2.14.5 / Vue 3.5.13 的兼容性 | npm registry 与 context7 网络不可达 |
| 第三方引擎的包体增量 | 需安装后才能测量 |
| W1 搬迁后 `apex-boot-all` 组合部署是否仍可启动 | 需真实启动验证 |
| 前端 66 个非样例页面的可迁移比例 | 本方案只按「可表达性」给判据，未逐页实测 |

依赖这些前提的工期估算，须在对应波次取得实测后再确认。

---

## 附录：相关文档

- 执行计划：[2026-12-14-middle-platform-ddd-template-plan.md](../plans/2026-12-14-middle-platform-ddd-template-plan.md)
- 评审记录：[2026-12-14-middle-platform-ddd-template-review-record.md](../reviews/2026-12-14-middle-platform-ddd-template-review-record.md)
- 低代码 Spike 范围：[2026-12-14-lowcode-engine-spike-scope.md](../notes/2026-12-14-lowcode-engine-spike-scope.md)
- 执行记录与实测证据：[2026-12-14-middle-platform-review-delivery.md](../records/2026-12-14-middle-platform-review-delivery.md)
- 治理基线声明：`config/architecture-baseline.json`
- 既有规格：[2026-11-29-frontend-template-driven-architecture.md(2026-11-29-frontend-template-driven-architecture.md)（FE-034）
- 后端权威规格：`apex-scaffold/docs/specs/2026-11-29-backend-microservice-cloud-native.md`（BE-073）
