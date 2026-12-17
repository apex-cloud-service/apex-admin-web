# ADR-002：协议层（interfaces）统一落位裁决

> **状态：已执行（方案乙）**——业主 2026-12-15 授权按推荐方案推进；后端 W1 搬迁完成（178 文件，见 `apex-scaffold/docs/records/2026-12-15-adr002-interface-placement-migration.md`），`interfaces-enabled` 开关真实化完成（2026-12-16，见 `2026-12-16-w2-generator-rewrite.md` §3.5）。原文保留为决策依据。
> **决策日期**：2026-12-14（拟）
> **关联**：[中台/DDD 评审方案](../specs/2026-12-14-middle-platform-ddd-template-review.md) §3 缺口 A
> **影响**：后端 `apex-scaffold`；前端契约不受影响（本 ADR 不改变任何 HTTP 路径）

---

## 1. 背景与问题

六个 DDD 上下文当前存在两类协议层落位，**同一仓库内两套约定并存**：

| 上下文 | 协议层位置 | 文件数 | 装配方式 |
| --- | --- | --- | --- |
| system | **业务库内** `apex-system/…/interfaces` | **212** | `SystemServiceApplication` 用 `scanBasePackages` 扫业务库 |
| integration | **业务库内**（connector/device 子域各一套） | — | 两个子域各自 autoconfigure |
| auth | **运行模块内** `apex-auth-service/…/interfaces` | 32 | `AuthComponentAutoConfiguration` 有 `interfaces-enabled` 开关（**空实现**） |
| workflow | 运行模块内 | 25 | 同上（**空实现**） |
| file | 运行模块内 | 21 | 同上（**空实现**） |
| office | 运行模块内 | 83 | — |
| knowledge | 运行模块内 | 17 | — |

**三条实际后果**：

1. 新增模块时「四层怎么摆」无唯一答案；
2. `apex.component.{auth,workflow,file}.interfaces-enabled` 三处**死配置**（配置类体内无扫描逻辑，改值不改变装配行为）；
3. `apex-boot-all` 组合部署需为两类落位写不同适配。

---

## 2. 候选方案

### 方案甲：协议层统一进**运行模块**（`apex-*-service`）

把 system（212 文件）与 integration 的协议层搬到各自运行模块。

### 方案乙：协议层统一进**业务库**（`apex-*`）

把 auth/workflow/file/office/knowledge 的协议层从运行模块搬回业务库。

---

## 3. 决定性约束：`apex-boot-all` 只依赖业务库

这是本 ADR 的核心证据，直接排除方案甲。

```
apex-applications-parent/apex-boot-all/pom.xml 的依赖清单：
  apex-api-contract, apex-auth, apex-common, apex-domain,
  apex-file, apex-integration, apex-office, apex-system, apex-workflow
  ← 无任何 apex-*-service 运行模块
```

而 `apex-boot-all` 的存在意义是「单进程装配全部业务域，用于 basic/示例/演示档」（`BootAllDomains.java` 类注释原文）。它的装配路径是：

```
BootAllApplication
  └─ BootAllDomainConfiguration  (@EnableAutoConfiguration)
       └─ 各组件 *AutoConfiguration（扫描业务库的 domain/application/infrastructure/interfaces）
```

**推论**：若按方案甲把协议层全部搬出业务库，`apex-boot-all` 将**没有任何 HTTP 端点**——它编译能过（依赖的是业务库），但启动后无法提供任何 API。这是功能级破坏，不是风格问题。

若坚持方案甲，`apex-boot-all` 必须改为依赖全部 6 个运行模块。这会导致：

- 运行模块之间出现互相依赖（各自带 `@SpringBootApplication` 与端口配置）；
- `apex-boot-all` 从「装配业务组件」变成「装配运行模块」，与其单进程多子上下文的定位冲突（每个运行模块自带 `server.port`）；
- system-service 已证明这套做法可行：它**必须**扫业务库包（因为 Mapper 与 Application 也在业务库）。

---

## 4. 补充约束

| # | 事实 | 对方案的影响 |
| --- | --- | --- |
| 1 | system-service 用 `scanBasePackages` 扫 `interfaces/application/domain/infrastructure` 五个包 | 业务库与协议层同生命周期是**现状既定事实**，方案乙顺应它 |
| 2 | system 协议层 212 文件，其中 `interfaces/dto` 仅 8 个 | 方案甲需移动 212 个文件并重建 8 个 DTO 的外部引用，改动面大 |
| 3 | auth/workflow/file 三处 `interfaces-enabled` 是空实现 | 方案乙需**删除**这三个开关（协议层进业务库后，开关应改为控制业务库内 interfaces 包扫描，那才是真开关） |
| 4 | `ContextBoundaryArchTest` 已保证跨上下文 import = 0 | 两种方案都不影响该守卫 |
| 5 | `LayeringArchTest` 已保证 domain/application 不依赖 interfaces | 两种方案都不影响 |

