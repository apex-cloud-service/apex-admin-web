/**
 * 标准 CRUD 列表页的状态与流程
 * ------------------------------------------------------------------
 * 把「加载 / 分页 / 弹窗 / 校验 / 提交 / 删除确认 / 启停」这些每页重复的流程
 * 抽成一处，页面只需提供 schema（列/表单/API）。
 *
 * 与既有 `useCrud` 的区别：
 * - `useCrud` 要求 `PageResponse` 且只覆盖 list/loading/total，无表单与弹窗；
 * - 本 composable 覆盖完整页面流程，并同时支持「全量数组」与「分页」两种列表口径。
 *
 * 红线：
 * - 不改动 `utils/request.ts`、认证/租户/权限语义。
 * - 所有错误仍走 `showError`，与既有页面一致。
 */

import { logger } from '@/utils/logger'
import { computed, reactive, ref, type Ref } from 'vue'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import { ElMessageBox } from 'element-plus/es/components/message-box/index.mjs'
import type { FormInstance } from 'element-plus'
import { showError } from '@/utils/request'
import { DEFAULT_PAGE_SIZE } from '@/settings'
import type { PageSchema } from '@/components/pro/schema'

/** 弹窗状态 */
interface DialogState {
  visible: boolean
  isEdit: boolean
  id: string | number
}

/**
 * 内置语义校验器。
 *
 * key 与 `FieldRule.validator` 的枚举值一一对应；每个校验器接收原始值，
 * 返回 true 表示通过。空值统一放行（是否必填由 `required` 规则负责），
 * 避免「可选字段留空却被判为非法 JSON」。
 */
const VALIDATORS: Record<string, (value: unknown) => boolean> = {
  json: (value) => {
    const text = typeof value === 'string' ? value.trim() : ''
    if (!text) return true
    try {
      JSON.parse(text)
      return true
    } catch {
      return false
    }
  },
}

/**
 * 由 schema 驱动标准列表页。
 *
 * @param schema 页面 schema
 * @returns 响应式状态与操作方法
 */
