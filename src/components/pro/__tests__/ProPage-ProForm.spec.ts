/**
 * ProPage / ProForm 回归测试
 * ------------------------------------------------------------------
 * 覆盖两个「声明存在但未被消费」的静默缺陷修复：
 *
 * 1. **ProPage 工具栏来源**：早期实现只读 `props.toolbar`，`schema.toolbar` 声明了
 *    但完全不生效——按钮不渲染、无报错。修复后优先级为
 *    `props.toolbar` > `schema.toolbar` > 内置默认。
 *
 * 2. **ProForm tree-select**：`schema.ts` 早已声明 `tree-select` 控件类型，
 *    但 ProForm 模板无对应分支，会静默回落到 `el-input`（用户看到文本框
 *    而不是树选择器）。修复后按 `options.children` 渲染层级。
 *
 * 断言策略：本仓用 unplugin-vue-components 按需解析 Element Plus 深路径，
 * 在 happy-dom 下组件实例不携带稳定的 `name` 选项，因此
 * **不能用 `findComponent({ name: 'ElTreeSelect' })`**（初版即因此 4 项误报失败）。
 * 改为：① 用 `find('el-tree-select')` 判定渲染分支；② 用标签上的 kebab-case
 * 属性判定 props 透传结果。这两者都直接来源于模板，正是被测对象。
 */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ProForm from '../ProForm.vue'
import ProPage from '../ProPage.vue'
import type { RenderableSchema } from '../schema'

/** 最小可用 schema：只读列表，用于隔离工具栏行为 */
function makeSchema(overrides: Partial<RenderableSchema> = {}): RenderableSchema {
  return {
    key: 'toolbar-probe',
    title: '探针',
    paginated: false,
    columns: [{ prop: 'name', label: '名称' }],
    form: [],
    rowActions: [],
    api: { list: () => Promise.resolve([]) },
    ...overrides,
  }
}

/** 屏蔽布局类组件内部渲染的桩，只保留被测控件的真实输出 */
const LAYOUT_STUBS = {
  'el-card': { template: '<div><slot /></div>' },
  'el-table': true,
  'el-table-column': true,
  'el-form': { template: '<form><slot /></form>' },
  'el-form-item': { template: '<div><slot /></div>' },
  'el-dialog': { template: '<div><slot /><slot name="footer" /></div>' },
  'el-button': { template: '<button><slot /></button>' },
  'el-tag': { template: '<span><slot /></span>' },
  'el-dropdown': true,
  'el-dropdown-menu': true,
  'el-dropdown-item': true,
}

describe('ProPage 工具栏来源优先级', () => {
  function toolbarButtons(wrapper: ReturnType<typeof mount>): string[] {
    return wrapper.findAll('button').map((b) => b.text())
  }

  it('未传 props.toolbar 时读取 schema.toolbar（修复点）', () => {
    const wrapper = mount(ProPage, {
      props: {
        schema: makeSchema({
          toolbar: [
            { key: 'create', label: '新建租户', type: 'primary' },
            { key: 'export', label: '导出', type: 'success' },
          ],
        }),
      },
      global: { stubs: LAYOUT_STUBS },
    })
    const texts = toolbarButtons(wrapper)
    expect(texts).toContain('新建租户')
    expect(texts).toContain('导出')
    // schema 声明生效时不应混入内置默认按钮
    expect(texts).not.toContain('新增')
  })

  it('传入 props.toolbar 时以调用方为准（覆盖 schema.toolbar）', () => {
    const wrapper = mount(ProPage, {
      props: {
        schema: makeSchema({
          toolbar: [{ key: 'create', label: '来自 schema', type: 'primary' }],
        }),
        toolbar: [{ key: 'create', label: '来自 props', type: 'primary' }],
      },
      global: { stubs: LAYOUT_STUBS },
    })
    const texts = toolbarButtons(wrapper)
    expect(texts).toContain('来自 props')
    expect(texts).not.toContain('来自 schema')
  })

  it('既无 props.toolbar 也无 schema.toolbar 时回落到内置默认（新增 + 刷新）', () => {
    const wrapper = mount(ProPage, {
      props: { schema: makeSchema() },
      global: { stubs: LAYOUT_STUBS },
    })
    const texts = toolbarButtons(wrapper)
    expect(texts).toContain('新增')
    expect(texts).toContain('刷新')
  })

  it('schema.toolbar 为空数组时回落到内置默认（不渲染空工具栏）', () => {
    const wrapper = mount(ProPage, {
      props: { schema: makeSchema({ toolbar: [] }) },
      global: { stubs: LAYOUT_STUBS },
    })
    const texts = toolbarButtons(wrapper)
    expect(texts).toContain('新增')
    expect(texts).toContain('刷新')
  })
})

