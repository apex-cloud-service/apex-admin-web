<!--
  物联网规则管理（方案批次 E3）
  ------------------------------------------------------------------
  契约（apex-integration IotDeviceRouter，前缀 /integration/v1/iot）：
  - GET  /rules              - 规则分页（keyword/enabled/pageNum/pageSize）
  - POST /rules              - 创建规则（ruleName / conditionJson / actionType / actionConfig / enabled）
  - GET  /rules/{id}         - 规则详情
  - PUT  /rules/{id}/toggle  - 启停（请求体 enabled 为字符串 "true"/"false"）
  权限要求（按钮 v-permission）：iot:rule:manage（新建/启停）。

  规则条件为结构化 JSON（字段/操作符/阈值），不执行自由脚本，无注入面。
  动作：NOTIFY（统一消息门面）/ WEBHOOK（出站）/ EVENT（领域事件）。

  FE-034 W3 试点迁移（第 2 页，验证「混合模式」：schema 主体 + 自定义扩展）：
  - 列表 / 搜索 / 分页 / 新建表单 / 启停 由 schema 表达；
  - 两处渲染器无法覆盖的交互走 ProPage 的扩展点，页面侧保留少量代码：
    · 规则详情抽屉（el-drawer + el-descriptions，非表单非表格）
    · 动作类型列的显示名转换（RULE_ACTION_NAMES 映射）
  - JSON 语法校验由 schema 的 `validator: 'json'` 内置语义校验器承担，
    不再手写 jsonValidator（原实现在提交前还要再校验一次 actionConfig，
    该逻辑迁移为 actionConfig 字段上的可选 json 校验）。
  - 行为等价性：列顺序、列标题、筛选语义、启停文案与颜色、
    「详情」按钮、默认页大小 10、启停请求体 enabled 序列化为字符串均保持不变。
-->
<template>
  <ProPage :schema="renderSchema" @row-action="onRowAction" @toolbar="onToolbar">
    <!-- 动作类型列：显示名由 RULE_ACTION_NAMES 转换（渲染器 format 无此语义） -->
    <template #col-actionType="{ row }">
      {{ RULE_ACTION_NAMES[row.actionType as string] || row.actionType }}
    </template>
  </ProPage>

  <!-- 规则详情抽屉：非表单/表格交互，渲染器不覆盖，保留手写 -->
  <el-drawer v-model="detailVisible" :title="`规则详情 · ${detail?.ruleName ?? ''}`" size="520px">
    <el-descriptions v-if="detail" :column="1" border size="small">
      <el-descriptions-item label="规则 ID">{{ detail.id }}</el-descriptions-item>
      <el-descriptions-item label="规则名称">{{ detail.ruleName }}</el-descriptions-item>
      <el-descriptions-item label="动作类型">
        {{ RULE_ACTION_NAMES[detail.actionType] || detail.actionType }}
      </el-descriptions-item>
      <el-descriptions-item label="状态">{{ detail.enabled ? '已启用' : '已停用' }}</el-descriptions-item>
      <el-descriptions-item label="条件 JSON">
        <pre class="json-block">{{ detail.conditionJson }}</pre>
      </el-descriptions-item>
      <el-descriptions-item label="动作配置">
        <pre class="json-block">{{ detail.actionConfig || '-' }}</pre>
      </el-descriptions-item>
    </el-descriptions>
    <div v-if="detail" class="drawer-actions">
      <el-button
        :type="detail.enabled ? 'warning' : 'success'"
        :loading="toggling"
        @click="handleToggle(detail)"
        v-permission="PERMISSIONS.iot.rule_manage"
      >
        {{ detail.enabled ? '停用规则' : '启用规则' }}
      </el-button>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import ProPage from '@/components/pro/ProPage.vue'
import type { PageSchema, RenderableSchema, ToolbarAction } from '@/components/pro/schema'
import { showError } from '@/utils/request'
import { PERMISSIONS } from '@/constants/permissions'
import {
  createIotRule,
  getIotRule,
  listIotRules,
  RULE_ACTION_NAMES,
  toggleIotRule,
} from '@/api/iot'
import type { IotRule, IotRuleCreatePayload } from '@/types'

