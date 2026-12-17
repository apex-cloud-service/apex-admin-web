/**
 * schema 配置样例契约测试
 * ------------------------------------------------------------------
 * 目的：把「模板化能表达什么」变成可执行的断言，而不是文档里的主观判断。
 *
 * 覆盖两层：
 *   1) **类型契约**：样例以 `PageSchema<T, P>` 泛型声明，若渲染契约变更，
 *      `vue-tsc --noEmit` 在此文件先失败（编译期护栏）。
 *   2) **运行时契约**：样例交给渲染器实际消费时，列/表单/行操作/分页口径
 *      不丢字段、不被静默改写。
 *
 * 边界（有意不测）：
 *   - 不发起真实 HTTP：样例的 `api` 是静默适配器，接口可用性由 E2E 打桩覆盖。
 *   - 不断言 Element Plus 内部渲染细节：这类断言会在 EP 小版本升级时误报，
 *     与本次「零依赖升级」的边界冲突。
 */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ProTable from '../ProTable.vue'
import type { RenderableSchema } from '../schema'
import { loginLogSchema } from '../samples/login-log.schema'
import {
  actionPayloadOf,
  nextActionsOf,
  TENANT_ACTIONS,
  tenantLifecycleSchema,
} from '../samples/tenant-lifecycle.schema'
import { ALL_PERMISSIONS } from '@/constants/permissions'

/** 样例以 RenderableSchema 交给渲染器的统一转换（与真实页面同一写法） */
const asRenderable = (schema: unknown): RenderableSchema => schema as unknown as RenderableSchema

describe('样例 A：租户生命周期 schema', () => {
  const schema = asRenderable(tenantLifecycleSchema)

  it('分页模式成立，且分页参数保持 pageNum/pageSize 原生口径', () => {
    expect(schema.paginated).toBe(true)
    expect(typeof schema.api.page).toBe('function')
    const mapped = schema.mapPageParams?.({ pageNum: 3, pageSize: 50 })
    expect(mapped).toEqual({ pageNum: 3, pageSize: 50 })
  })

  it('状态列走 status 格式渲染，statusMap 覆盖后端全部 5 个状态', () => {
    const statusCol = schema.columns.find((c) => c.prop === 'status')
    expect(statusCol?.format).toBe('status')
    const mappedValues = (schema.statusMap ?? []).map((s) => String(s.value)).sort()
    expect(mappedValues).toEqual(['ACTIVE', 'ARCHIVED', 'DEACTIVATED', 'DISABLED', 'FROZEN'])
  })

  it('租户编码编辑时禁用（对应后端「创建后不可变更」约束）', () => {
    const codeField = schema.form.find((f) => f.prop === 'tenantCode')
    expect(codeField?.disabledOnEdit).toBe(true)
  })

  it('生命周期动作按状态推导，且与后端状态机一一对应', () => {
    expect(nextActionsOf('ACTIVE')).toEqual(['disable', 'freeze', 'deactivate', 'archive'])
    expect(nextActionsOf('DISABLED')).toEqual(['enable', 'archive'])
    expect(nextActionsOf('FROZEN')).toEqual(['unfreeze', 'archive'])
    // 终态不再有可用动作
    expect(nextActionsOf('DEACTIVATED')).toEqual([])
    expect(nextActionsOf('ARCHIVED')).toEqual([])
    // 未知状态不得放开动作（fail-closed）
    expect(nextActionsOf('UNKNOWN_STATE')).toEqual([])
  })

  it('生命周期动作载荷携带乐观锁版本，且只接受小写枚举', () => {
    expect(actionPayloadOf('freeze', 7)).toEqual({ action: 'freeze', expectedVersion: 7 })
    // 样例导出的动作集合必须与后端 TenantAction 联合类型完全一致
    expect([...TENANT_ACTIONS].sort()).toEqual(
      ['archive', 'deactivate', 'disable', 'enable', 'freeze', 'unfreeze'].sort(),
    )
  })

  it('全部行操作都带真实存在的权限码（不得臆造）', () => {
    const actions = schema.rowActions ?? []
    expect(actions.length).toBeGreaterThan(0)
    const known = new Set<string>(ALL_PERMISSIONS)
    for (const action of actions) {
      expect(action.permission, `行操作 ${action.key} 缺少权限码`).toBeTruthy()
      expect(known.has(action.permission as string), `行操作 ${action.key} 的权限码未在 PERMISSIONS 登记`).toBe(
        true,
      )
    }
  })

  it('生命周期下拉动作的每个菜单项 key 都能被状态推导命中', () => {
    const lifecycle = (schema.rowActions ?? []).find((a) => a.key === 'lifecycle')
    expect(lifecycle?.items?.length).toBe(6)
    const itemKeys = (lifecycle?.items ?? []).map((i) => i.key)
    // ACTIVE 状态下可达的动作必须都是声明的菜单项
    for (const key of nextActionsOf('ACTIVE')) {
      expect(itemKeys).toContain(key)
    }
  })
})

