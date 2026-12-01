<!--
  参数配置
  ------------------------------------------------------------------
  系统参数（sys_config）的全量列表、新增、编辑、删除与启停。
  后端 GET /admin-api/v1/configs 返回全量数组（非分页）。

  FE-034 试点迁移：本页改由 schema + ProPage 渲染，
  原手写的 loading / 弹窗 / 校验 / 提交 / 删除确认流程收敛到 useCrudPage。
  自定义点：configKey 列以标签样式展示（slot: 'configKey'）。
  行为等价性：列顺序、校验文案、启停语义、删除确认均与迁移前一致。
-->
<template>
  <ProPage :schema="renderSchema">
    <template #col-configKey="{ row }">
      <el-tag>{{ row.configKey }}</el-tag>
    </template>
  </ProPage>
</template>

<script setup lang="ts">
import ProPage from '@/components/pro/ProPage.vue'
import type { PageSchema, RenderableSchema } from '@/components/pro/schema'
import {
  createConfig,
  deleteConfig,
  listConfigs,
  updateConfig,
  updateConfigStatus,
} from '@/api/system'
import type { SysConfig } from '@/types'

/** 表单载荷（与 api/system 的 ConfigPayload 字段一致） */
interface ConfigForm {
  configName: string
  configKey: string
  configValue: string
  remark: string
}

/** 页面 schema：列 / 表单 / 行操作 / API 适配器（强类型，字面量受约束） */
const schema: PageSchema<SysConfig, ConfigForm> = {
  key: 'system-config',
  title: '参数',
  paginated: false,
  statusProp: 'status',
  statusOnValue: 1,
  statusMap: [
    { value: 1, label: '正常', type: 'success' },
    { value: 0, label: '停用', type: 'info' },
  ],
  columns: [
    { prop: 'id', label: 'ID', width: 70 },
    { prop: 'configName', label: '参数名称', minWidth: 140 },
    { prop: 'configKey', label: '参数键名', minWidth: 180, slot: 'configKey' },
    { prop: 'configValue', label: '参数键值', minWidth: 160, showOverflowTooltip: true },
    { prop: 'remark', label: '备注', minWidth: 160, showOverflowTooltip: true },
    { prop: 'status', label: '状态', width: 90, format: 'status' },
  ],
  form: [
    {
      prop: 'configName',
      label: '参数名称',
      control: 'input',
      placeholder: '参数名称',
      rules: [{ required: true, message: '请输入参数名称', trigger: 'blur' }],
    },
    {
      prop: 'configKey',
      label: '参数键名',
      control: 'input',
      placeholder: '如 apex.system.name',
      // 编辑时键名不可改（与迁移前 v-if dialog.isEdit 的禁用行为一致）
      disabledOnEdit: true,
      rules: [{ required: true, message: '请输入参数键名', trigger: 'blur' }],
    },
    {
      prop: 'configValue',
      label: '参数键值',
      control: 'input',
      placeholder: '参数键值',
      rules: [{ required: true, message: '请输入参数键值', trigger: 'blur' }],
    },
    { prop: 'remark', label: '备注', control: 'textarea' },
  ],
  rowActions: [
    { key: 'edit', label: '编辑', type: 'primary' },
    { key: 'toggle', label: '停用/启用', labelOn: '停用', labelOff: '启用', type: 'warning' },
    { key: 'delete', label: '删除', type: 'danger' },
  ],
  api: {
    list: async () => (await listConfigs()) as unknown as (SysConfig & Record<string, unknown>)[],
    create: (payload) => createConfig(payload),
    update: (id, payload) => updateConfig(id as number, payload),
    remove: (id) => deleteConfig(id as number),
    toggleStatus: (id, enabled) => updateConfigStatus(id as number, enabled),
  },
  messages: {
    create: '创建成功',
    update: '更新成功',
    remove: '删除成功',
    toggle: '状态已更新',
  },
}

/**
 * 传给渲染器的 schema。
 * PageSchema<SysConfig, ConfigForm> 与渲染契约 RenderableSchema 的差异仅在于
 * 行/载荷的具体类型（渲染器按动态字段访问），此处做一次显式断言；
 * 页面内 schema 仍享受强类型约束，不会因断言而失去校验。
 */
const renderSchema = schema as unknown as RenderableSchema
</script>