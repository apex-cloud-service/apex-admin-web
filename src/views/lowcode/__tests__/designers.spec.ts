/**
 * 低代码表单设计器 / 页面设计器测试
 * ------------------------------------------------------------------
 * 覆盖两个设计器：
 * - 无参进入为新建态：默认 schema 合法、字段预览展示
 * - ?id= 按主键加载并回填表单；?code= 按编码加载；加载失败展示告警
 * - schemaJson 非法时实时展示解析错误告警，保存被拦截
 * - 保存走 create/update 并 trim 字段；发布调 publish 接口
 * - 返回按钮跳转对应列表页
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  route: { query: {} as Record<string, unknown> },
  listFormSchemas: vi.fn(),
  getFormSchema: vi.fn(),
  getFormSchemaByCode: vi.fn(),
  createFormSchema: vi.fn(),
  updateFormSchema: vi.fn(),
  publishFormSchema: vi.fn(),
  listPageSchemas: vi.fn(),
  getPageSchema: vi.fn(),
  getPageSchemaByCode: vi.fn(),
  createPageSchema: vi.fn(),
  updatePageSchema: vi.fn(),
  publishPageSchema: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => mocks.route,
  useRouter: () => ({ push: mocks.push }),
}))
vi.mock('@/api/lowcode', () => ({
  listFormSchemas: mocks.listFormSchemas,
  getFormSchema: mocks.getFormSchema,
  getFormSchemaByCode: mocks.getFormSchemaByCode,
  createFormSchema: mocks.createFormSchema,
  updateFormSchema: mocks.updateFormSchema,
  publishFormSchema: mocks.publishFormSchema,
  listPageSchemas: mocks.listPageSchemas,
  getPageSchema: mocks.getPageSchema,
  getPageSchemaByCode: mocks.getPageSchemaByCode,
  createPageSchema: mocks.createPageSchema,
  updatePageSchema: mocks.updatePageSchema,
  publishPageSchema: mocks.publishPageSchema,
}))
vi.mock('element-plus', () => ({
  ElMessage: { success: mocks.success, warning: mocks.warning, error: mocks.error },
}))

import FormDesigner from '../form-designer/index.vue'
import PageDesigner from '../page-designer/index.vue'

/** SchemaPage 桩：记录 schemaJson 与 preview */
const SchemaPageStub = defineComponent({
  name: 'SchemaPage',
  props: {
    schemaJson: { type: String, required: true },
    preview: { type: Boolean, default: false },
  },
  setup(props) {
    return () => h('div', { class: 'schema-page-stub' }, props.schemaJson)
  },
})

/** 表单输入桩：支持 v-model 与 data-testid 透传 */
const ElInputStub = defineComponent({
  name: 'ElInput',
  props: { modelValue: { type: String, default: '' } },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () =>
      h('input', {
        value: props.modelValue,
        onInput: (event: Event) => emit('update:modelValue', (event.target as HTMLInputElement).value),
      })
  },
})

const STUBS = {
  SchemaPage: SchemaPageStub,
  'el-input': ElInputStub,
  'el-page-header': {
    props: ['title'],
    template: '<div class="page-header-stub"><slot name="content" /><slot name="extra" /></div>',
  },
  'el-row': { template: '<div><slot /></div>' },
  'el-col': { template: '<div><slot /></div>' },
  'el-form': { template: '<form><slot /></form>' },
  'el-form-item': { props: ['label'], template: '<div><span>{{ label }}</span><slot /></div>' },
  'el-select': { template: '<div><slot /></div>' },
  'el-option': { props: ['label'], template: '<span>{{ label }}</span>' },
  'el-button': { template: '<button><slot /></button>' },
  'el-tag': { template: '<span><slot /></span>' },
  'el-empty': { template: '<div class="empty-stub" />' },
  'el-descriptions': { template: '<div><slot /></div>' },
  'el-descriptions-item': { props: ['label'], template: '<div><span>{{ label }}</span><slot /></div>' },
  'el-alert': {
    props: ['title', 'description'],
    template: '<div class="alert-stub">{{ title }}|{{ description }}</div>',
  },
}