/** 表单载荷：与后端 RuleCreateRequest 字段一致 */
type RuleForm = IotRuleCreatePayload

/** 详情抽屉状态 */
const detailVisible = ref(false)
const detail = ref<IotRule | null>(null)
/** 启停中 */
const toggling = ref(false)

/** 工具栏：新建（带权限码）+ 刷新 */
const toolbar: ToolbarAction[] = [
  { key: 'create', label: '新建规则', type: 'primary', permission: PERMISSIONS.iot.rule_manage, icon: 'Plus' },
  { key: 'refresh', label: '刷新', type: 'success', icon: 'Refresh' },
]

/** 动作类型 → 下拉选项（由后端常量表派生，避免两处枚举漂移） */
const ACTION_OPTIONS = Object.entries(RULE_ACTION_NAMES).map(([value, label]) => ({ value, label }))

/**
 * 兼容后端 enabled 的布尔/数字两种序列化（实体为 isEnabled()，列表 DTO 为 boolean）。
 * @param rule 规则
 */
function ruleEnabled(rule: IotRule): boolean {
  return Boolean(rule.enabled)
}

/** 页面 schema */
const schema: PageSchema<IotRule, RuleForm> = {
  key: 'iot-device-rule',
  title: '物联网规则',
  paginated: true,
  /**
   * 迁移前本页每页默认 10 条（手写 `pageSize: 10`），
   * 而渲染器缺省为 20。不声明会改变首屏条数（等价性测试已锁定）。
   */
  defaultPageSize: 10,
  statusProp: 'enabled',
  statusOnValue: true,
  statusMap: [
    { value: true, label: '已启用', type: 'success' },
    { value: false, label: '已停用', type: 'info' },
  ],
  columns: [
    { prop: 'id', label: 'ID', width: 90 },
    { prop: 'ruleName', label: '规则名称', minWidth: 160, showOverflowTooltip: true },
    // 显示名需经 RULE_ACTION_NAMES 转换，用 slot 交给页面模板
    { prop: 'actionType', label: '动作类型', width: 220, slot: 'actionType' },
    { prop: 'conditionJson', label: '条件 JSON', minWidth: 260, showOverflowTooltip: true },
    { prop: 'enabled', label: '状态', width: 100, format: 'status' },
    { prop: 'updateTime', label: '更新时间', width: 170 },
  ],
  search: [
    { prop: 'keyword', label: '规则名', control: 'input', placeholder: '模糊匹配', width: 180 },
    {
      prop: 'enabled',
      label: '状态',
      control: 'select',
      placeholder: '全部',
      options: [
        { value: true, label: '已启用' },
        { value: false, label: '已停用' },
      ],
      width: 120,
    },
  ],
  form: [
    {
      prop: 'ruleName',
      label: '规则名称',
      control: 'input',
      placeholder: '如：温度超阈值告警',
      rules: [
        { required: true, message: '请输入规则名称', trigger: 'blur' },
        { max: 64, message: '最长 64 位', trigger: 'blur' },
      ],
    },
    {
      prop: 'conditionJson',
      label: '条件 JSON',
      control: 'textarea',
      placeholder: '结构化条件，如 {"field":"temperature","operator":">","threshold":80}',
      rules: [
        { required: true, message: '请输入条件 JSON', trigger: 'blur' },
        // 内置语义校验器（迁移前是手写 jsonValidator）
        { validator: 'json', message: '必须为合法 JSON', trigger: 'blur' },
      ],
    },
    {
      prop: 'actionType',
      label: '动作类型',
      control: 'select',
      options: ACTION_OPTIONS,
      rules: [{ required: true, message: '请选择动作类型', trigger: 'change' }],
    },
    {
      prop: 'actionConfig',
      label: '动作配置',
      control: 'textarea',
      placeholder: '动作参数 JSON，如 {"templateCode":"DEVICE_ALERT"}',
      // 选填但填了必须是合法 JSON（迁移前在提交前单独校验，语义一致）
      rules: [{ validator: 'json', message: '动作配置必须为合法 JSON', trigger: 'blur' }],
    },
    {
      prop: 'enabled',
      label: '立即启用',
      control: 'switch',
      activeValue: true,
      inactiveValue: false,
      // 迁移前新建默认 enabled: true；switch 缺省为 inactiveValue(false)，必须显式声明
      defaultValue: true,
    },
  ],
  toolbar,
  rowActions: [
    // 详情：无权限码要求（迁移前「详情」按钮也未挂 v-permission）
    { key: 'detail', label: '详情', type: 'primary' },
    {
      /**
       * 键名刻意用 `toggleEnabled` 而非 `toggle`。
       *
       * 渲染器对 `toggle` 有内置处理：它会调 schema.api.toggleStatus 并统一提示
       * `messages.toggle`（单一文案）。而迁移前本页按目标状态区分
       * 「规则已启用 / 规则已停用」两条文案。
       * 若沿用 `toggle`，成功提示会被改成中性文案——属可观测的行为退化。
       * 用自定义键名让页面自己处理，可逐字保持原提示。
       */
      key: 'toggleEnabled',
      label: '停用/启用',
      labelOn: '停用',
      labelOff: '启用',
      type: 'warning',
      permission: PERMISSIONS.iot.rule_manage,
    },
  ],
  api: {
    page: (params) =>
      listIotRules({
        keyword: (params.keyword as string) || undefined,
        enabled:
          params.enabled === '' || params.enabled === undefined || params.enabled === null
            ? undefined
            : params.enabled === true || params.enabled === 'true',
        pageNum: Number(params.pageNum),
        pageSize: Number(params.pageSize),
      }),
    create: (payload) => createIotRule(payload),
  },
  messages: {
    create: '规则已创建',
  },
  errorMessages: {
    load: '加载规则列表失败',
    create: '创建规则失败',
  },
}