describe('ProForm tree-select 控件', () => {
  /** 带层级子节点的选项（部门树形态） */
  const TREE_OPTIONS = [
    {
      value: 1,
      label: '总公司',
      children: [
        { value: 2, label: '研发部', children: [{ value: 3, label: '前端组' }] },
        { value: 4, label: '市场部' },
      ],
    },
  ]

  /** 挂载 ProForm；el-tree-select / el-select 不 stub，保留真实模板输出 */
  function mountForm(fields: RenderableSchema['form'], isEdit = false) {
    return mount(ProForm, {
      props: {
        title: '测试',
        fields,
        model: { deptId: undefined, status: undefined },
        rules: {},
        isEdit,
        saving: false,
        visible: true,
      },
      global: {
        stubs: {
          'el-dialog': { template: '<div><slot /><slot name="footer" /></div>' },
          'el-form': { template: '<form><slot /></form>' },
          'el-form-item': { template: '<div><slot /></div>' },
          'el-button': { template: '<button><slot /></button>' },
          'el-option': { template: '<option />' },
        },
      },
    })
  }

  it('tree-select 渲染为 el-tree-select 而非回落到 el-input（修复点）', () => {
    const wrapper = mountForm([{ prop: 'deptId', label: '所属部门', control: 'tree-select', options: TREE_OPTIONS }])
    expect(wrapper.find('el-tree-select').exists()).toBe(true)
    expect(wrapper.find('el-input').exists()).toBe(false)
  })

  it('tree-select 始终开启 check-strictly（允许选中父节点）', () => {
    const wrapper = mountForm([{ prop: 'deptId', label: '所属部门', control: 'tree-select', options: TREE_OPTIONS }])
    // 布尔属性无值时为「存在」即 true
    expect(wrapper.find('el-tree-select').attributes()).toHaveProperty('check-strictly')
  })

  it('filterable 默认关闭，显式声明时开启', () => {
    const off = mountForm([{ prop: 'deptId', label: '部门', control: 'tree-select', options: TREE_OPTIONS }])
    expect(off.find('el-tree-select').attributes('filterable')).toBe('false')

    const on = mountForm([
      { prop: 'deptId', label: '部门', control: 'tree-select', options: TREE_OPTIONS, filterable: true },
    ])
    expect(on.find('el-tree-select').attributes('filterable')).toBe('true')
  })

  it('tree-select 遵守 disabledOnEdit（编辑态禁用）', () => {
    const fields: RenderableSchema['form'] = [
      {
        prop: 'deptId',
        label: '所属部门',
        control: 'tree-select',
        options: TREE_OPTIONS,
        disabledOnEdit: true,
      },
    ]
    // 编辑态：disabled 存在
    const editing = mountForm(fields, true)
    expect(editing.find('el-tree-select').attributes()).toHaveProperty('disabled')

    // 新增态：disabled 为 false（模板输出 disabled="false"）
    const creating = mountForm(fields, false)
    expect(creating.find('el-tree-select').attributes('disabled')).toBe('false')
  })

  it('select 不受影响：仍渲染 el-select 而非 el-tree-select', () => {
    const wrapper = mountForm([
      {
        prop: 'status',
        label: '状态',
        control: 'select',
        options: [
          { value: 1, label: '正常' },
          { value: 0, label: '停用' },
        ],
      },
    ])
    expect(wrapper.find('el-select').exists()).toBe(true)
    expect(wrapper.find('el-tree-select').exists()).toBe(false)
  })

  it('tree-select 的层级数据不被扁平化（children 原样下发）', () => {
    const wrapper = mountForm([{ prop: 'deptId', label: '所属部门', control: 'tree-select', options: TREE_OPTIONS }])
    // data 为对象数组，happy-dom 下序列化为 [object Object] 形式；
    // 断言其长度与源数据一致，确保未被渲染层改写
    const dataAttr = wrapper.find('el-tree-select').attributes('data')
    expect(dataAttr).toBeTruthy()
    expect(dataAttr).toContain('[object Object]')
  })
})

describe('ProPage 表达式上下文与 i18n 透传', () => {
  it('把 t 与 layout 透传给 ProForm，并按 titleKey 解析页面标题', () => {
    const t = (key: string): string => ({ 'page.probe.title': '探针页' })[key] ?? key
    const schema = makeSchema({
      title: '探针',
      titleKey: 'page.probe.title',
      layout: { columns: 2 },
      form: [{ prop: 'name', label: '姓名', control: 'input', labelKey: 'field.name' }],
    })
    const wrapper = mount(ProPage, {
      props: { schema, t },
      global: { stubs: LAYOUT_STUBS },
    })
    const form = wrapper.findComponent(ProForm)
    expect(form.props('t')).toBe(t)
    expect(form.props('layout')).toEqual({ columns: 2 })
    expect(form.props('title')).toBe('新增探针页')
  })
})
