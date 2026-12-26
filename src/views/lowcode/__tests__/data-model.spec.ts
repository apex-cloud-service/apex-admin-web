/**
 * 数据模型设计器页面测试
 * ------------------------------------------------------------------
 * 覆盖：列表加载（records/list 兼容）、新建/编辑保存（lockVersion → version）、
 * 发布、删除确认、DDL 预览（MySQL/PostgreSQL）、导出 JSON 预览与复制。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  listLowcodeDataModels: vi.fn(),
  createLowcodeDataModel: vi.fn(),
  getLowcodeDataModel: vi.fn(),
  updateLowcodeDataModel: vi.fn(),
  deleteLowcodeDataModel: vi.fn(),
  publishLowcodeDataModel: vi.fn(),
  previewLowcodeDataModelDdl: vi.fn(),
  exportLowcodeDataModels: vi.fn(),
  listLowcodeAppTemplates: vi.fn(),
  instantiateLowcodeAppTemplate: vi.fn(),
  showError: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
  confirm: vi.fn().mockResolvedValue('confirm'),
  writeText: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/api/lowcode', () => ({
  LOWCODE_DATA_MODEL_FIELD_TYPES: [
    'string',
    'text',
    'number',
    'decimal',
    'boolean',
    'date',
    'datetime',
    'json',
    'enum',
  ],
  LOWCODE_DATA_MODEL_RELATION_TYPES: ['many-to-one', 'one-to-many'],
  listLowcodeDataModels: mocks.listLowcodeDataModels,
  createLowcodeDataModel: mocks.createLowcodeDataModel,
  getLowcodeDataModel: mocks.getLowcodeDataModel,
  updateLowcodeDataModel: mocks.updateLowcodeDataModel,
  deleteLowcodeDataModel: mocks.deleteLowcodeDataModel,
  publishLowcodeDataModel: mocks.publishLowcodeDataModel,
  previewLowcodeDataModelDdl: mocks.previewLowcodeDataModelDdl,
  exportLowcodeDataModels: mocks.exportLowcodeDataModels,
  listLowcodeAppTemplates: mocks.listLowcodeAppTemplates,
  instantiateLowcodeAppTemplate: mocks.instantiateLowcodeAppTemplate,
}))
vi.mock('@/utils/request', () => ({ showError: mocks.showError }))
vi.mock('element-plus', () => ({
  ElMessage: { success: mocks.success, warning: mocks.warning, error: vi.fn() },
  ElMessageBox: { confirm: mocks.confirm },
}))

import DataModelPage from '../data-model/index.vue'

/** 数据模型页面依赖的轻量桩 */
const STUBS = {
  'el-card': { template: '<div><slot /></div>' },
  'el-table': true,
  'el-table-column': true,
  'el-tag': { template: '<span><slot /></span>' },
  'el-dialog': { template: '<div class="dialog-stub"><slot /><slot name="footer" /></div>' },
  'el-form': { template: '<form><slot /></form>' },
  'el-form-item': { template: '<div><slot /></div>' },
  'el-row': { template: '<div><slot /></div>' },
  'el-col': { template: '<div><slot /></div>' },
  'el-input': {
    props: ['modelValue', 'type', 'rows', 'readonly', 'placeholder'],
    emits: ['update:modelValue'],
    template:
      '<textarea v-if="type === \'textarea\'" class="el-textarea-stub" :value="modelValue" :readonly="readonly" /><input v-else class="el-input-stub" :value="modelValue" />',
  },
  'el-select': { template: '<select><slot /></select>' },
  'el-option': { template: '<option />' },
  'el-checkbox': { template: '<input type="checkbox" />' },
  'el-button': { template: '<button><slot /></button>' },
  Pagination: { template: '<div class="pagination-stub" />' },
}

/** 挂载页面并等待首屏列表加载 */
async function mountPage() {
  const wrapper = mount(DataModelPage, {
    global: { stubs: STUBS, directives: { loading: {} } },
  })
  await flushPromises()
  return wrapper
}