export function useCrudPage<T, P>(schema: PageSchema<T, P>) {
  /** 从行对象中安全读取属性（T 未约束索引签名，统一经此函数访问） */
  const read = (row: T, key: string): unknown => (row as Record<string, unknown>)[key]
  /** 从行对象中读取主键（按 schema.idField 配置，缺省 id） */
  const idOf = (row: T): string | number =>
    (row as Record<string, unknown>)[schema.idField ?? 'id'] as string | number

  /** 列表数据 */
  const list = ref([]) as Ref<T[]>
  /** 加载中 */
  const loading = ref(false)
  /** 保存中 */
  const saving = ref(false)
  /** 总数（分页模式） */
  const total = ref(0)
  /** 当前页 */
  const pageNum = ref(1)
  /**
   * 每页条数。
   *
   * 取 `schema.defaultPageSize`，缺省回落到 `DEFAULT_PAGE_SIZE`(20)。
   * 必须有这个钩子：各接口的既有默认值并不一致（`iot/device-rule` 为 10、
   * `monitor/loginlog` 为 20），硬编码 20 会让迁移页首屏条数与迁移前不同，
   * 属可观测的行为退化（W3 迁移时由 device-rule 的等价性测试发现）。
   */
  const pageSize = ref(schema.defaultPageSize ?? DEFAULT_PAGE_SIZE)
  /** 搜索条件 */
  const searchForm = reactive<Record<string, unknown>>({})
  /** 表单数据 */
  const form = reactive({}) as Record<string, unknown>
  /** 表单引用 */
  const formRef = ref<FormInstance>()
  /** 弹窗状态 */
  const dialog = reactive<DialogState>({ visible: false, isEdit: false, id: 0 })

  const statusProp = schema.statusProp ?? 'status'
  const statusOn = schema.statusOnValue ?? 1
  const paginated = schema.paginated ?? false

  /** 表单校验规则（由 schema 的 rules 转成 Element Plus FormRules） */
  const formRules = computed(() => {
    const rules: Record<string, unknown[]> = {}
    for (const field of schema.form) {
      if (!field.rules?.length) continue
      rules[field.prop] = field.rules.map((r) => {
        const base: Record<string, unknown> = { trigger: r.trigger ?? 'blur' }
        if (r.required) base.required = true
        if (r.message) base.message = r.message
        if (r.min !== undefined) base.min = r.min
        if (r.max !== undefined) base.max = r.max
        if (r.pattern) base.pattern = new RegExp(r.pattern)
        if (r.validator) {
          const check = VALIDATORS[r.validator]
          if (!check) {
            // fail-loud：未注册的校验器名不能静默放行（否则等于没校验）
            logger.warn(`[useCrudPage] 未知校验器「${r.validator}」，字段 ${field.prop} 该校验已被跳过`)
          } else {
            base.validator = (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
              if (check(value)) {
                callback()
              } else {
                callback(new Error(r.message ?? '格式不正确'))
              }
            }
          }
        }
        return base
      })
    }
    return rules
  })

  /** 是否分页模式 */
  const isPaginated = computed(() => paginated && typeof schema.api.page === 'function')

  /**
   * 拉取列表。
   * 分页模式按当前页码/条数请求；全量模式忽略分页参数。
   */
  async function fetchList(): Promise<void> {
    loading.value = true
    try {
      if (isPaginated.value && schema.api.page) {
        const params: Record<string, unknown> = { ...buildPageParams(), ...searchForm }
        const res = await schema.api.page(params)
        list.value = res.list ?? []
        total.value = res.total ?? 0
      } else if (schema.api.list) {
        list.value = (await schema.api.list()) ?? []
        total.value = list.value.length
      }
    } catch (error) {
      showError(error, schema.errorMessages?.load)
    } finally {
      loading.value = false
    }
  }

  /** 查询（重置到第一页） */
  async function handleSearch(): Promise<void> {
    pageNum.value = 1
    await fetchList()
  }

  /** 重置搜索条件并重新查询 */
  async function handleReset(): Promise<void> {
    for (const key of Object.keys(searchForm)) {
      delete searchForm[key]
    }
    pageNum.value = 1
    await fetchList()
  }

  /**
   * 把内部 pageNum/pageSize 映射成后端需要的参数名。
   * 默认输出 pageNum/pageSize；页面如需 page/size，在 schema 中提供 mapPageParams。
   */
  function buildPageParams(): Record<string, unknown> {
    const base: Record<string, unknown> = { pageNum: pageNum.value, pageSize: pageSize.value }
    return schema.mapPageParams ? schema.mapPageParams(base) : base
  }

  /** 分页变化 */
  async function handlePageChange(page: number, size: number): Promise<void> {
    pageNum.value = page
    pageSize.value = size
    await fetchList()
  }

  /** 用默认值初始化为新表单对象 */
  function blankForm(): Record<string, unknown> {
    const obj: Record<string, unknown> = {}
    for (const field of schema.form) {
      if (field.defaultValue !== undefined) {
        // 复制数组/对象初值，避免多次新建共享同一引用（如 tags: []）
        obj[field.prop] =
          field.defaultValue !== null && typeof field.defaultValue === 'object'
            ? structuredClone(field.defaultValue)
            : field.defaultValue
        continue
      }
      switch (field.control) {
        case 'number':
          obj[field.prop] = field.min ?? 0
          break
        case 'nullable-number':
          // 三态数字：空 = 不限（null），不能按 0 初始化
          obj[field.prop] = undefined
          break
        case 'tags':
          // 多选标签默认空数组（不能落到 default 分支变成空字符串）
          obj[field.prop] = []
          break
        case 'switch':
          obj[field.prop] = field.inactiveValue ?? false
          break
        case 'select':
        case 'tree-select':
          obj[field.prop] = field.options?.[0]?.value ?? ''
          break
        default:
          obj[field.prop] = ''
      }
    }
    return obj
  }

  /** 打开新增弹窗 */
  function openCreate(): void {
    dialog.isEdit = false
    dialog.id = 0
    for (const key of Object.keys(form)) delete form[key]
    Object.assign(form, blankForm())
    dialog.visible = true
  }

  /**
   * 打开编辑弹窗。
   *
   * 若 schema 提供 `loadDetail`，先用详情接口回填（列表 DTO 可能缺 content 等字段），
   * 失败时回退列表行数据，不阻塞弹窗打开。
   *
   * @param row 行数据
   */
  async function openEdit(row: T): Promise<void> {
    dialog.isEdit = true
    dialog.id = idOf(row)
    let source: unknown = row
    if (schema.loadDetail) {
      try {
        const detail = await schema.loadDetail(idOf(row))
        if (detail !== undefined && detail !== null) {
          source = { ...(row as object), ...(detail as object) }
        }
      } catch (error) {
        showError(error, schema.errorMessages?.load)
      }
    }
    for (const key of Object.keys(form)) delete form[key]
    for (const field of schema.form) {
      const value = read(source as T, field.prop)
      if (field.control === 'tags') {
        form[field.prop] = Array.isArray(value) ? [...value] : []
      } else {
        form[field.prop] = value
      }
    }
    dialog.visible = true
  }

  /**
   * 提交（新增或更新）。
   *
   * 校验责任：若调用方提供了 `formRef`（旧式传实例路径）则由本函数先校验；
   * 若未提供（ProPage 走组件暴露的 `validate()` 路径），则跳过本层校验——
   * 否则会因 `formRef` 为空而静默 return，表现为「点击保存无任何请求」。
   */
  async function submit(): Promise<void> {
    if (formRef.value) {
      try {
        await formRef.value.validate()
      } catch {
        return
      }
    }
    saving.value = true
    try {
      const payload = { ...form } as unknown as P
      if (dialog.isEdit) {
        if (!schema.api.update) {
          throw new Error('schema 未提供 update 适配器')
        }
        await schema.api.update(dialog.id, payload)
        ElMessage.success(schema.messages?.update ?? '更新成功')
      } else {
        if (!schema.api.create) {
          throw new Error('schema 未提供 create 适配器')
        }
        await schema.api.create(payload)
        ElMessage.success(schema.messages?.create ?? '创建成功')
      }
      dialog.visible = false
      await fetchList()
    } catch (error) {
      showError(error, dialog.isEdit ? schema.errorMessages?.update : schema.errorMessages?.create)
    } finally {
      saving.value = false
    }
  }

  /**
   * 删除（含确认）。
   * @param row 行数据
   */
  async function remove(row: T): Promise<void> {
    if (!schema.api.remove) return
    const message = schema.deleteMessage?.(row) ?? '确认删除该项？此操作不可撤销。'
    try {
      await ElMessageBox.confirm(message, '删除确认', {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消',
      })
    } catch {
      // 用户取消：不视为错误
      return
    }
    try {
      await schema.api.remove(idOf(row))
      ElMessage.success(schema.messages?.remove ?? '删除成功')
      await fetchList()
    } catch (error) {
      showError(error, schema.errorMessages?.remove)
    }
  }

  /**
   * 切换启停状态。
   * @param row 行数据
   */
  async function toggleStatus(row: T): Promise<void> {
    if (!schema.api.toggleStatus) return
    const current = read(row, statusProp)
    const enable = current !== statusOn
    try {
      await schema.api.toggleStatus(idOf(row), enable)
      ElMessage.success(schema.messages?.toggle ?? '状态已更新')
      await fetchList()
    } catch (error) {
      showError(error, schema.errorMessages?.toggle)
    }
  }

  return {
    list,
    loading,
    saving,
    total,
    pageNum,
    pageSize,
    searchForm,
    form,
    formRef,
    dialog,
    formRules,
    isPaginated,
    statusProp,
    statusOn,
    fetchList,
    handleSearch,
    handleReset,
    handlePageChange,
    openCreate,
    openEdit,
    submit,
    remove,
    toggleStatus,
  }
}