---

## 5. 推荐：**方案乙（协议层统一进业务库）**

### 5.1 理由

1. **`apex-boot-all` 不需要改动**，保持「只依赖业务库」的简洁拓扑；
2. **顺应 system-service 已跑通五包扫描的事实**，不需要为其重写装配；
3. **改动面更小**：需搬迁 178 文件（auth 32 + workflow 25 + file 21 + office 83 + knowledge 17），而非 system 的 212（且 system 的 DTO 外部引用面更大）；
4. **让 `interfaces-enabled` 成为真开关**：协议层进业务库后，该开关应控制「是否扫描业务库内的 interfaces 包」，而非扫描一个不存在的路径。

### 5.2 方案乙的代价（如实列出）

| 代价 | 说明 | 缓解 |
| --- | --- | --- |
| 业务库携带 WebFlux 依赖 | `apex-auth` 等库需引入 `spring-boot-starter-webflux` | 用 `optional` 或 `provided` 声明，由运行模块提供实现 |
| 业务库「纯度」下降 | 业务库不再是纯领域/应用层 | ADR-001 只要求 domain/application 不依赖 interfaces，未要求业务库不含 interfaces——两者不冲突 |
| 5 个上下文的搬迁工作量 | 178 文件 + 装配调整 | 逐域独立 commit，每域可单独 revert |

### 5.3 不推荐的替代做法

| 做法 | 不推荐理由 |
| --- | --- |
| 维持现状（两类并存） | 缺口 A 的核心问题就是不统一；维持现状等于承认「新增模块靠翻代码猜」 |
| 方案甲 + boot-all 改依赖运行模块 | 运行模块自带 `@SpringBootApplication` 与端口，组合装配会冲突 |
| 只删除三个死开关、不动落位 | 治标：死配置消失，但「四层怎么摆」仍无答案 |

---

## 6. 若采纳方案乙：执行要点

| 步骤 | 内容 | 验证 |
| --- | --- | --- |
| B1 | 逐域把 `apex-*-service/…/interfaces` 整体迁入 `apex-*` 对应包 | 每域搬迁后 `LayeringArchTest` 与 `ContextBoundaryArchTest` 全绿 |
| B2 | 5 个 `*ComponentAutoConfiguration` 的 `interfaces-enabled` 改为真实扫描业务库 interfaces 包 | 开关 true/false 两态都可验证装配差异 |
| B3 | 运行模块的 `*ServiceApplication` 收敛为「只做 `@SpringBootApplication` + 组件开关」 | `mvnd -T4 -B clean verify` 通过 |
| B4 | `apex-boot-all` **不改**（验证其仍可单进程起全部域） | `SingleDomainContextBootTest` + 真实启动 |
| B5 | 更新 `config/architecture-baseline.json` 的 `interfacesPlacement` 为统一值 | `check-arch-baseline.sh --strict` |
| B6 | 469 条路由逐条对拍，零变化 | 路由清单 diff |

**前置**：执行前须确认 `spring-boot-starter-webflux` 在业务库中的 scope 策略（`optional` 会影响下游是否需要显式引入）。

---

## 7. 待业主决策项

| # | 决策 | 选项 | 我的推荐 |
| --- | --- | --- | --- |
| 1 | 协议层统一方向 | 甲（运行模块）/ 乙（业务库） | **乙**：boot-all 无需改动、顺应 system 现状、改动面更小 |
| 2 | 是否接受业务库携带 WebFlux 依赖 | 接受 / 不接受 | 接受（`optional` scope），否则方案乙不成立 |
| 3 | 搬迁节奏 | 一次全量 / 逐域 | **逐域**：每域独立 commit 可单独回滚 |
| 4 | 三个死开关的处置 | 补实现 / 删除 | **补实现**（B2），使其成为真开关 |

---

## 8. 证据边界

- 本 ADR 基于**静态源码盘点**（文件数、依赖清单、配置类实现），未启动服务验证。
- 「方案甲会使 `apex-boot-all` 失去 HTTP 端点」是**基于依赖清单的推论**，未实际构建该变体验证。若业主倾向方案甲，建议先做一次 `apex-boot-all` 加依赖运行模块的隔离构建试验再定。
- 搬迁工作量按文件数估算，未计入 package 重命名引发的 import 修正成本。