/** 列表样例数据 */
const ROW = {
  id: 1,
  code: 'customer',
  name: '客户',
  physicalTable: 'lc_customer',
  status: 0,
  version: 1,
  lockVersion: 3,
  fields: [{ fieldCode: 'name', label: '姓名', type: 'string' as const }],
  relations: [],
}

beforeEach(() => {
  vi.clearAllMocks()
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: mocks.writeText },
    configurable: true,
  })
  mocks.listLowcodeDataModels.mockResolvedValue({ records: [ROW], total: 1 })
  mocks.createLowcodeDataModel.mockResolvedValue({ ...ROW, id: 2 })
  mocks.getLowcodeDataModel.mockResolvedValue({ ...ROW, lockVersion: 5 })
  mocks.updateLowcodeDataModel.mockResolvedValue({ ...ROW, version: 2 })
  mocks.deleteLowcodeDataModel.mockResolvedValue(undefined)
  mocks.publishLowcodeDataModel.mockResolvedValue({ ...ROW, status: 1 })
  mocks.previewLowcodeDataModelDdl.mockResolvedValue({
    mysql: 'CREATE TABLE `lc_customer` (...)',
    postgresql: 'CREATE TABLE "lc_customer" (...)',
  })
  mocks.exportLowcodeDataModels.mockResolvedValue({ models: [ROW] })
  mocks.confirm.mockResolvedValue('confirm')
})

describe('数据模型列表', () => {
  it('首屏加载 records 口径分页数据并兼容 list 口径', async () => {
    const wrapper = await mountPage()
    expect(mocks.listLowcodeDataModels).toHaveBeenCalledWith({ keyword: undefined, pageNum: 1, pageSize: 10 })
    const vm = wrapper.vm as unknown as { list: unknown[]; total: number }
    expect(vm.list).toHaveLength(1)
    expect(vm.total).toBe(1)

    mocks.listLowcodeDataModels.mockResolvedValueOnce({ list: [ROW, { ...ROW, id: 2 }], total: 2 })
    const second = await mountPage()
    expect((second.vm as unknown as { list: unknown[] }).list).toHaveLength(2)
  })

  it('关键字查询回到第一页并带上 keyword', async () => {
    const wrapper = await mountPage()
    const vm = wrapper.vm as unknown as { query: { keyword: string; pageNum: number }; onSearch: () => void }
    vm.query.keyword = 'cust'
    vm.onSearch()
    await flushPromises()
    expect(mocks.listLowcodeDataModels).toHaveBeenLastCalledWith({ keyword: 'cust', pageNum: 1, pageSize: 10 })
  })
})

