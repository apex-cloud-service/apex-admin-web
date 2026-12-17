# 中台架构与模板化重构评审记录（2026-12-14）

## 1. 评审对象与版本

- **评审对象**：
  - 前端 `apex-admin-web`（分支 `dev`，基线 `23c34b3`）
  - 后端 `apex-scaffold`（分支 `dev`，根 POM `1.3.1`，45 reactor / 3,084 `.java`）
- **评审性质**：**架构可行性评审**，非代码复核。产出为「是否可重构、该重构什么、不该重构什么」的判断与分波次方案。
- **发起方式**：业主 2026-12-14 在 ZCode 会话直派（属 `AGENTS.md` §0.3.11 业主直派例外）。
- **执行体**：ZCode。**独立 R5 尚未指派**——按 §0.3.10「R5 必须由未参与执行的独立上下文承担」，本记录不宣称复核通过。
- **任务大盘**：本评审对应任务卡**待主控补登**（§0.4 主控唯一可写大盘）。

## 2. 检查清单

### 2.1 后端「是否已是微服务中台 + DDD」

| # | 检查项 | 结果 | 证据 |
| --- | --- | --- | --- |
| 1 | 存在多个独立可部署运行模块 | ✅ | 11 个（gateway/auth/system/workflow/file/office/integration/aggregation/job/masking/knowledge），端口 8080–8100 |
| 2 | 一服务一库、独立迁移链 | ✅ | 8 库；system 92 / auth 23 / workflow 6 / file 7 / office 12 / integration 4 条迁移 |
| 3 | DDD 四层目录真实存在 | ✅ | `domain/application/infrastructure/interfaces`；system 168/262/231/212 文件 |
| 4 | 分层依赖规则被机器校验 | ✅ | ArchUnit 7 组（Layering / ContextBoundary / NoAutowired / TenantIsolation / TimeField / Gateway / Knowledge） |
| 5 | 跨上下文无直接实现依赖 | ✅ | `ContextBoundaryArchTest` 实测 import = 0 |
| 6 | 跨域调用经防腐层而非直读他人库 | ✅ | `/internal/v1/**` + HMAC；WebClient only，生产零 Feign/RestTemplate |
| 7 | 有明确限界上下文定义 | ✅ | `apex-scaffold/docs/02-architecture/context-map.md` 定义 8 上下文与关系模式 |
| 8 | 已有权威架构决策 | ✅ | ADR-001（DDD 四层，2026-09-04 已采纳）；BE-073（云原生，2026-12-09 复核通过） |
| 9 | 领域模型是否充血 | ⚠️ **部分** | `@AggregateRoot` 仅 `UserEntity` 1 处；有行为者仅 `TenantEntity` / `TenantQuota` / `ApprovalProcess` |
| 10 | interfaces 落位是否统一 | ❌ **不统一** | system/integration 在业务库内；auth/workflow/file/office/knowledge 在运行模块内 |
| 11 | `interfaces-enabled` 开关是否有效 | ❌ **死配置 3 处** | auth/workflow/file 的配置类体内无扫描逻辑，改值不改变装配 |

### 2.2 前端「模板化现状」

| # | 检查项 | 结果 | 证据 |
| --- | --- | --- | --- |
| 12 | schema 渲染器是否已建成 | ✅ | `ProPage`/`ProTable`/`ProForm`/`ProSearch`/`schema.ts` = 970 行 |
| 13 | 渲染器是否有生产消费者 | ⚠️ **仅 2 / 65** | `system/config`、`knowledge/space` |
| 14 | 样板重复是否可量化 | ✅ | 586 `<el-table-column>` / 74 `<el-dialog>` / 44 内联 `FormRules` / 53 `confirm` |
| 15 | 既有 composable 是否被使用 | ❌ **0 消费者** | `useCrud`/`useTableConfig`/`useFormDraft`/`useBreakpoint` |
| 16 | 类型层是否已收敛 | ❌ | `types/index.ts` 1,776 行 / 124 接口；2 组 DTO 冲突（`ApprovalRecord`、`OnlineUser`） |
| 17 | 路由注册是否可生成 | ⚠️ 部分 | `VIEW_REGISTRY` 51 条硬编码；已有 `gen-view-registry.mjs` 校验器但未生成 |
| 18 | 后端生成器是否与前端约定对齐 | ❌ **脱节** | `frontendList.ftl` 产出旧式手写页，与 schema 路线矛盾；2 个 fragment 未升级为正式文件 |

