# 低代码引擎 Spike 实测记录与裁决（2026-12-14）

> **状态：已执行，裁决为「不引入，回退 ProPage 扩建」**
> **上位方案**：[中台架构与模板化重构评审方案](../specs/2026-12-14-middle-platform-ddd-template-review.md) §5
> **执行环境**：隔离副本 `/tmp/w0-spike`（从 `dev` 导出，**未污染主工作区**）

---

## 1. 前置更正：原方案中的候选包名有误

原 Spike 范围文档（本文件首版）写的候选是 `@form-create/element-plus`。实测该包**在 npm 上不存在**：

```bash
curl -s -m 20 -o /dev/null -w "%{http_code}" \
  "https://registry.npmjs.org/@form-create%2Felement-plus/latest"
# → 404
```

真实包名是 **`@form-create/element-ui`**（v3.3.6，面向 Element Plus 2，历史命名遗留）。

这条更正本身说明：**未实测就写进方案的候选名会误导后续实施**。原方案已按「不写已验证」处理，但包名仍是错误事实——已在本文件更正，并同步修正 Spike 范围笔记。

---

## 2. 网络状态变化

| 时间点 | `registry.npmjs.org` 根 | 包元数据路径 | 结论 |
| --- | --- | --- | --- |
| 2026-12-14 上午（首版方案） | 不可达 | 不可达 | W0 无法执行 |
| 2026-12-14 下午（本次） | **200** | npmjs 部分超时，`registry.npmmirror.com` **200** | **W0 可执行** |

本次通过 `--registry=https://registry.npmmirror.com` 完成安装（644 包，2 分钟）。

---

## 3. 五项判据实测结果

隔离副本 `/tmp/w0-spike`，从主仓导出 `src` + 配置，独立 `vitest.spike.config.ts`（不加载项目 `setup.ts`，因其中 `ResizeObserver` 是 `vi.fn()` 而非构造函数，会干扰挂载）。

### 判据 1：与 EP 2.14.5 + Vue 3.5.13 + TS 5.7 兼容 — ✅ **通过**

| 验证 | 命令/方式 | 结果 |
| --- | --- | --- |
| peer 约束 | 读包元数据 | `{"vue": "^3.5.12"}`，本项目 3.5.13 **满足** |
| 是否面向 EP2 | 查 `devDependencies` | `element-plus: ^2.14.0` + `@element-plus/icons-vue: ^2.3.1` **确认面向 EP2** |
| 类型检查 | `npx vue-tsc --noEmit`（含 form-create 调用） | **exit 0** |
| 真实挂载 | `mount()` + `ElementPlus, formCreate` 插件 | **成功**，产出 `<form class="el-form...">` + `el-input`，HTML 1861 字节 |

> 注意：包名里的 `element-ui` 是历史命名，dist bundle 内有 2 处 `element-ui` 字符串残留、`element-plus` 出现 0 次（因走 EP 组件按名解析），**不能据包名或字符串判断目标库**——必须看 devDependencies 与真实挂载。

### 判据 2：覆盖现有 8 种 `FieldControl` — ✅ **通过（1 项语义差异）**

逐类型真实挂载，记录产出的 Element Plus 组件：

| FieldControl | 引擎 type | 实际产出 | 判定 |
| --- | --- | --- | --- |
| `input` | `input` | `el-input` | ✅ |
| `textarea` | `textarea` | `el-textarea` | ✅ |
| `number` | `inputNumber` | `el-input-number` | ✅ |
| `select` | `select` | `el-select` | ✅ |
| `switch` | `switch` | `el-switch` | ✅ |
| `date` | `datePicker` | `el-date-editor` | ✅ |
| `datetime` | `datePicker` + `props.type` | `el-date-editor` | ✅ |
| `tree-select` | `tree` | **`el-tree`** | ⚠️ 语义差异 |

`tree-select` 产出的是 `el-tree`（纯树）而非 `el-tree-select`（可搜索的下拉树）。本项目在 `ProForm` 里实现的是 `el-tree-select`，两者交互不同。若要等价需自行注册自定义组件——即「引擎省不掉这部分工作」。

### 判据 3：列级自定义 slot，保留 `ProTable` 的 `col-*` 语义 — ⚠️ **能力存在，但不在表格侧**

- 引擎的 `slot` 机制在**表单字段**上可用（实测挂载无报错）；
- 但引擎**不提供表格组件**（见判据 6 补充项），因此不存在「列级 slot」这一能力。

### 判据 4：生产包体增量 ≤ 150KB gzip — ✅ **通过**

同一 Vite 配置下 lib 模式对照构建（`external: ['vue']`）：

| 构建 | 体积 | gzip |
| --- | --- | --- |
| 仅 `element-plus`（基线） | 1,450.76 kB | **377.15 kB** |
| `element-plus` + `@form-create/element-ui` | 1,661.37 kB | **433.11 kB** |
| **增量** | +210.61 kB | **+55.96 kB** |

**55.96 KB gzip，远低于 150KB 门槛。** 这条是唯一全面占优的判据。

