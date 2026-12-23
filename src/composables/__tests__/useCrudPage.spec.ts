/**
 * useCrudPage 单元测试
 * ------------------------------------------------------------------
 * 覆盖标准列表页的核心流程：加载（全量/分页）、搜索重置、新增/编辑/提交、
 * 删除确认（含用户取消）、启停切换、错误提示透传。
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useCrudPage } from '../useCrudPage'
import type { PageSchema } from '@/components/pro/schema'

interface Row {
  id: number
  name: string
  status: number
}

interface Payload {
  name: string
}

/** 构造最小 schema，可按用例覆盖 api */
function makeSchema(overrides: Partial<PageSchema<Row, Payload>> = {}): PageSchema<Row, Payload> {
  return {
    key: 'test-page',
    title: '测试',
    columns: [{ prop: 'name', label: '名称' }],
    form: [{ prop: 'name', label: '名称', control: 'input', rules: [{ required: true, message: '必填' }] }],
    api: {
      list: vi.fn().mockResolvedValue([{ id: 1, name: 'a', status: 1 }]),
      create: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
      remove: vi.fn().mockResolvedValue({}),
      toggleStatus: vi.fn().mockResolvedValue({}),
    },
    ...overrides,
  }
}

vi.mock('@/utils/request', () => ({
  showError: vi.fn(),
}))

// ElMessage 在 happy-dom 下渲染需要完整 DOM/ResizeObserver 支持，
// 单测只关心「是否调用了提示」与「调用参数」，故直接 mock 为可断言的桩。
vi.mock('element-plus/es/components/message/index.mjs', () => ({
  ElMessage: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}))
vi.mock('element-plus/es/components/message-box/index.mjs', () => ({
  ElMessageBox: { confirm: vi.fn() },
}))