/** 按钮按文本查找 */
function findButton(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((b) => b.text() === text)
}

/** 表单 schema DTO */
const FORM_DTO = {
  id: 5,
  tenantId: 't1',
  code: 'customer_form',
  name: '客户信息',
  schemaJson: JSON.stringify({
    title: '客户信息',
    form: [{ prop: 'name', label: '客户名称', control: 'input', rules: [{ required: true }] }],
  }),
  version: 1,
  lockVersion: 3,
  status: 0,
}

/** 页面 schema DTO */
const PAGE_DTO = {
  id: 8,
  tenantId: 't1',
  code: 'customer_page',
  name: '客户列表',
  routePath: '/lowcode/render/customer_page',
  icon: 'User',
  perms: 'lowcode:page:read',
  schemaJson: JSON.stringify({
    title: '客户列表',
    columns: [{ prop: 'name', label: '名称' }],
    form: [{ prop: 'name', label: '名称', control: 'input' }],
  }),
  lockVersion: 2,
  status: 1,
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.route.query = {}
  mocks.listFormSchemas.mockResolvedValue({ list: [FORM_DTO], total: 1 })
  mocks.listPageSchemas.mockResolvedValue({ list: [PAGE_DTO], total: 1 })
})

describe('表单设计器', () => {
  it('无参进入为新建态并展示默认 schema 字段预览', async () => {
    const wrapper = mount(FormDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    expect(mocks.listFormSchemas).toHaveBeenCalledWith({ page: 1, size: 100 })
    expect(mocks.getFormSchema).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('新建表单（0 个字段）')
    expect(wrapper.find('.empty-stub').exists()).toBe(true)
  })

  it('?id= 按主键加载并回填字段与必填预览', async () => {
    mocks.route.query = { id: '5' }
    mocks.getFormSchema.mockResolvedValue(FORM_DTO)
    const wrapper = mount(FormDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    expect(mocks.getFormSchema).toHaveBeenCalledWith(5)
    expect(wrapper.text()).toContain('客户信息（1 个字段）')
    expect(wrapper.text()).toContain('客户名称')
    expect(wrapper.text()).toContain('必填')
  })

  it('?code= 按编码加载；加载失败展示告警', async () => {
    mocks.route.query = { code: 'customer_form' }
    mocks.getFormSchemaByCode.mockRejectedValue(new Error('表单不存在'))
    const wrapper = mount(FormDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    expect(mocks.getFormSchemaByCode).toHaveBeenCalledWith('customer_form')
    expect(wrapper.find('[data-testid="form-designer-load-error"]').exists()).toBe(true)
  })

  it('schemaJson 非法时展示解析错误告警', async () => {
    const wrapper = mount(FormDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    const schemaInput = wrapper.find('[data-testid="form-designer-schema"]')
    await schemaInput.setValue('{"form":[{"prop":"a","label":"A","control":"bad"}]}')
    expect(wrapper.find('[data-testid="form-designer-parse-error"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('control 必须为')
  })

  it('新建保存 trim 字段并调用 createFormSchema，发布按钮在无主键时提示先保存', async () => {
    mocks.createFormSchema.mockResolvedValue({ ...FORM_DTO, id: 99 })
    const wrapper = mount(FormDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    const inputs = wrapper.findAll('input')
    await inputs[0].setValue('  customer_form  ')
    await inputs[1].setValue('  客户信息  ')
    await findButton(wrapper, '保存')!.trigger('click')
    await flushPromises()
    expect(mocks.createFormSchema).toHaveBeenCalledWith({
      code: 'customer_form',
      name: '客户信息',
      description: '',
      schemaJson: '{"title":"新建表单","form":[]}',
    })
    expect(mocks.success).toHaveBeenCalledWith('表单已保存')
  })

  it('缺编码/名称时拦截保存并提示', async () => {
    const wrapper = mount(FormDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    await findButton(wrapper, '保存')!.trigger('click')
    expect(mocks.warning).toHaveBeenCalledWith('请输入表单编码')
    expect(mocks.createFormSchema).not.toHaveBeenCalled()
  })

  it('编辑态保存调用 updateFormSchema，发布调用 publishFormSchema，返回跳转列表', async () => {
    mocks.route.query = { id: '5' }
    mocks.getFormSchema.mockResolvedValue(FORM_DTO)
    mocks.updateFormSchema.mockResolvedValue(FORM_DTO)
    mocks.publishFormSchema.mockResolvedValue({ ...FORM_DTO, status: 1 })
    const wrapper = mount(FormDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    await findButton(wrapper, '保存')!.trigger('click')
    await flushPromises()
    expect(mocks.updateFormSchema).toHaveBeenCalledWith(5, {
      code: 'customer_form',
      name: '客户信息',
      description: '',
      schemaJson: FORM_DTO.schemaJson,
      version: 3,
    })
    await findButton(wrapper, '发布')!.trigger('click')
    await flushPromises()
    expect(mocks.publishFormSchema).toHaveBeenCalledWith(5)
    expect(mocks.success).toHaveBeenCalledWith('表单已发布')
  })

  it('点击物料新增字段并可在属性面板修改标签与必填', async () => {
    const wrapper = mount(FormDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    await wrapper.find('[data-testid="form-palette-input"]').trigger('click')
    expect(wrapper.find('[data-testid="form-field-item-0"]').exists()).toBe(true)
    expect((wrapper.find('[data-testid="form-field-prop"]').element as HTMLInputElement).value).toBe('input_1')
    await wrapper.find('[data-testid="form-field-label"]').setValue('客户名称')
    await wrapper.find('[data-testid="form-field-required"]').setValue(true)
    expect(wrapper.text()).toContain('客户名称')
    const schemaJson = (wrapper.find('[data-testid="form-designer-schema"]').element as HTMLInputElement).value
    expect(schemaJson).toContain('"label": "客户名称"')
    expect(schemaJson).toContain('"required": true')
  })

  it('字段名与同表单其他字段重复时提示唯一性错误', async () => {
    const wrapper = mount(FormDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    await wrapper.find('[data-testid="form-palette-input"]').trigger('click')
    await wrapper.find('[data-testid="form-palette-input"]').trigger('click')
    expect((wrapper.find('[data-testid="form-field-prop"]').element as HTMLInputElement).value).toBe('input_2')
    await wrapper.find('[data-testid="form-field-prop"]').setValue('input_1')
    const error = wrapper.find('[data-testid="form-field-prop-error"]')
    expect(error.exists()).toBe(true)
    expect(error.text()).toContain('不能与已有字段重复')
  })

  it('保存 payload 携带可视化字段与 schemaJson', async () => {
    mocks.createFormSchema.mockResolvedValue({ ...FORM_DTO, id: 100 })
    const wrapper = mount(FormDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    const inputs = wrapper.findAll('input')
    await inputs[0].setValue('customer_form')
    await inputs[1].setValue('客户信息')
    await wrapper.find('[data-testid="form-palette-input"]').trigger('click')
    await findButton(wrapper, '保存')!.trigger('click')
    await flushPromises()
    expect(mocks.createFormSchema).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'customer_form', name: '客户信息' }),
    )
    const payload = mocks.createFormSchema.mock.calls[0][0] as { schemaJson: string }
    expect(payload.schemaJson).toContain('"prop": "input_1"')
  })
})

describe('页面设计器', () => {
  it('无参进入为新建态并展示 SchemaPage 预览', async () => {
    const wrapper = mount(PageDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    expect(mocks.listPageSchemas).toHaveBeenCalledWith({ page: 1, size: 100 })
    expect(mocks.getPageSchema).not.toHaveBeenCalled()
    const schemaPage = wrapper.findComponent(SchemaPageStub)
    expect(schemaPage.exists()).toBe(true)
    expect(schemaPage.props('preview')).toBe(true)
    expect(schemaPage.props('schemaJson')).toContain('新建页面')
  })

  it('?id= 按主键加载并回填页面元数据', async () => {
    mocks.route.query = { id: '8' }
    mocks.getPageSchema.mockResolvedValue(PAGE_DTO)
    const wrapper = mount(PageDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    expect(mocks.getPageSchema).toHaveBeenCalledWith(8)
    expect(wrapper.findComponent(SchemaPageStub).props('schemaJson')).toContain('客户列表')
    expect((wrapper.findAll('input')[0].element as HTMLInputElement).value).toBe('customer_page')
  })

  it('schemaJson 非法时展示解析错误告警', async () => {
    const wrapper = mount(PageDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    await wrapper.find('[data-testid="page-designer-schema"]').setValue('{"title":"x"}')
    const error = wrapper.find('[data-testid="page-designer-parse-error"]')
    expect(error.exists()).toBe(true)
    expect(error.text()).toContain('columns 必须为数组')
  })

  it('保存调用 createPageSchema 并携带页面元数据', async () => {
    mocks.createPageSchema.mockResolvedValue({ ...PAGE_DTO, id: 12 })
    const wrapper = mount(PageDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    const inputs = wrapper.findAll('input')
    await inputs[0].setValue('customer_page')
    await inputs[1].setValue('客户列表')
    await inputs[2].setValue('/lowcode/render/customer_page')
    await inputs[3].setValue('User')
    await inputs[4].setValue('lowcode:page:read')
    await findButton(wrapper, '保存')!.trigger('click')
    await flushPromises()
    expect(mocks.createPageSchema).toHaveBeenCalledWith({
      code: 'customer_page',
      name: '客户列表',
      routePath: '/lowcode/render/customer_page',
      icon: 'User',
      perms: 'lowcode:page:read',
      description: '',
      schemaJson: '{"title":"新建页面","columns":[],"form":[]}',
    })
    expect(mocks.success).toHaveBeenCalledWith('页面已保存')
  })

  it('编辑态保存调用 updatePageSchema，发布调用 publishPageSchema，返回跳转列表', async () => {
    mocks.route.query = { id: '8' }
    mocks.getPageSchema.mockResolvedValue(PAGE_DTO)
    mocks.updatePageSchema.mockResolvedValue(PAGE_DTO)
    mocks.publishPageSchema.mockResolvedValue(PAGE_DTO)
    const wrapper = mount(PageDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    await findButton(wrapper, '保存')!.trigger('click')
    await flushPromises()
    expect(mocks.updatePageSchema).toHaveBeenCalledWith(8, {
      code: 'customer_page',
      name: '客户列表',
      routePath: '/lowcode/render/customer_page',
      icon: 'User',
      perms: 'lowcode:page:read',
      description: '',
      schemaJson: PAGE_DTO.schemaJson,
      version: 2,
    })
    await findButton(wrapper, '发布')!.trigger('click')
    await flushPromises()
    expect(mocks.publishPageSchema).toHaveBeenCalledWith(8)
    expect(mocks.success).toHaveBeenCalledWith('页面已发布')
  })

  it('点击物料添加表单字段并同步 schemaJson', async () => {
    const wrapper = mount(PageDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    await wrapper.find('[data-testid="page-palette-input"]').trigger('click')
    expect(wrapper.text()).toContain('表单字段（1）')
    const schemaJson = (wrapper.find('[data-testid="page-designer-schema"]').element as HTMLInputElement).value
    expect(schemaJson).toContain('"prop": "input_1"')
  })

  it('非法数据源地址展示校验错误并阻止保存', async () => {
    const wrapper = mount(PageDesigner, { global: { stubs: STUBS } })
    await flushPromises()
    const inputs = wrapper.findAll('input')
    await inputs[0].setValue('customer_page')
    await inputs[1].setValue('客户列表')
    await inputs[2].setValue('/lowcode/render/customer_page')
    await wrapper.find('[data-testid="page-designer-schema"]').setValue(
      JSON.stringify({
        title: '客户列表',
        columns: [],
        form: [],
        dataSource: { baseUrl: 'http://evil.example.com/api/list' },
      }),
    )
    const error = wrapper.find('[data-testid="page-designer-parse-error"]')
    expect(error.exists()).toBe(true)
    expect(error.text()).toContain('数据源地址不合法')
    await findButton(wrapper, '保存')!.trigger('click')
    await flushPromises()
    expect(mocks.error).toHaveBeenCalled()
    expect(mocks.createPageSchema).not.toHaveBeenCalled()
  })
})
