/**
 * 页面 schema 配置样例 B：登录日志（只读列表 + page/size 分页口径换算）
 * ------------------------------------------------------------------
 * 定位
 *   与样例 A（`tenant-lifecycle.schema.ts`）互补的第二个夹具：
 *   - 样例 A 覆盖「有写操作 + 状态机行操作」的形态；
 *   - 本样例覆盖「只读 + page/size 分页 + 状态枚举」的形态。
 *   两者共同界定「schema 能表达什么」的边界，避免只用 CRUD 一种形态论证模板化。
 *
 * 不被任何生产页面或路由引用；只被 `src/components/pro/__tests__/schema-samples.spec.ts` 引用。
 *
 * 数据契约（取自 src/api/monitor.ts:24 与 src/types/index.ts:263）
 *   - 分页口径：**page / size**（`PageQuery`），与样例 A 的 pageNum/pageSize 不同；
 *     渲染器内部统一产出 pageNum/pageSize，故必须经 `mapPageParams` 换算。
 *   - 响应：`PageResponse<LoginLog>`（list/total），页面只消费 list/total。
 *   - status：0=成功、1=失败（后端整型枚举，非字符串）。
 *
 * 与真实页面的关系
 *   `src/views/monitor/loginlog/index.vue` 是本样例的对照基准。该页为只读列表：
 *   无新增/编辑/删除，只有搜索与分页——这类页面是模板化收益/成本比最高的一类，
 *   因为它没有任何业务特化逻辑，全部内容都是样板。
 */
import type { PageSchema } from '@/components/pro/schema'
import type { LoginLog } from '@/types'

/** 只读页没有表单载荷；用空对象类型明确表达「本页无写操作」 */
export type LoginLogForm = Record<string, never>

/** 登录状态映射：后端整型枚举 → 展示文案与标签色 */
const STATUS_MAP = [
  { value: 0, label: '成功', type: 'success' as const },
  { value: 1, label: '失败', type: 'danger' as const },
]

/**
 * 登录日志页 schema。
 *
 * 覆盖点（供测试断言）：
 * - `paginated: true` 且提供 `api.page`（走分页分支，不走 list）
 * - `form` 为空数组（只读页；渲染器不应因此报错或渲染弹窗）
 * - `rowActions` 为空（无行操作）
 * - `mapPageParams` 把 `pageNum/pageSize` 换算为后端要求的 `page/size`
 */
export const loginLogSchema: PageSchema<LoginLog, LoginLogForm> = {
  key: 'sample-login-log',
  title: '登录日志',
  paginated: true,
  statusProp: 'status',
  statusOnValue: 0,
  statusMap: STATUS_MAP,
  columns: [
    { prop: 'username', label: '用户名', minWidth: 130 },
    { prop: 'ip', label: 'IP 地址', width: 150 },
    { prop: 'browser', label: '浏览器', minWidth: 120, showOverflowTooltip: true },
    { prop: 'os', label: '操作系统', minWidth: 120, showOverflowTooltip: true },
    { prop: 'status', label: '结果', width: 90, format: 'status' },
    { prop: 'message', label: '说明', minWidth: 160, showOverflowTooltip: true },
    { prop: 'loginTime', label: '登录时间', width: 170, format: 'datetime' },
  ],
  search: [
    { prop: 'username', label: '用户名', control: 'input', placeholder: '按用户名模糊查询', width: 180 },
    {
      prop: 'status',
      label: '结果',
      control: 'select',
      options: [
        { value: 0, label: '成功' },
        { value: 1, label: '失败' },
      ],
      width: 140,
    },
  ],
  /** 只读页：无表单项 */
  form: [],
  /** 只读页：无行操作 */
  rowActions: [],
  api: {
    /**
     * 静默适配器：不在测试中发真实请求，只用于断言调用契约。
     *
     * 参数名注意：渲染器把 `mapPageParams` 的输出合并进 params 后交给本适配器，
     * 所以这里读到的是**换名后**的 page / size，而非 pageNum / pageSize。
     * 读错会得到 NaN（`schema-samples.spec.ts` 有对应断言）。
     */
    page: (params) =>
      Promise.resolve({
        list: [] as LoginLog[],
        total: Number(params.page) >= 1 ? 0 : 0,
      }),
  },
  /**
   * 分页口径换算：渲染器内部固定 pageNum/pageSize，
   * 本接口要求 page/size（`PageQuery`），在此显式改名。
   * 这是「一个页面一处适配」的唯一位置，页面其它部分无需感知口径差异。
   */
  mapPageParams: (base) => ({
    page: Number(base.pageNum),
    size: Number(base.pageSize),
  }),
  errorMessages: {
    load: '加载登录日志失败',
  },
}