describe('useCrudPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('全量模式：fetchList 回填 list 与 total', async () => {
    const schema = makeSchema()
    const page = useCrudPage(schema)
    await page.fetchList()
    expect(page.list.value).toEqual([{ id: 1, name: 'a', status: 1 }])
    expect(page.total.value).toBe(1)
    expect(page.loading.value).toBe(false)
    expect(page.isPaginated.value).toBe(false)
  })

  it('分页模式：按 pageNum/pageSize 请求并回填 total', async () => {
    const pageFn = vi.fn().mockResolvedValue({ list: [{ id: 2, name: 'b', status: 0 }], total: 42 })
    const schema = makeSchema({ paginated: true, api: { page: pageFn } })
    const page = useCrudPage(schema)
    await page.fetchList()
    expect(pageFn).toHaveBeenCalledWith(expect.objectContaining({ pageNum: 1, pageSize: 20 }))
    expect(page.total.value).toBe(42)
    expect(page.isPaginated.value).toBe(true)
  })

  it('搜索重置页码到 1，重置清空搜索条件', async () => {
    const pageFn = vi.fn().mockResolvedValue({ list: [], total: 0 })
    const schema = makeSchema({
      paginated: true,
      search: [{ prop: 'name', label: '名称', control: 'input' }],
      api: { page: pageFn },
    })
    const page = useCrudPage(schema)
    page.pageNum.value = 3
    page.searchForm.name = 'x'
    await page.handleSearch()
    expect(page.pageNum.value).toBe(1)
    await page.handleReset()
    expect(page.searchForm.name).toBeUndefined()
  })

  it('openCreate 用空白表单打开；openEdit 回填行数据', () => {
    const page = useCrudPage(makeSchema())
    page.openCreate()
    expect(page.dialog.visible).toBe(true)
    expect(page.dialog.isEdit).toBe(false)
    expect(page.form.name).toBe('')

    page.openEdit({ id: 7, name: 'row7', status: 1 })
    expect(page.dialog.isEdit).toBe(true)
    expect(page.dialog.id).toBe(7)
    expect(page.form.name).toBe('row7')
  })

  it('提交时校验失败不调用 API', async () => {
    const schema = makeSchema()
    const page = useCrudPage(schema)
    // 模拟 el-form 校验失败
    page.formRef.value = { validate: vi.fn().mockRejectedValue(new Error('invalid')) } as never
    await page.submit()
    expect(schema.api.create).not.toHaveBeenCalled()
    expect(page.saving.value).toBe(false)
  })

  it('提交成功：新增调用 create、编辑调用 update，并刷新列表', async () => {
    const schema = makeSchema()
    const page = useCrudPage(schema)
    page.formRef.value = { validate: vi.fn().mockResolvedValue(true) } as never

    page.openCreate()
    page.form.name = 'new'
    await page.submit()
    expect(schema.api.create).toHaveBeenCalledWith(expect.objectContaining({ name: 'new' }))

    page.openEdit({ id: 9, name: 'old', status: 1 })
    await page.submit()
    expect(schema.api.update).toHaveBeenCalledWith(9, expect.objectContaining({ name: 'old' }))
    // 两次提交各触发一次刷新
    expect(schema.api.list).toHaveBeenCalledTimes(2)
  })

  it('删除前有确认；用户取消则不调用 remove', async () => {
    const { ElMessageBox } = await import('element-plus/es/components/message-box/index.mjs')
    const confirmSpy = vi.spyOn(ElMessageBox, 'confirm').mockRejectedValue('cancel' as never)

    const schema = makeSchema()
    const page = useCrudPage(schema)
    await page.remove({ id: 1, name: 'a', status: 1 })
    expect(confirmSpy).toHaveBeenCalled()
    expect(schema.api.remove).not.toHaveBeenCalled()
    confirmSpy.mockRestore()
  })

  it('删除确认后调用 remove 并刷新', async () => {
    const { ElMessageBox } = await import('element-plus/es/components/message-box/index.mjs')
    const confirmSpy = vi.spyOn(ElMessageBox, 'confirm').mockResolvedValue('confirm' as never)

    const schema = makeSchema()
    const page = useCrudPage(schema)
    await page.remove({ id: 1, name: 'a', status: 1 })
    expect(schema.api.remove).toHaveBeenCalledWith(1)
    expect(schema.api.list).toHaveBeenCalled()
    confirmSpy.mockRestore()
  })

  it('启停切换：status===onValue 时传 false，否则传 true', async () => {
    const schema = makeSchema()
    const page = useCrudPage(schema)
    await page.toggleStatus({ id: 1, name: 'a', status: 1 })
    expect(schema.api.toggleStatus).toHaveBeenCalledWith(1, false)
    await page.toggleStatus({ id: 2, name: 'b', status: 0 })
    expect(schema.api.toggleStatus).toHaveBeenCalledWith(2, true)
  })

  it('加载失败时 loading 复位并走 showError', async () => {
    const { showError } = await import('@/utils/request')
    const schema = makeSchema({ api: { list: vi.fn().mockRejectedValue(new Error('boom')) } })
    const page = useCrudPage(schema)
    await page.fetchList()
    expect(page.loading.value).toBe(false)
    expect(showError).toHaveBeenCalled()
  })

  it('formRules 由 schema.rules 转换为 Element Plus FormRules', () => {
    const schema = makeSchema()
    const page = useCrudPage(schema)
    const rules = page.formRules.value as Record<string, Array<Record<string, unknown>>>
    expect(rules.name).toHaveLength(1)
    expect(rules.name[0]).toMatchObject({ required: true, message: '必填', trigger: 'blur' })
  })

  it('blankForm 优先使用 field.defaultValue（select/switch 默认值不退化）', () => {
    const page = useCrudPage(
      makeSchema({
        form: [
          {
            prop: 'status',
            label: '状态',
            control: 'select',
            options: [
              { value: 0, label: '草稿' },
              { value: 1, label: '正常' },
            ],
            defaultValue: 1,
          },
          {
            prop: 'enabled',
            label: '启用',
            control: 'switch',
            activeValue: true,
            inactiveValue: false,
            defaultValue: true,
          },
          { prop: 'tags', label: '标签', control: 'tags', defaultValue: [] },
        ],
      }),
    )
    page.openCreate()
    expect(page.form.status).toBe(1)
    expect(page.form.enabled).toBe(true)
    expect(Array.isArray(page.form.tags)).toBe(true)
  })

  it('openEdit 有 loadDetail 时先回填详情字段（列表缺字段不丢内容）', async () => {
    const loadDetail = vi.fn().mockResolvedValue({ id: 1, content: 'DETAIL' })
    const page = useCrudPage(
      makeSchema({
        form: [
          { prop: 'title', label: '标题', control: 'input' },
          { prop: 'content', label: '内容', control: 'textarea' },
        ],
        loadDetail,
      }),
    )
    await page.openEdit({ id: 1, title: 'T' } as never)
    expect(loadDetail).toHaveBeenCalledWith(1)
    expect(page.form.content).toBe('DETAIL')
    expect(page.form.title).toBe('T')
  })
})
