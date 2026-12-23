/**
 * data/document 迁移等价性测试（FE-034 W4 · data 域）
 * ------------------------------------------------------------------
 * 该页是「标准 CRUD + 混合扩展」：schema 表达列表/搜索/表单，页面保留
 * 详情弹窗与类型显示名转换。
 *
 * 断言重点（都是迁移时容易静默出错的点）：
 *   1. 三态状态（0草稿/1正常/2归档）映射完整 —— 少一态就会渲染成原始数字
 *   2. 「下载」按钮按 `row.fileUrl` 行级显示 —— 用 visibleWhen 纯函数表达
 *   3. `toggleStatus` 用自定义键名 —— 内置 `toggle` 只做布尔翻转，
 *      而本页是 0/1/2 三态中的「正常↔归档」
 *   4. 权限码与迁移前一致（create/edit/delete 三个）
 *   5. page/size 口径换算
 */
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const listDocuments = vi.fn()
const updateDocumentStatus = vi.fn()
const getDocumentDetail = vi.fn()
const confirmMsg = vi.fn()

vi.mock('@/api/document', () => ({
  listDocuments: (...a: unknown[]) => listDocuments(...a),
  createDocument: () => Promise.resolve(),
  updateDocument: () => Promise.resolve(),
  deleteDocument: () => Promise.resolve(),
  getDocumentDetail: (...a: unknown[]) => getDocumentDetail(...a),
  downloadDocument: () => Promise.resolve(),
  updateDocumentStatus: (...a: unknown[]) => updateDocumentStatus(...a),
}))

vi.mock('element-plus/es/components/message-box/index.mjs', () => ({
  ElMessageBox: { confirm: (...a: unknown[]) => confirmMsg(...a) },
}))
vi.mock('element-plus/es/components/message/index.mjs', () => ({
  ElMessage: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}))

import DocumentPage from '@/views/data/document/index.vue'
import ProTable from '@/components/pro/ProTable.vue'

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
  'el-dialog': { template: '<div><slot /></div>' },
  'el-descriptions': { template: '<div><slot /></div>' },
  'el-descriptions-item': { template: '<div><slot /></div>' },
}

interface RowActionShape {
  key: string
  permission?: string
  labelOn?: string
  labelOff?: string
  visibleWhen?: unknown
}

function schemaOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.findComponent({ name: 'ProPage' }).props('schema') as {
    columns: { prop: string; label: string; format?: string; slot?: string }[]
    search?: { prop: string }[]
    form: { prop: string; rules?: { required?: boolean }[]; defaultValue?: unknown }[]
    rowActions: RowActionShape[]
    statusMap?: { value: number; label: string }[]
    api: {
      page: (p: Record<string, unknown>) => Promise<unknown>
      toggleStatus?: (id: unknown, on: boolean) => Promise<unknown>
    }
    mapPageParams?: (b: Record<string, unknown>) => Record<string, unknown>
    loadDetail?: (id: string | number) => Promise<unknown>
  }
}

beforeEach(() => {
  listDocuments.mockReset().mockResolvedValue({ list: [], total: 0 })
})