### 判据 5：能消费纯 TS schema 而非 JSON 字符串 — ✅ **通过**

```ts
const rules = [{ type: 'input', field: 'name', title: '名称' }]  // 对象字面量
const api = formCreate.create(rules)                              // 直接消费
// → api.formData 为 function，类型层 Rule[] 可约束
```

无需 `JSON.parse`，`vue-tsc` 通过。类型安全成立。

---

## 4. 补充判据（实测中新发现，决定裁决）

原 5 项判据只衡量「引擎能否用」，未衡量「**能否替掉本项目的主要样板**」。补测两项：

### 补充 A：引擎是否提供表格渲染 — ❌ **不提供**

用 `subForm`（子表单/可重复行）尝试表达表格形态：

```
SPIKE_SUBFORM_TABLE= false FORM= true LEN= 1585
```

`subForm` 渲染为 `el-form` 嵌套，**不是 `el-table`**。引擎定位是表单构建器，不含数据表格。

### 补充 B：本项目样板分布 — 表格多于表单

| 样板类型 | 数量 | 引擎能否覆盖 |
| --- | --- | --- |
| `el-form-item`（表单控件） | **428 处** | ✅ 能 |
| `el-table-column`（表格列） | **573 处 / 44 页** | ❌ **不能** |
| `el-dialog`（弹窗） | 73 处 | 部分（引擎自带弹窗容器） |

**表格样板比表单多 34%，而引擎恰好不覆盖表格。**

---

## 5. 裁决

### 结论：**不引入 `@form-create/element-ui`，走预先声明的 `ProPage` 扩建回退分支。**

**理由（按权重排序）**：

1. **覆盖面错配**：引擎只做表单（428 处），不覆盖表格（573 处 / 44 页）。而 `ProPage` 的 `ProTable` 已经覆盖了表格列/状态格式化/时间格式化/行操作/下拉菜单——正是本项目样板的**大头**。
2. **替换成本高于收益**：引入后需重写 `ProForm`/`ProSearch` 为引擎规则，`ProTable` 保持不变 → 实际收益仅限表单部分，且要维护「引擎 schema」与「本项目 schema」两套类型体系。
3. **`tree-select` 语义不等价**：引擎给的是 `el-tree`，本项目已实现 `el-tree-select`。要等价就得注册自定义组件，等于把刚做过的工作再做一遍。
4. **回退分支本就为这种情况准备**：方案 §5.3 预先声明「两候选均不达标则回退 ProPage 扩建，工期 +30%，结果仍达标」。当前证据符合该分支的触发条件。

**唯一占优的判据 4（包体 +55.96KB）不足以推翻以上四点**——包体只是成本项，不是收益项。

### 这个结论不是「引擎不好」

`@form-create/element-ui` 在它自己的定位（表单构建器）上是合格产品：EP2 兼容、类型完备、包体克制、纯 TS 消费。若将来本项目出现「**大量表单、少量表格**」的场景（如表单密集型审批流配置），可重新评估。

---

## 6. 对 W3 的直接影响

| 项 | 原计划 | 裁决后 |
| --- | --- | --- |
| W3-1 引擎接入 | 待 Spike 结论 | **不引入**，ProPage 扩建为唯一路线 |
| W3-2 上传控件 | 「等引擎选型」 | **可立即实现**（不再有选型不确定性） |
| W3-2 富文本 | 同上 | 保持手写（本项目仅 1 处需求，不值得抽象） |
| W3-2 配额子表单 | 「需可注册子表单渲染器」 | **按原计划实现**（与引擎无关） |
| 依赖变更 | 待定 | **零新增依赖**（`package.json` 不变） |

**重要**：W0 未通过不构成阻塞，反而消除了不确定性——W3/W4 可以立即推进，不必等选型。

---

## 7. 验证边界（如实声明）

| 项 | 状态 |
| --- | --- |
| 5 项原判据 | **全部实测**（含真实挂载与构建体积） |
| 2 项补充判据 | **已实测**（subForm 表格能力、样板分布） |
| 主工作区影响 | **零**（`/tmp/w0-spike` 隔离，`package.json`/`package-lock.json` 未改动） |
| 未测项 | 引擎在同构 SSR 下的行为、与 `unplugin-vue-components` 按需加载的交互——因裁决为不引入，不再测 |

---

## 8. 环境证据

```bash
# 隔离副本
/tmp/w0-spike  (2.5M, 从 dev 导出 src + 5 个配置文件)
# 安装
npm install @form-create/element-ui@3.3.6 --no-save --legacy-peer-deps \
  --registry=https://registry.npmmirror.com
# → added 644 packages in 2m

# 判据 1
npx vue-tsc --noEmit                      # exit 0
# 判据 2/3/5
npx vitest run --config vitest.spike.config.ts  # 全通过，输出见 §3
# 判据 4
npx vite build --config vite.baseline.config.ts  # 377.15 kB gzip
npx vite build --config vite.spike.config.ts     # 433.11 kB gzip
```

隔离副本已在本轮结束前删除，主工作区 `git status` 无 `package*.json` 变更。
