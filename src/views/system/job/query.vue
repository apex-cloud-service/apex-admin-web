<!--
  定时任务分页查询
  ------------------------------------------------------------------
  定时任务分页查询页面，支持按任务名称、分组和状态筛选。
  后端接口：GET /admin-api/v1/jobs/page（api/system.ts pageJobs）

  FE-034 W4 迁移（system 域，只读 + 详情弹窗）：
  - 搜索（3 项）/ 表格 / 分页 / 状态映射 由 schema 表达；
  - 两处渲染器无法表达的内容走列 slot 与行操作监听：
    · `invokeTarget` / `cronExpression` 以 <code> 等宽样式展示（渲染器 format 无此语义）
    · 详情弹窗（el-dialog + el-descriptions），数据取自当前行，无需二次请求
  - 状态为整型二态（0=禁用 1=启用），statusMap 覆盖两态。
  - 行为等价性：列顺序/标题、筛选语义（jobName/jobGroup 模糊 + status 精确）、
    默认每页 20、详情字段与文案均不变。
-->
<template>
  <ProPage :schema="renderSchema" :toolbar="toolbar" @row-action="onRowAction">
    <!-- 调用目标 / Cron 表达式以等宽样式展示（渲染器无 code 格式） -->
    <template #col-invokeTarget="{ row }">
      <code style="font-size: 12px">{{ row.invokeTarget }}</code>
    </template>
    <template #col-cronExpression="{ row }">
      <code style="font-size: 12px">{{ row.cronExpression }}</code>
    </template>
  </ProPage>

  <!-- 任务详情：数据取自当前行，不二次请求 -->
  <el-dialog v-model="detailVisible" title="任务详情" width="600px">
    <el-descriptions v-if="detail" :column="1" border>
      <el-descriptions-item label="任务ID">{{ detail.id }}</el-descriptions-item>
      <el-descriptions-item label="任务名称">{{ detail.jobName }}</el-descriptions-item>
      <el-descriptions-item label="任务分组">{{ detail.jobGroup || '-' }}</el-descriptions-item>
      <el-descriptions-item label="调用目标">
        <code>{{ detail.invokeTarget }}</code>
      </el-descriptions-item>
      <el-descriptions-item label="Cron表达式">
        <code>{{ detail.cronExpression }}</code>
      </el-descriptions-item>
      <el-descriptions-item label="执行策略">
        {{ misfirePolicyText(detail.misfirePolicy) }}
      </el-descriptions-item>
      <el-descriptions-item label="并发执行">
        {{ detail.concurrent === 1 ? '禁止' : '允许' }}
      </el-descriptions-item>
      <el-descriptions-item label="状态">
        <el-tag :type="detail.status === 1 ? 'success' : 'info'">
          {{ detail.status === 1 ? '启用' : '禁用' }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="备注">{{ detail.remark || '-' }}</el-descriptions-item>
      <el-descriptions-item label="创建时间">{{ detail.createTime || '-' }}</el-descriptions-item>
    </el-descriptions>
    <template #footer>
      <el-button @click="detailVisible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ProPage from '@/components/pro/ProPage.vue'
import type { PageSchema, RenderableSchema, ToolbarAction } from '@/components/pro/schema'
import { pageJobs } from '@/api/system'
import type { SysJob } from '@/types'

/** 只读页无表单载荷 */
type JobQueryForm = Record<string, never>

/** 详情弹窗状态 */
const detailVisible = ref(false)
const detail = ref<SysJob | null>(null)

/** 工具栏：只读页仅刷新（避免默认工具栏出现点了无反应的「新增」） */
const toolbar: ToolbarAction[] = [{ key: 'refresh', label: '刷新', type: 'primary', icon: 'Refresh' }]

/**
 * 执行策略文案。
 *
 * 迁移前是三元嵌套：`=== 1 ? '立即执行' : === 2 ? '放弃执行' : '默认'`。
 * 抽成函数后语义不变，但可读性更好且便于测试。
 *
 * @param policy 后端 misfirePolicy
 * @returns 展示文案
 */
function misfirePolicyText(policy?: number): string {
  if (policy === 1) return '立即执行'
  if (policy === 2) return '放弃执行'
  return '默认'
}

/** 页面 schema */
const schema: PageSchema<SysJob, JobQueryForm> = {
  key: 'system-job-query',
  title: '定时任务',
  paginated: true,
  statusProp: 'status',
  statusOnValue: 1,
  statusMap: [
    { value: 0, label: '禁用', type: 'info' },
    { value: 1, label: '启用', type: 'success' },
  ],
  columns: [
    { prop: 'id', label: '任务ID', width: 80 },
    { prop: 'jobName', label: '任务名称', minWidth: 140, showOverflowTooltip: true },
    { prop: 'jobGroup', label: '任务分组', minWidth: 100 },
    // 等宽样式展示，用 slot
    { prop: 'invokeTarget', label: '调用目标', minWidth: 200, showOverflowTooltip: true, slot: 'invokeTarget' },
    { prop: 'cronExpression', label: 'Cron表达式', minWidth: 140, slot: 'cronExpression' },
    { prop: 'status', label: '状态', width: 90, format: 'status' },
    { prop: 'createTime', label: '创建时间', width: 160, format: 'datetime' },
  ],
  search: [
    { prop: 'jobName', label: '任务名称', control: 'input', placeholder: '请输入任务名称', width: 200 },
    { prop: 'jobGroup', label: '任务分组', control: 'input', placeholder: '请输入任务分组', width: 200 },
    {
      prop: 'status',
      label: '任务状态',
      control: 'select',
      placeholder: '请选择状态',
      options: [
        { value: 0, label: '禁用' },
        { value: 1, label: '启用' },
      ],
      width: 150,
    },
  ],
  form: [],
  rowActions: [{ key: 'detail', label: '详情', type: 'primary' }],
  api: {
    /** 本接口原生 pageNum/pageSize 口径；status=0（禁用）是合法值，不能用 || 吞掉 */
    page: (params) =>
      pageJobs({
        pageNum: Number(params.pageNum),
        pageSize: Number(params.pageSize),
        jobName: (params.jobName as string) || undefined,
        jobGroup: (params.jobGroup as string) || undefined,
        status:
          params.status === '' || params.status === undefined || params.status === null
            ? undefined
            : Number(params.status),
      }),
  },
  /** 分页口径：本接口原生 pageNum/pageSize，无需换算 */
  mapPageParams: (base) => ({ ...base }),
  errorMessages: { load: '查询定时任务失败' },
}

const renderSchema = schema as unknown as RenderableSchema

/**
 * 行操作分发（渲染器无内置 `detail` 逻辑）。
 * @param key 动作标识
 * @param row 行数据
 */
function onRowAction(key: string, row: Record<string, unknown>): void {
  if (key !== 'detail') return
  detail.value = { ...(row as unknown as SysJob) }
  detailVisible.value = true
}
</script>
