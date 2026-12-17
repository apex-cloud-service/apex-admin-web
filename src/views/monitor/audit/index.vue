<!--
  操作审计日志
  ------------------------------------------------------------------
  操作审计（sys_operation_log）分页查询：操作人/模块/结果/耗时回溯。

  FE-034 W4 迁移（monitor 域第 1 页）：
  - 只读列表，无写操作；搜索/表格/分页全部由 schema 表达。
  - 后端口径为 page/size，经 mapPageParams 换算。
  - 状态映射（SUCCESS → 成功）由 statusMap + format:'status' 表达。
  - 耗时列的 `ms` 后缀由 TableColumn.unit 表达，无需 slot。
  - 行为等价性：列顺序/标题、筛选语义（module/operatorName 模糊）、
    默认每页 20、结果标签色均与迁移前一致。
-->
<template>
  <ProPage :schema="renderSchema" :toolbar="toolbar" />
</template>

<script setup lang="ts">
import ProPage from '@/components/pro/ProPage.vue'
import type { PageSchema, RenderableSchema, ToolbarAction } from '@/components/pro/schema'
import { listAuditLogs } from '@/api/monitor'
import type { AuditLog } from '@/types'

/** 只读页无表单载荷 */
type AuditLogForm = Record<string, never>

/** 工具栏：只读页仅刷新（不传会回落到含「新增」的默认工具栏，产生死按钮） */
const toolbar: ToolbarAction[] = [{ key: 'refresh', label: '刷新', type: 'primary', icon: 'Refresh' }]

/** 页面 schema */
const schema: PageSchema<AuditLog, AuditLogForm> = {
  key: 'monitor-audit',
  title: '操作日志',
  paginated: true,
  statusProp: 'status',
  statusOnValue: 'SUCCESS',
  statusMap: [
    { value: 'SUCCESS', label: '成功', type: 'success' },
    { value: 'FAILED', label: '失败', type: 'danger' },
  ],
  columns: [
    { prop: 'id', label: 'ID', width: 70 },
    { prop: 'operatorName', label: '操作人', minWidth: 110 },
    { prop: 'module', label: '模块', minWidth: 110 },
    { prop: 'operationType', label: '类型', minWidth: 90 },
    { prop: 'description', label: '操作描述', minWidth: 180, showOverflowTooltip: true },
    { prop: 'requestUrl', label: '请求地址', minWidth: 180, showOverflowTooltip: true },
    { prop: 'status', label: '结果', width: 80, format: 'status' },
    { prop: 'duration', label: '耗时', width: 90, unit: 'ms' },
    { prop: 'createTime', label: '操作时间', width: 170, format: 'datetime' },
  ],
  search: [
    { prop: 'module', label: '模块', control: 'input', placeholder: '操作模块（模糊）', width: 160 },
    { prop: 'operatorName', label: '操作人', control: 'input', placeholder: '操作人（模糊）', width: 160 },
  ],
  form: [],
  rowActions: [],
  api: {
    /** 后端为 page/size 口径；空串视为不筛选 */
    page: (params) =>
      listAuditLogs({
        page: Number(params.page),
        size: Number(params.size),
        module: (params.module as string) || undefined,
        operatorName: (params.operatorName as string) || undefined,
      }),
  },
  /** 分页口径换算：pageNum/pageSize → page/size */
  mapPageParams: (base) => ({ page: Number(base.pageNum), size: Number(base.pageSize) }),
  errorMessages: { load: '加载操作日志失败' },
}

const renderSchema = schema as unknown as RenderableSchema
</script>