/** 传给渲染器的 schema */
const renderSchema = schema as unknown as RenderableSchema

/**
 * 行操作分发。
 *
 * 渲染器对 `edit` / `delete` / `toggle` 三个 key **已内置处理**（等请求完成后再 emit）。
 * 本页刻意避开这些键名：
 * - 启停用 `toggleEnabled` → 需要逐字保持「规则已启用/已停用」两条文案；
 * - 详情用 `detail` → 渲染器无此内置逻辑。
 *
 * @param key 动作标识
 * @param row 行数据
 */
async function onRowAction(key: string, row: Record<string, unknown>): Promise<void> {
  const rule = row as unknown as IotRule
  if (key === 'detail') {
    await openDetail(rule)
    return
  }
  if (key === 'toggleEnabled') {
    await handleToggle(rule)
  }
}

/** 工具栏动作：create 由渲染器内置处理，此处无额外逻辑 */
function onToolbar(_key: string): void {
  // 渲染器已处理 create/refresh；本页无额外工具栏动作
}

/** 打开详情抽屉（拉取最新详情） */
async function openDetail(row: IotRule): Promise<void> {
  detail.value = row
  detailVisible.value = true
  try {
    detail.value = await getIotRule(row.id)
  } catch (error) {
    showError(error, '查询规则详情失败')
  }
}

/** 启停规则（列表与详情共用） */
async function handleToggle(rule: IotRule): Promise<void> {
  const target = !ruleEnabled(rule)
  toggling.value = true
  try {
    await toggleIotRule(rule.id, target)
    rule.enabled = target
    if (detail.value?.id === rule.id) detail.value = { ...detail.value, enabled: target }
    ElMessage.success(target ? '规则已启用' : '规则已停用')
  } catch (error) {
    showError(error, '切换规则状态失败')
  } finally {
    toggling.value = false
  }
}
</script>

<style scoped>
.json-block {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  font-family: var(--el-font-family-mono, monospace);
  font-size: 12px;
}

.drawer-actions {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