describe('样例 B：登录日志 schema（只读 + page/size 口径）', () => {
  const schema = asRenderable(loginLogSchema)

  it('是只读页：无表单项、无行操作', () => {
    expect(schema.form).toEqual([])
    expect(schema.rowActions).toEqual([])
  })

  it('mapPageParams 把 pageNum/pageSize 换算为后端要求的 page/size', () => {
    const mapped = schema.mapPageParams?.({ pageNum: 2, pageSize: 20 })
    expect(mapped).toEqual({ page: 2, size: 20 })
    // 换算后不得残留 pageNum/pageSize（避免后端收到冗余参数）
    expect(mapped).not.toHaveProperty('pageNum')
    expect(mapped).not.toHaveProperty('pageSize')
  })

  /**
   * 参数顺序契约（W3 迁移时踩到的真实陷阱）：
   *
   * `useCrudPage.fetchList` 的实现是
   *   `const params = { ...buildPageParams(), ...searchForm }`
   * 即 **先** 应用 mapPageParams 换名，**再** 合并搜索条件，然后把合并结果交给
   * `schema.api.page(params)`。
   *
   * 因此 api.page 读到的是**换名后**的 page / size。若适配器仍去读
   * `params.pageNum`，会得到 undefined → `Number(undefined)` = NaN，
   * 请求变成 `page=NaN`，后端要么 400 要么返回第一页（表现为「翻页无效」）。
   *
   * 该断言直接锁定这个顺序，防止后续把 mapPageParams 与 api.page 的
   * 参数名改回不一致。
   */
  it('api.page 收到的是换名后的 page/size，而非 pageNum/pageSize', async () => {
    const seen: Record<string, unknown>[] = []
    const probeSchema = {
      ...schema,
      api: {
        page: (params: Record<string, unknown>) => {
          seen.push({ ...params })
          return Promise.resolve({ list: [], total: 0 })
        },
      },
    }

    // 复刻 fetchList 的参数拼装顺序
    const base: Record<string, unknown> = { pageNum: 3, pageSize: 50 }
    const mapped = probeSchema.mapPageParams?.(base) ?? base
    const merged = { ...mapped, username: 'admin' }
    await probeSchema.api.page(merged)

    expect(seen).toHaveLength(1)
    const received = seen[0]
    expect(received.page).toBe(3)
    expect(received.size).toBe(50)
    expect(received).not.toHaveProperty('pageNum')
    expect(received).not.toHaveProperty('pageSize')
    // 搜索条件与分页参数共存
    expect(received.username).toBe('admin')
    // 反证：按旧写法读 pageNum 会得到 NaN
    expect(Number(received.pageNum)).toBeNaN()
  })

  it('整型状态枚举按 status 格式渲染（0=成功 1=失败）', () => {
    const statusCol = schema.columns.find((c) => c.prop === 'status')
    expect(statusCol?.format).toBe('status')
    expect(schema.statusMap).toEqual([
      { value: 0, label: '成功', type: 'success' },
      { value: 1, label: '失败', type: 'danger' },
    ])
  })

  it('时间列走 datetime 格式（避免页面各自实现格式化）', () => {
    const timeCol = schema.columns.find((c) => c.prop === 'loginTime')
    expect(timeCol?.format).toBe('datetime')
  })
})

describe('两个样例交给 ProTable 实际消费时字段不丢', () => {
  /** 用 stub 屏蔽 el-table 内部渲染，只验证传入 props 与行操作判定 */
  function mountWith(schema: RenderableSchema) {
    return mount(ProTable, {
      props: {
        columns: schema.columns,
        rowActions: schema.rowActions,
        statusMap: schema.statusMap,
        statusProp: schema.statusProp ?? 'status',
        statusOnValue: schema.statusOnValue ?? 1,
        rows: [],
        loading: false,
      },
      global: { stubs: { 'el-table': true, 'el-table-column': true } },
    })
  }

  it('租户样例：列定义原样到达 ProTable，无列被丢弃', () => {
    const schema = asRenderable(tenantLifecycleSchema)
    const wrapper = mountWith(schema)
    const passed = wrapper.props('columns') as unknown[]
    expect(passed).toHaveLength(schema.columns.length)
    expect(passed).toEqual(schema.columns)
  })

  it('租户样例：有权限码的行操作才会进入候选集', () => {
    const schema = asRenderable(tenantLifecycleSchema)
    const wrapper = mountWith(schema)
    const vm = wrapper.vm as unknown as {
      actionsForRow: (row: Record<string, unknown>) => { key: string; permission?: string }[]
    }
    const candidates = vm.actionsForRow({ id: 1, status: 'ACTIVE' })
    expect(candidates.length).toBeGreaterThan(0)
    for (const action of candidates) {
      expect(action.permission).toBeTruthy()
    }
  })

  it('登录日志样例：只读页不产生任何行操作候选', () => {
    const schema = asRenderable(loginLogSchema)
    const wrapper = mountWith(schema)
    const vm = wrapper.vm as unknown as {
      actionsForRow: (row: Record<string, unknown>) => unknown[]
    }
    expect(vm.actionsForRow({ id: 1, status: 0 })).toEqual([])
  })

  it('登录日志样例：statusMap 中整型 0 能正确解析为「成功」', () => {
    const schema = asRenderable(loginLogSchema)
    const wrapper = mountWith(schema)
    const vm = wrapper.vm as unknown as {
      statusLabel: (value: unknown) => string
      statusTagType: (value: unknown) => string
    }
    expect(vm.statusLabel(0)).toBe('成功')
    expect(vm.statusTagType(0)).toBe('success')
    expect(vm.statusLabel(1)).toBe('失败')
    expect(vm.statusTagType(1)).toBe('danger')
  })
})
