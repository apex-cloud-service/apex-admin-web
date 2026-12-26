/**
 * SchemaPage 组件测试
 * ------------------------------------------------------------------
 * 覆盖：
 * - 合法页面 schema 渲染 ProPage，api 缺省为空对象（预览不请求）
 * - 传入 api 适配器时注入 schema.api
 * - 非法 schemaJson 展示错误告警，不渲染 ProPage
 * - preview 模式展示提示条；非 preview 不展示
 * - schemaJson 变化后 ProPage 收到新 schema（重挂刷新）
 */
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import SchemaPage from '../SchemaPage.vue'

/** ProPage 桩：仅暴露 schema/toolbar props 并渲染占位，透传事件 */
const ProPageStub = defineComponent({
  name: 'ProPage',
  props: {
    schema: { type: Object, required: true },
    toolbar: { type: Array, default: undefined },
  },
  emits: ['toolbar', 'row-action'],
  setup(props, { emit }) {
    return () =>
      h(
        'div',
        {
          class: 'pro-page-stub',
          onClick: () => emit('row-action', 'custom-row', { id: 1 }),
        },
        String((props.schema as { title?: string }).title ?? ''),
      )
  },
})

/** 布局桩 */
const STUBS = {
  ProPage: ProPageStub,
  'el-alert': {
    props: ['title', 'description', 'type'],
    template: '<div class="alert-stub" :data-type="type">{{ title }}|{{ description }}</div>',
  },
}

/** 最小合法页面 schema JSON */
const VALID_SCHEMA = JSON.stringify({
  title: '客户列表',
  columns: [{ prop: 'name', label: '名称' }],
  form: [{ prop: 'name', label: '名称', control: 'input' }],
})

describe('SchemaPage', () => {
  it('合法 schema 渲染 ProPage，api 缺省为空对象且不展示预览提示', () => {
    const wrapper = mount(SchemaPage, {
      props: { schemaJson: VALID_SCHEMA },
      global: { stubs: STUBS },
    })
    const proPage = wrapper.findComponent(ProPageStub)
    expect(proPage.exists()).toBe(true)
    const schema = proPage.props('schema') as { title: string; api: Record<string, unknown>; columns: unknown[] }
    expect(schema.title).toBe('客户列表')
    expect(schema.api).toEqual({})
    expect(schema.columns).toHaveLength(1)
    expect(wrapper.find('.alert-stub').exists()).toBe(false)
  })

  it('preview 模式展示提示条并透传自定义 api', () => {
    const api = { list: vi.fn().mockResolvedValue([]) }
    const wrapper = mount(SchemaPage, {
      props: { schemaJson: VALID_SCHEMA, preview: true, api },
      global: { stubs: STUBS },
    })
    expect(wrapper.find('.alert-stub').text()).toContain('预览模式')
    const schema = wrapper.findComponent(ProPageStub).props('schema') as { api: Record<string, unknown> }
    // Vue 响应式代理会包装 props 对象，按引用键校验透传而非对象同一性
    expect(schema.api.list).toBe(api.list)
  })

  it('非法 schemaJson 展示错误告警且不渲染 ProPage', () => {
    const wrapper = mount(SchemaPage, {
      props: { schemaJson: '{"title":"x","form":[]}' },
      global: { stubs: STUBS },
    })
    expect(wrapper.findComponent(ProPageStub).exists()).toBe(false)
    const alert = wrapper.find('[data-testid="schema-page-error"]')
    expect(alert.exists()).toBe(true)
    expect(alert.text()).toContain('columns')
  })

  it('schemaJson 变化后 ProPage 收到更新后的 schema', async () => {
    const wrapper = mount(SchemaPage, {
      props: { schemaJson: VALID_SCHEMA },
      global: { stubs: STUBS },
    })
    expect(wrapper.find('.pro-page-stub').text()).toBe('客户列表')

    const next = JSON.stringify({
      title: '订单列表',
      columns: [{ prop: 'orderNo', label: '订单号' }],
      form: [],
    })
    await wrapper.setProps({ schemaJson: next })
    await flushPromises()
    expect(wrapper.find('.pro-page-stub').text()).toBe('订单列表')
    const schema = wrapper.findComponent(ProPageStub).props('schema') as { columns: Array<{ prop: string }> }
    expect(schema.columns[0].prop).toBe('orderNo')
  })

  it('透传 ProPage 的 toolbar 与 row-action 事件', async () => {
    const wrapper = mount(SchemaPage, {
      props: { schemaJson: VALID_SCHEMA },
      global: { stubs: STUBS },
    })
    const proPage = wrapper.findComponent(ProPageStub)
    proPage.vm.$emit('toolbar', 'export')
    proPage.vm.$emit('row-action', 'detail', { id: 9 })
    await flushPromises()

    expect(wrapper.emitted('toolbar')).toEqual([['export', undefined]])
    expect(wrapper.emitted('row-action')).toEqual([['detail', { id: 9 }]])
  })
})
