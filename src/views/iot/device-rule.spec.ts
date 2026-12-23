/**
 * 物联网规则页迁移等价性测试（FE-034 W3 试点页 2）
 * ------------------------------------------------------------------
 * 该页是「混合模式」：schema 表达列表/搜索/新建表单，页面保留详情抽屉与
 * 动作类型显示名转换。本测试锁定迁移没有改变可观测行为。
 *
 * 重点断言（都是真实踩过的坑）：
 *   1. 启停用自定义键名 `toggleEnabled` 而非 `toggle` —— 渲染器对 `toggle`
 *      有内置处理，会把成功提示改成单一文案 `messages.toggle`，
 *      而迁移前按目标状态区分「规则已启用/规则已停用」。
 *   2. 启停请求体 `enabled` 必须是字符串 "true"/"false"（后端契约）。
 *   3. `enabled` 筛选的 `false` 必须被保留，不能被 `|| undefined` 误吞。
 *   4. JSON 校验器挂在 conditionJson（必填）与 actionConfig（选填）上。
 */
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const listIotRules = vi.fn()
const toggleIotRule = vi.fn()
const createIotRule = vi.fn()
const getIotRule = vi.fn()

vi.mock('@/api/iot', async () => {
  const actual = await vi.importActual<typeof import('@/api/iot')>('@/api/iot')
  return {
    ...actual,
    listIotRules: (...a: unknown[]) => listIotRules(...a),
    toggleIotRule: (...a: unknown[]) => toggleIotRule(...a),
    createIotRule: (...a: unknown[]) => createIotRule(...a),
    getIotRule: (...a: unknown[]) => getIotRule(...a),
  }
})

vi.mock('element-plus/es/components/message/index.mjs', () => ({
  ElMessage: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}))

import DeviceRulePage from '@/views/iot/device-rule.vue'

const STUBS = {
  'el-card': { template: '<div><slot /></div>' },
  'el-table': true,
  'el-table-column': true,
  'el-form': { template: '<form><slot /></form>' },
  'el-form-item': { template: '<div><slot /></div>' },
  'el-button': { template: '<button><slot /></button>' },
  'el-tag': { template: '<span><slot /></span>' },
  'el-select': { template: '<div><slot /></div>' },
  'el-option': { template: '<div />' },
  'el-input': { template: '<input />' },
  'el-pagination': true,
  'el-drawer': { template: '<div><slot /></div>' },
  'el-descriptions': { template: '<div><slot /></div>' },
  'el-descriptions-item': { template: '<div><slot /></div>' },
}

type RowAction = { key: string; label?: string; permission?: string; labelOn?: string; labelOff?: string }

function mountPage() {
  return mount(DeviceRulePage, { global: { stubs: STUBS } })
}

function schemaOf(wrapper: ReturnType<typeof mountPage>) {
  return wrapper.findComponent({ name: 'ProPage' }).props('schema') as {
    columns: { prop: string; label: string; format?: string; slot?: string }[]
    search?: { prop: string; control: string }[]
    form: {
      prop: string
      control: string
      rules?: { validator?: string; required?: boolean }[]
      defaultValue?: unknown
    }[]
    rowActions: RowAction[]
    api: { page: (p: Record<string, unknown>) => Promise<unknown>; create?: (p: unknown) => Promise<unknown> }
  }
}

beforeEach(() => {
  listIotRules.mockReset().mockResolvedValue({ list: [], total: 0 })
  toggleIotRule.mockReset().mockResolvedValue(undefined)
  createIotRule.mockReset().mockResolvedValue({})
  getIotRule.mockReset().mockResolvedValue({ id: 1, ruleName: 'r', enabled: true })
})