describe('data/document 迁移后', () => {
  it('列顺序与迁移前一致', () => {
    const s = schemaOf(mount(DocumentPage, { global: { stubs: STUBS } }))
    expect(s.columns.map((c) => c.prop)).toEqual([
      'id',
      'title',
      'docType',
      'category',
      'authorName',
      'status',
      'viewCount',
      'createTime',
    ])
  })

  it('类型列走 slot（编码需转中文）', () => {
    const s = schemaOf(mount(DocumentPage, { global: { stubs: STUBS } }))
    expect(s.columns.find((c) => c.prop === 'docType')?.slot).toBe('docType')
  })

  it('状态映射覆盖全部三态（0草稿/1正常/2归档）', () => {
    const s = schemaOf(mount(DocumentPage, { global: { stubs: STUBS } }))
    expect(s.columns.find((c) => c.prop === 'status')?.format).toBe('status')
    expect((s.statusMap ?? []).map((e) => e.value).sort()).toEqual([0, 1, 2])
    expect((s.statusMap ?? []).map((e) => e.label)).toEqual(expect.arrayContaining(['草稿', '正常', '归档']))
  })

  it('四个筛选项齐全（keyword/docType/category/status）', () => {
    const s = schemaOf(mount(DocumentPage, { global: { stubs: STUBS } }))
    expect(s.search?.map((f) => f.prop)).toEqual(['keyword', 'docType', 'category', 'status'])
  })

  it('必填校验保留（标题/文档类型/状态）', () => {
    const s = schemaOf(mount(DocumentPage, { global: { stubs: STUBS } }))
    for (const prop of ['title', 'docType', 'status']) {
      const field = s.form.find((f) => f.prop === prop)
      expect(
        field?.rules?.some((r) => r.required),
        `${prop} 应为必填`,
      ).toBe(true)
    }
  })

  it('下载按钮按 row.fileUrl 行级显示（visibleWhen 纯函数）', () => {
    const s = schemaOf(mount(DocumentPage, { global: { stubs: STUBS } }))
    const download = s.rowActions.find((a) => a.key === 'download')
    expect(download).toBeTruthy()
    expect(typeof download?.visibleWhen).toBe('function')
    const fn = download?.visibleWhen as (row: Record<string, unknown>) => boolean
    expect(fn({ fileUrl: 'https://x/y.pdf' })).toBe(true)
    expect(fn({ fileUrl: '' })).toBe(false)
    expect(fn({})).toBe(false)
  })

  it('toggleStatus 用自定义键名，避开渲染器内置的布尔翻转 toggle', () => {
    const s = schemaOf(mount(DocumentPage, { global: { stubs: STUBS } }))
    const keys = s.rowActions.map((a) => a.key)
    expect(keys).toContain('toggleStatus')
    expect(keys).not.toContain('toggle')
    const toggle = s.rowActions.find((a) => a.key === 'toggleStatus')
    expect(toggle?.labelOn).toBe('归档')
    expect(toggle?.labelOff).toBe('启用')
  })

  it('行操作顺序与迁移前一致（查看/下载/归档启用/编辑/删除）', () => {
    const s = schemaOf(mount(DocumentPage, { global: { stubs: STUBS } }))
    expect(s.rowActions.map((a) => a.key)).toEqual(['view', 'download', 'toggleStatus', 'edit', 'delete'])
  })

  it('编辑与删除带权限码，查看/下载/归档不带（与迁移前一致）', () => {
    const s = schemaOf(mount(DocumentPage, { global: { stubs: STUBS } }))
    expect(s.rowActions.find((a) => a.key === 'edit')?.permission).toBe('data:document:edit')
    expect(s.rowActions.find((a) => a.key === 'delete')?.permission).toBe('data:document:delete')
    expect(s.rowActions.find((a) => a.key === 'view')?.permission).toBeUndefined()
    expect(s.rowActions.find((a) => a.key === 'download')?.permission).toBeUndefined()
  })

  it('挂载按 page/size 拉取，status=0（草稿）不被吞掉', async () => {
    const wrapper = mount(DocumentPage, { global: { stubs: STUBS } })
    await flushPromises()
    const first = listDocuments.mock.calls[0][0] as Record<string, unknown>
    expect(first.page).toBe(1)
    expect(first.size).toBe(20)
    expect(first).not.toHaveProperty('pageNum')

    const s = schemaOf(wrapper)
    listDocuments.mockClear()
    await s.api.page({ page: 1, size: 20, status: 0 })
    const arg = listDocuments.mock.calls[0][0] as Record<string, unknown>
    expect(arg.status).toBe(0)
  })

  it('toggleStatus：归档/启用行操作真实调用 updateDocumentStatus（1↔2，草稿→1）', async () => {
    updateDocumentStatus.mockReset()
    updateDocumentStatus.mockResolvedValue(undefined)
    confirmMsg.mockReset()
    confirmMsg.mockResolvedValue(undefined)
    const wrapper = mount(DocumentPage, { global: { stubs: STUBS } })
    await flushPromises()

    // 通过 ProPage 发出的 row-action 事件触发页面 onRowAction
    const proPage = wrapper.findComponent({ name: 'ProPage' })
    proPage.vm.$emit('row-action', 'toggleStatus', { id: 'doc-1', title: 'T', status: 1 })
    await flushPromises()
    expect(confirmMsg).toHaveBeenCalledTimes(1)
    expect(updateDocumentStatus).toHaveBeenCalledWith('doc-1', 2)

    updateDocumentStatus.mockClear()
    proPage.vm.$emit('row-action', 'toggleStatus', { id: 'doc-2', title: 'T', status: 2 })
    await flushPromises()
    expect(updateDocumentStatus).toHaveBeenCalledWith('doc-2', 1)

    updateDocumentStatus.mockClear()
    proPage.vm.$emit('row-action', 'toggleStatus', { id: 'doc-3', title: 'T', status: 0 })
    await flushPromises()
    expect(updateDocumentStatus).toHaveBeenCalledWith('doc-3', 1)
  })

  it('编辑表单含 tags 字段且状态默认值为 1（正常）', () => {
    const s = schemaOf(mount(DocumentPage, { global: { stubs: STUBS } }))
    expect(s.form.map((f) => f.prop)).toContain('tags')
    const statusField = s.form.find((f) => f.prop === 'status')
    expect(statusField?.defaultValue).toBe(1)
  })

  it('loadDetail 用详情接口回填编辑表单（列表行缺字段时不丢内容）', async () => {
    getDocumentDetail.mockReset()
    getDocumentDetail.mockResolvedValue({ id: 'doc-1', title: 'T', content: 'DETAIL-CONTENT', tags: ['x'] })
    const wrapper = mount(DocumentPage, { global: { stubs: STUBS } })
    await flushPromises()
    const s = schemaOf(wrapper)
    expect(typeof s.loadDetail).toBe('function')
    const detail = await s.loadDetail!('doc-1')
    expect(getDocumentDetail).toHaveBeenCalledWith('doc-1')
    expect((detail as { content?: string }).content).toBe('DETAIL-CONTENT')
  })
})

describe('ProTable visibleWhen 纯函数支持', () => {
  it('函数形态的 visibleWhen 按行数据过滤', () => {
    const wrapper = mount(ProTable, {
      props: {
        columns: [{ prop: 'title', label: '标题' }],
        rowActions: [
          { key: 'always', label: '总是' },
          { key: 'cond', label: '有条件', visibleWhen: (row) => Boolean(row.fileUrl) },
        ],
        rows: [],
        loading: false,
        statusProp: 'status',
        statusOnValue: 1,
      },
      global: { stubs: { 'el-table': true, 'el-table-column': true } },
    })
    const vm = wrapper.vm as unknown as {
      actionsForRow: (row: Record<string, unknown>) => { key: string }[]
    }
    expect(vm.actionsForRow({ status: 1, fileUrl: 'x' }).map((a) => a.key)).toEqual(['always', 'cond'])
    expect(vm.actionsForRow({ status: 1 }).map((a) => a.key)).toEqual(['always'])
  })
})