### 2.3 治理与边界

| # | 检查项 | 结果 | 说明 |
| --- | --- | --- | --- |
| 19 | 是否违反「技术栈不得擅自升级」红线 | ✅ 已获授权覆盖 | 业主 2026-12-14 明确授权「较大范围技术选型」；须在实施时显式引用 |
| 20 | 是否改动 HTTP 契约 | ✅ 未改 | 方案全程「契约不变」 |
| 21 | 是否改动认证/租户/令牌/分页 | ✅ 未改 | 明确列入「不做」 |
| 22 | 是否写入任务大盘 | ✅ 未写 | 按 §0.4 主控唯一可写；标注「待主控补登」 |
| 23 | 低代码引擎兼容性是否已验证 | ❌ **未验证** | npm registry / context7 网络不可达；已在方案中设 W0 门槛，不写「已验证」 |

## 3. 结论

**有条件通过（CONDITIONAL_APPROVE）**，条件如下：

### 3.1 核心结论

1. **后端不需要重构成「新中台骨架」**。它已经是「API 网关 + 6 业务微服务 + 只读聚合侧车 + 共享契约」的微服务中台，且 DDD 四层由 7 组 ArchUnit 守卫机器保障。重写会造成净损失。
2. **真实靶点是三处结构不一致**：A 项 interfaces 落位不统一（含 3 处死配置）、B 项聚合贫血（只宜择点充实）、C 项生成器与前端约定脱节。
3. **前端是真实洼地**：渲染器已建成但仅 2/65 页使用，586 个表格列与 44 处内联校验规则全部可配置化。

### 3.2 附条件

| # | 条件 | 不满足的后果 |
| --- | --- | --- |
| C1 | W0 低代码引擎 Spike 必须实测 5 项判据，不通过则回退 `ProPage` 扩建 | 引入不兼容依赖，返工 |
| C2 | ADR-002 必须先裁决 interfaces 落位，再动 W1 | 搬迁方向错误，二次搬迁 |
| C3 | 独立 R5 须由未参与执行的上下文承担 | 违反 §0.3.10，结论不可采信 |
| C4 | 实施时须在规格中显式引用业主的技术选型授权 | 治理脚本/R5 判越线 |
| C5 | 未验证边界（真实网关联调 / K8s / OAuth 跳转）不得以历史证据代替 | 交付结论失真 |

## 4. 后续动作

| 动作 | 对应任务 | 状态 |
| --- | --- | --- |
| 补登任务大盘 | 待主控 | **待主控补登** |
| W0 引擎 Spike | 已完成 | 已执行（裁决不引入；见执行记录 §11） |
| W0 ADR-002 落位裁决 | 已完成 | 已裁决方案乙并落地（W1 + 开关真实化；见执行记录 §17/§18） |
| 独立 R5 复核本评审 | 待指派 | **未执行**（按 §0.3.10 R5 必须由未参与执行的独立上下文承担，执行体不得自审自放） |
| 本轮配套交付（基线/脚本/样例/测试/图表） | 本记录 | 已完成，见[执行记录](../records/2026-12-14-middle-platform-review-delivery.md) |

## 5. 评审边界声明

- 本次为**静态源码与配置盘点**，未启动任何服务、未运行真实业务链路、未做浏览器回归。
- 所有数字均可用文中给出的命令复现；不可复现的推断已在规格 §12「未验证边界」显式列出。
- 本记录**不宣称独立复核通过**；R5 指派后须重新出具结论并绑定待复核版本。