describe('物联网规则页（迁移后）', () => {
  it('列顺序与迁移前一致', () => {
    const props = schemaOf(mountPage()).columns.map((c) => c.prop)
    expect(props).toEqual(['id', 'ruleName', 'actionType', 'conditionJson', 'enabled', 'updateTime'])
  })

  it('动作类型列走 slot（显示名需经 RULE_ACTION_NAMES 转换）', () => {
    const col = schemaOf(mountPage()).columns.find((c) => c.prop === 'actionType')
    expect(col?.slot).toBe('actionType')
  })

  it('状态列走 status 格式（迁移前是手写 el-tag）', () => {
    const col = schemaOf(mountPage()).columns.find((c) => c.prop === 'enabled')
    expect(col?.format).toBe('status')
  })

  it('启停使用自定义键名 toggleEnabled，避开渲染器内置的 toggle（否则提示文案会退化）', () => {
    const actions = schemaOf(mountPage()).rowActions
    const keys = actions.map((a) => a.key)
    expect(keys).toContain('toggleEnabled')
    expect(keys).not.toContain('toggle')
    // 启用/停用按钮文案随行状态切换的语义保留
    const toggle = actions.find((a) => a.key === 'toggleEnabled')
    expect(toggle?.labelOn).toBe('停用')
    expect(toggle?.labelOff).toBe('启用')
  })

  it('启停按钮带 iot:rule:manage 权限码；详情按钮不带（与迁移前一致）', () => {
    const actions = schemaOf(mountPage()).rowActions
    expect(actions.find((a) => a.key === 'toggleEnabled')?.permission).toBe('iot:rule:manage')
    expect(actions.find((a) => a.key === 'detail')?.permission).toBeUndefined()
  })

  it('conditionJson 必填且挂 json 校验器（迁移前是手写 jsonValidator）', () => {
    const field = schemaOf(mountPage()).form.find((f) => f.prop === 'conditionJson')
    expect(field?.rules?.some((r) => r.required)).toBe(true)
    expect(field?.rules?.some((r) => r.validator === 'json')).toBe(true)
  })

  it('actionConfig 选填但填了必须是合法 JSON（迁移前在提交前单独校验）', () => {
    const field = schemaOf(mountPage()).form.find((f) => f.prop === 'actionConfig')
    expect(field?.rules?.some((r) => r.validator === 'json')).toBe(true)
    expect(field?.rules?.some((r) => r.required)).toBe(false)
  })

  it('挂载即按 pageNum/pageSize 拉取（本接口原生口径，不换算）', async () => {
    mountPage()
    await flushPromises()
    const arg = listIotRules.mock.calls[0][0] as Record<string, unknown>
    expect(arg.pageNum).toBe(1)
    expect(arg.pageSize).toBe(10)
    expect(arg).not.toHaveProperty('page')
  })

  it('enabled=false 筛选必须保留（不能被 || undefined 误吞）', async () => {
    const wrapper = mountPage()
    const schema = schemaOf(wrapper)
    listIotRules.mockClear()

    await schema.api.page({ pageNum: 1, pageSize: 10, enabled: false })
    let arg = listIotRules.mock.calls[0][0] as Record<string, unknown>
    expect(arg.enabled).toBe(false)

    listIotRules.mockClear()
    // 字符串 'false' 也要正确转成布尔 false
    await schema.api.page({ pageNum: 1, pageSize: 10, enabled: 'false' })
    arg = listIotRules.mock.calls[0][0] as Record<string, unknown>
    expect(arg.enabled).toBe(false)

    listIotRules.mockClear()
    // 空值表示不筛选
    await schema.api.page({ pageNum: 1, pageSize: 10, enabled: '' })
    arg = listIotRules.mock.calls[0][0] as Record<string, unknown>
    expect(arg.enabled).toBeUndefined()
  })

  it('启停行操作真实调用 toggleIotRule（页面不自拼请求），且 enabled 默认为 true', async () => {
    toggleIotRule.mockReset()
    toggleIotRule.mockResolvedValue(undefined)
    const wrapper = mountPage()
    await flushPromises()
    const s = schemaOf(wrapper)
    expect(s.api).not.toHaveProperty('toggleStatus')

    const proPage = wrapper.findComponent({ name: 'ProPage' })
    proPage.vm.$emit('row-action', 'toggleEnabled', { id: 5, ruleName: 'r', enabled: true })
    await flushPromises()
    expect(toggleIotRule).toHaveBeenCalledWith(5, false)

    toggleIotRule.mockClear()
    proPage.vm.$emit('row-action', 'toggleEnabled', { id: 6, ruleName: 'r', enabled: false })
    await flushPromises()
    expect(toggleIotRule).toHaveBeenCalledWith(6, true)

    const enabledField = s.form.find((f) => f.prop === 'enabled') as { defaultValue?: unknown } | undefined
    expect(enabledField?.defaultValue).toBe(true)
  })
})
