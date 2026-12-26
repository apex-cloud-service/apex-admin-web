/**
 * 低代码页面渲染入口测试
 * ------------------------------------------------------------------
 * 覆盖：
 * - 缺少页面编码（meta 与 query 均无）时展示 missing 告警且不请求接口
 * - meta.pageCode 优先于 query.code，加载成功后交给 SchemaPage 预览渲染
 * - query.code 回退加载
 * - 接口失败展示 error 告警与错误信息
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  getPageSchemaByCode: vi.fn(),
  route: { meta: {} as Record<string, unknown>, query: {} as Record<string, unknown> },
  warning: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => mocks.route,
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock('@/api/lowcode', () => ({ getPageSchemaByCode: mocks.getPageSchemaByCode }))
vi.mock('element-plus', () => ({ ElMessage: { warning: mocks.warning } }))

import RenderPage from '../render.vue'

/** SchemaPage 桩：仅暴露 schemaJson/preview */
const SchemaPageStub = defineComponent({
  name: 'SchemaPage',
  props: {
    schemaJson: { type: String, required: true },
    preview: { type: Boolean, default: false },
  },
  emits: ['toolbar', 'row-action'],
  setup(props) {
    return () => h('div', { class: 'schema-page-stub', 'data-preview': String(props.preview) }, props.schemaJson)
  },
})

const STUBS = {
  SchemaPage: SchemaPageStub,
  'el-alert': {
    props: ['title', 'description'],
    template: '<div class="alert-stub">{{ title }}|{{ description }}</div>',
  },
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.route.meta = {}
  mocks.route.query = {}
})

describe('低代码渲染入口', () => {
  it('缺少页面编码时展示 missing 告警且不请求接口', async () => {
    const wrapper = mount(RenderPage, { global: { stubs: STUBS } })
    await flushPromises()
    expect(mocks.getPageSchemaByCode).not.toHaveBeenCalled()
    expect(wrapper.find('[data-testid="lowcode-render-missing"]').exists()).toBe(true)
    expect(wrapper.findComponent(SchemaPageStub).exists()).toBe(false)
  })

  it('meta.pageCode 优先于 query.code，加载成功后交给 SchemaPage 按数据源渲染', async () => {
    mocks.route.meta = { pageCode: 'meta_page' }
    mocks.route.query = { code: 'query_page' }
    mocks.getPageSchemaByCode.mockResolvedValue({
      id: 1,
      tenantId: 't1',
      code: 'meta_page',
      name: '客户列表',
      routePath: '/lowcode/render/meta_page',
      schemaJson: '{"title":"客户列表","columns":[],"form":[]}',
      status: 1,
    })
    const wrapper = mount(RenderPage, { global: { stubs: STUBS } })
    await flushPromises()
    expect(mocks.getPageSchemaByCode).toHaveBeenCalledWith('meta_page')
    const schemaPage = wrapper.findComponent(SchemaPageStub)
    expect(schemaPage.exists()).toBe(true)
    expect(schemaPage.props('preview')).toBe(false)
    expect(schemaPage.props('schemaJson')).toContain('客户列表')
  })

  it('无 meta 时回退 query.code 加载', async () => {
    mocks.route.query = { code: 'query_page' }
    mocks.getPageSchemaByCode.mockResolvedValue({
      id: 2,
      tenantId: 't1',
      code: 'query_page',
      name: '订单列表',
      routePath: '/lowcode/render/query_page',
      schemaJson: '{"title":"订单列表","columns":[],"form":[]}',
      status: 1,
    })
    const wrapper = mount(RenderPage, { global: { stubs: STUBS } })
    await flushPromises()
    expect(mocks.getPageSchemaByCode).toHaveBeenCalledWith('query_page')
    expect(wrapper.findComponent(SchemaPageStub).props('schemaJson')).toContain('订单列表')
  })

  it('接口失败展示 error 告警与错误信息', async () => {
    mocks.route.meta = { pageCode: 'broken_page' }
    mocks.getPageSchemaByCode.mockRejectedValue(new Error('页面不存在'))
    const wrapper = mount(RenderPage, { global: { stubs: STUBS } })
    await flushPromises()
    const error = wrapper.find('[data-testid="lowcode-render-error"]')
    expect(error.exists()).toBe(true)
    expect(error.text()).toContain('页面不存在')
    expect(wrapper.findComponent(SchemaPageStub).exists()).toBe(false)
  })

  it('未配置执行器的自定义动作给出警告，内置动作不提示', async () => {
    mocks.route.meta = { pageCode: 'action_page' }
    mocks.getPageSchemaByCode.mockResolvedValue({
      id: 3,
      code: 'action_page',
      name: '动作页面',
      routePath: '/lowcode/render/action_page',
      schemaJson: '{"title":"动作页面","columns":[],"form":[]}',
      status: 1,
    })
    const wrapper = mount(RenderPage, { global: { stubs: STUBS } })
    await flushPromises()
    const schemaPage = wrapper.findComponent(SchemaPageStub)
    schemaPage.vm.$emit('toolbar', 'create')
    schemaPage.vm.$emit('row-action', 'edit', { id: 1 })
    schemaPage.vm.$emit('toolbar', 'export')
    schemaPage.vm.$emit('row-action', 'approve', { id: 1 })
    await flushPromises()

    expect(mocks.warning).toHaveBeenCalledTimes(2)
    expect(mocks.warning).toHaveBeenNthCalledWith(1, '动作「export」尚未配置执行器')
    expect(mocks.warning).toHaveBeenNthCalledWith(2, '动作「approve」尚未配置执行器')
  })
})