describe('数据模型新建与编辑', () => {
  it('新建保存调用创建接口并提交字段/关系', async () => {
    const wrapper = await mountPage()
    const vm = wrapper.vm as unknown as {
      openCreate: () => void
      addField: () => void
      addRelation: () => void
      onSave: () => Promise<void>
      form: {
        code: string
        name: string
        physicalTable: string
        fields: Array<Record<string, unknown>>
        relations: Array<Record<string, unknown>>
      }
      dialog: { visible: boolean; isEdit: boolean }
    }
    vm.openCreate()
    expect(vm.dialog.visible).toBe(true)
    expect(vm.dialog.isEdit).toBe(false)
    vm.form.code = 'order'
    vm.form.name = '订单'
    vm.form.physicalTable = 'lc_order'
    vm.addField()
    vm.form.fields[0].fieldCode = 'order_no'
    vm.form.fields[0].label = '订单号'
    vm.form.fields[0].type = 'string'
    vm.form.fields[0].length = 64
    vm.form.fields[0].indexed = true
    vm.addRelation()
    vm.form.relations[0].fieldCode = 'customer_id'
    vm.form.relations[0].targetModelCode = 'customer'
    vm.form.relations[0].relationType = 'many-to-one'
    vm.form.relations[0].targetTable = 'lc_customer'
    vm.form.relations[0].targetDisplayField = 'name'
    await vm.onSave()
    await flushPromises()

    expect(mocks.createLowcodeDataModel).toHaveBeenCalledWith({
      code: 'order',
      name: '订单',
      physicalTable: 'lc_order',
      description: undefined,
      fields: [
        {
          fieldCode: 'order_no',
          label: '订单号',
          type: 'string',
          length: 64,
          precision: undefined,
          nullable: true,
          defaultValue: undefined,
          enumOptions: [],
          indexed: true,
          sort: 0,
        },
      ],
      relations: [
        {
          fieldCode: 'customer_id',
          targetModelCode: 'customer',
          relationType: 'many-to-one',
          targetTable: 'lc_customer',
          targetDisplayField: 'name',
        },
      ],
    })
    expect(mocks.success).toHaveBeenCalledWith('数据模型已创建')
    expect(vm.dialog.visible).toBe(false)
  })

  it('编辑先拉取详情，保存时回传 lockVersion 作为 version', async () => {
    const wrapper = await mountPage()
    const vm = wrapper.vm as unknown as {
      openEdit: (row: Record<string, unknown>) => Promise<void>
      onSave: () => Promise<void>
      form: { id?: number; name: string; lockVersion?: number; fields: Array<Record<string, unknown>> }
      dialog: { isEdit: boolean }
    }
    await vm.openEdit(ROW)
    expect(mocks.getLowcodeDataModel).toHaveBeenCalledWith(1)
    expect(vm.dialog.isEdit).toBe(true)
    expect(vm.form.lockVersion).toBe(5)
    vm.form.name = '客户档案'
    await vm.onSave()
    await flushPromises()

    expect(mocks.updateLowcodeDataModel).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ code: 'customer', name: '客户档案', version: 5 }),
    )
    expect(mocks.createLowcodeDataModel).not.toHaveBeenCalled()
    expect(mocks.success).toHaveBeenCalledWith('数据模型已更新')
  })

  it('缺少模型编码/名称或字段编码为空时提示且不调用接口', async () => {
    const wrapper = await mountPage()
    const vm = wrapper.vm as unknown as {
      openCreate: () => void
      addField: () => void
      onSave: () => Promise<void>
      form: { code: string; name: string; fields: Array<Record<string, unknown>> }
    }
    vm.openCreate()
    await vm.onSave()
    expect(mocks.warning).toHaveBeenCalledWith('请输入模型编码')

    vm.form.code = 'order'
    await vm.onSave()
    expect(mocks.warning).toHaveBeenCalledWith('请输入模型名称')

    vm.form.name = '订单'
    vm.addField()
    await vm.onSave()
    expect(mocks.warning).toHaveBeenCalledWith('字段编码不能为空')
    expect(mocks.createLowcodeDataModel).not.toHaveBeenCalled()
  })
})

