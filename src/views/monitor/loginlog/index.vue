<!--
  登录日志
  ------------------------------------------------------------------
  登录事件回溯（sys_login_log）：账号/结果筛选 + 分页，只读。

  FE-034 W3 试点迁移（第 1 页，验证「只读列表 + page/size 口径」路径）：
  - 本页是无写操作的只读列表，全部内容（搜索/表格/分页/loading/错误提示）
    都是样板，属模板化收益最高的一类。
  - 后端分页口径为 page/size（PageQuery），渲染器内部用 pageNum/pageSize，
    经 schema.mapPageParams 换算，页面无需感知。
  - 工具栏只保留「刷新」：本页无新增/编辑/删除，不渲染 create 按钮
    （默认工具栏含新增，必须显式覆盖，否则会出现点了无反应的死按钮）。
  - 行为等价性：列顺序、列标题、筛选语义（username 模糊 / status 精确）、
    默认页大小 20、结果标签色（0=成功绿、1=失败红）均与迁移前一致。
-->
<template>
  <ProPage :schema="renderSchema" :toolbar="toolbar" />
</template>

<script setup lang="ts">
import ProPage from '@/components/pro/ProPage.vue'
import type { PageSchema, RenderableSchema, ToolbarAction } from '@/components/pro/schema'
import { listLoginLogs } from '@/api/monitor'
import type { LoginLog } from '@/types'

/** 只读页无表单载荷 */
type LoginLogForm = Record<string, never>

/**
 * 工具栏：只读页仅保留刷新。
 * 不传此 props 时会回落到渲染器默认的「新增 + 刷新」，
 * 产生一个点了没有任何反应的「新增」死按钮。
 */
const toolbar: ToolbarAction[] = [{ key: 'refresh', label: '刷新', type: 'primary', icon: 'Refresh' }]

/** 页面 schema */
const schema: PageSchema<LoginLog, LoginLogForm> = {
  key: 'monitor-loginlog',
  title: '登录日志',
  paginated: true,
  statusProp: 'status',
  // 后端 status：0=成功、1=失败（整型，非字符串）
  statusOnValue: 0,
  statusMap: [
    { value: 0, label: '成功', type: 'success' },
    { value: 1, label: '失败', type: 'danger' },
  ],
  columns: [
    { prop: 'id', label: 'ID', width: 70 },
    { prop: 'username', label: '账号', minWidth: 120 },
    { prop: 'ip', label: 'IP 地址', minWidth: 130 },
    { prop: 'status', label: '结果', width: 90, format: 'status' },
    { prop: 'message', label: '信息', minWidth: 180, showOverflowTooltip: true },
    { prop: 'loginTime', label: '登录时间', width: 170 },
  ],
  search: [
    { prop: 'username', label: '账号', control: 'input', placeholder: '登录账号（模糊）', width: 200 },
    {
      prop: 'status',
      label: '结果',
      control: 'select',
      placeholder: '全部',
      options: [
        { value: 0, label: '成功' },
        { value: 1, label: '失败' },
      ],
      width: 120,
    },
  ],
  /** 只读页：无表单项、无行操作 */
  form: [],
  rowActions: [],
  api: {
    /**
     * 分页查询。
     *
     * 注意参数来源：渲染器先把 `mapPageParams` 的输出与搜索条件合并，
     * 再交给本适配器。因此本页分页参数名为 **page / size**（已被换名），
     * 不能再读 `pageNum / pageSize`——那样会得到 NaN（见 W3 回归用例）。
     *
     * 筛选映射沿用迁移前语义：空字符串视为「不筛选」，故 username 需转 undefined，
     * 否则后端会按空串做模糊匹配。
     */
    page: (params) =>
      listLoginLogs({
        page: Number(params.page),
        size: Number(params.size),
        username: (params.username as string) || undefined,
        status:
          params.status === '' || params.status === undefined || params.status === null
            ? undefined
            : Number(params.status),
      }),
  },
  /**
   * 分页口径换算：渲染器固定 pageNum/pageSize，本接口要求 page/size。
   * 换算后不残留原字段，避免向后端发送冗余参数。
   */
  mapPageParams: (base) => ({
    page: Number(base.pageNum),
    size: Number(base.pageSize),
  }),
  errorMessages: { load: '加载登录日志失败' },
}

/** 传给渲染器的 schema（页面内保留强类型约束） */
const renderSchema = schema as unknown as RenderableSchema
</script>
