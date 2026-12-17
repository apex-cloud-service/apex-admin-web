<!--
  API 调用日志
  ------------------------------------------------------------------
  对外 HTTP 调用日志（sys_api_call_log）分页查询：服务/方法/路径/响应码/
  状态/耗时/错误/TraceId 回溯，支撑第三方接口联调与排障。

  FE-034 W4 迁移（monitor 域第 2 页，混合模式）：
  - 搜索（4 项）/ 分页 / 状态映射 / 耗时单位 由 schema 表达；
  - 两处渲染器无法表达的逻辑走列 slot：
    · 错误列截断 40 字符（本页无详情弹窗，超出部分不可见——与迁移前一致）
    · 调用时间取 `callTime || createTime || '-'`（后端两字段择一）
  - 状态为整型 0-3 四态，statusMap 覆盖全部四态（0=成功 1=客户端错误
    2=服务端错误 3=网络异常），与迁移前的 STATUS_OPTIONS/STATUS_TAG_MAP 一致。
  - 行为等价性：列顺序/标题、筛选语义、默认每页 20、状态与耗时展示均不变。
-->
<template>
  <ProPage :schema="renderSchema" :toolbar="toolbar">
    <!-- 错误列：截断 40 字符（迁移前的 slice(0, 40)） -->
    <template #col-error="{ row }">
      {{ row.errorMsg ? String(row.errorMsg).slice(0, 40) : '-' }}
    </template>
    <!-- 调用时间：backend 可能只填 callTime 或 createTime，择一展示 -->
    <template #col-callTime="{ row }">
      {{ row.callTime || row.createTime || '-' }}
    </template>
  </ProPage>
</template>

<script setup lang="ts">
import ProPage from '@/components/pro/ProPage.vue'
import type { PageSchema, RenderableSchema, ToolbarAction } from '@/components/pro/schema'
import { listApiCallLogs } from '@/api/monitor'
import type { ApiCallLog } from '@/types'

/** 只读页无表单载荷 */
type ApiCallLogForm = Record<string, never>

/** 调用状态选项（value 对应后端 status 字段，整型 0-3） */
const STATUS_OPTIONS = [
  { value: 0, label: '成功' },
  { value: 1, label: '客户端错误' },
  { value: 2, label: '服务端错误' },
  { value: 3, label: '网络异常' },
] as const

/** 状态 → el-tag 类型（与迁移前 STATUS_TAG_MAP 一致） */
const STATUS_TAG_MAP: Record<number, 'success' | 'warning' | 'danger' | 'info'> = {
  0: 'success',
  1: 'warning',
  2: 'danger',
  3: 'info',
}

/** 工具栏：只读页仅刷新 */
const toolbar: ToolbarAction[] = [{ key: 'refresh', label: '刷新', type: 'primary', icon: 'Refresh' }]

/** 页面 schema */
const schema: PageSchema<ApiCallLog, ApiCallLogForm> = {
  key: 'monitor-api-call-log',
  title: 'API 调用日志',
  paginated: true,
  statusProp: 'status',
  statusOnValue: 0,
  statusMap: STATUS_OPTIONS.map((opt) => ({
    value: opt.value,
    label: opt.label,
    type: STATUS_TAG_MAP[opt.value] ?? 'info',
  })),
  columns: [
    { prop: 'id', label: 'ID', width: 80 },
    { prop: 'serviceName', label: '服务', minWidth: 120, showOverflowTooltip: true },
    { prop: 'method', label: '方法', width: 80 },
    { prop: 'path', label: '路径', minWidth: 200, showOverflowTooltip: true },
    { prop: 'responseStatus', label: '响应码', width: 90 },
    { prop: 'status', label: '状态', width: 110, format: 'status' },
    { prop: 'executionTime', label: '耗时', width: 100, unit: 'ms' },
    // 错误列需截断 40 字符，用 slot 交给页面模板
    { prop: 'errorMsg', label: '错误', minWidth: 180, showOverflowTooltip: true, slot: 'error' },
    { prop: 'traceId', label: 'TraceId', minWidth: 180, showOverflowTooltip: true },
    // 调用时间需 callTime || createTime 回退，用 slot
    { prop: 'callTime', label: '调用时间', width: 170, slot: 'callTime' },
  ],
  search: [
    { prop: 'serviceName', label: '目标服务', control: 'input', placeholder: '如 wechat', width: 160 },
    {
      prop: 'status',
      label: '状态',
      control: 'select',
      placeholder: '全部状态',
      options: STATUS_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })),
      width: 150,
    },
    { prop: 'traceId', label: 'TraceId', control: 'input', placeholder: '链路ID（模糊）', width: 200 },
    { prop: 'path', label: '请求路径', control: 'input', placeholder: '路径（模糊）', width: 180 },
  ],
  form: [],
  rowActions: [],
  api: {
    /**
     * 后端为 page/size 口径。
     * status 是整型枚举，0 是合法值——不能写成 `|| undefined`（会吞掉「成功」筛选）。
     */
    page: (params) =>
      listApiCallLogs({
        page: Number(params.page),
        size: Number(params.size),
        serviceName: (params.serviceName as string) || undefined,
        status:
          params.status === '' || params.status === undefined || params.status === null
            ? undefined
            : Number(params.status),
        traceId: (params.traceId as string) || undefined,
        path: (params.path as string) || undefined,
      }),
  },
  mapPageParams: (base) => ({ page: Number(base.pageNum), size: Number(base.pageSize) }),
  errorMessages: { load: '加载 API 调用日志失败' },
}

const renderSchema = schema as unknown as RenderableSchema
</script>