describe('数据模型动作', () => {
  it('发布调用发布接口并刷新列表', async () => {
    const wrapper = await mountPage()
    const vm = wrapper.vm as unknown as { onPublish: (row: typeof ROW) => Promise<void> }
    await vm.onPublish(ROW)
    await flushPromises()
    expect(mocks.publishLowcodeDataModel).toHaveBeenCalledWith(1)
    expect(mocks.success).toHaveBeenCalledWith('数据模型已发布')
    expect(mocks.listLowcodeDataModels).toHaveBeenCalledTimes(2)
  })

  it('删除确认后调用删除接口；取消确认不调用', async () => {
    const wrapper = await mountPage()
    const vm = wrapper.vm as unknown as { onDelete: (row: typeof ROW) => Promise<void> }

    mocks.confirm.mockRejectedValueOnce(new Error('cancel'))
    await vm.onDelete(ROW)
    expect(mocks.deleteLowcodeDataModel).not.toHaveBeenCalled()

    await vm.onDelete(ROW)
    await flushPromises()
    expect(mocks.deleteLowcodeDataModel).toHaveBeenCalledWith(1)
    expect(mocks.success).toHaveBeenCalledWith('数据模型已删除')
  })

  it('DDL 预览拉取 MySQL/PostgreSQL 脚本并打开弹窗', async () => {
    const wrapper = await mountPage()
    const vm = wrapper.vm as unknown as {
      onPreviewDdl: (row: typeof ROW) => Promise<void>
      ddlDialog: { visible: boolean }
      ddl: { mysql: string; postgresql: string }
    }
    await vm.onPreviewDdl(ROW)
    await flushPromises()
    expect(mocks.previewLowcodeDataModelDdl).toHaveBeenCalledWith(1)
    expect(vm.ddlDialog.visible).toBe(true)
    expect(vm.ddl.mysql).toContain('CREATE TABLE `lc_customer`')
    expect(vm.ddl.postgresql).toContain('CREATE TABLE "lc_customer"')
    expect(wrapper.find('[data-testid="data-model-ddl-mysql"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="data-model-ddl-postgresql"]').exists()).toBe(true)
  })

  it('导出 JSON 打开预览弹窗并支持复制', async () => {
    const wrapper = await mountPage()
    const vm = wrapper.vm as unknown as {
      onExport: () => Promise<void>
      onCopyExport: () => Promise<void>
      exportDialog: { visible: boolean }
      exportJson: string
    }
    await vm.onExport()
    await flushPromises()
    expect(mocks.exportLowcodeDataModels).toHaveBeenCalled()
    expect(vm.exportDialog.visible).toBe(true)
    expect(JSON.parse(vm.exportJson)).toEqual({ models: [ROW] })

    await vm.onCopyExport()
    expect(mocks.writeText).toHaveBeenCalledWith(vm.exportJson)
    expect(mocks.success).toHaveBeenCalledWith('已复制到剪贴板')
  })

  it('应用模板弹窗加载模板并支持一键实例化后刷新列表', async () => {
    mocks.listLowcodeAppTemplates.mockResolvedValue([
      { key: 'customer-app', name: '客户管理应用', type: 'APP', description: '客户资产包' },
    ])
    mocks.instantiateLowcodeAppTemplate.mockResolvedValue({
      templateKey: 'customer-app',
      models: [ROW],
      forms: [{ code: 'customer_form' }],
      pages: [{ code: 'customer_page' }],
    })
    const wrapper = await mountPage()
    const vm = wrapper.vm as unknown as {
      openAppTemplates: () => Promise<void>
      onInstantiateAppTemplate: () => Promise<void>
      appTemplateDialog: {
        visible: boolean
        selectedKey: string
        templates: Array<{ key: string }>
      }
    }
    await vm.openAppTemplates()
    await flushPromises()
    expect(mocks.listLowcodeAppTemplates).toHaveBeenCalled()
    expect(vm.appTemplateDialog.visible).toBe(true)
    expect(vm.appTemplateDialog.templates).toHaveLength(1)
    vm.appTemplateDialog.selectedKey = 'customer-app'
    mocks.listLowcodeDataModels.mockClear()
    await vm.onInstantiateAppTemplate()
    await flushPromises()
    expect(mocks.instantiateLowcodeAppTemplate).toHaveBeenCalledWith('customer-app')
    expect(mocks.success).toHaveBeenCalledWith('已实例化模板：模型 1 个、表单 1 个、页面 1 个')
    expect(vm.appTemplateDialog.visible).toBe(false)
    expect(mocks.listLowcodeDataModels).toHaveBeenCalled()
  })

  it('接口异常时走 showError 且不抛未捕获异常', async () => {
    mocks.listLowcodeDataModels.mockRejectedValueOnce(new Error('network'))
    const wrapper = await mountPage()
    expect(mocks.showError).toHaveBeenCalled()
    expect((wrapper.vm as unknown as { list: unknown[] }).list).toEqual([])
  })
})
