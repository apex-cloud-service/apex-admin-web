/**
 * 低代码运行期数据源适配器
 * ------------------------------------------------------------------
 * 将页面 schema 的 dataSource 纯数据配置转换为 ProPage 可执行的 api 函数，
 * 负责同源白名单校验、分页参数映射、响应归一化与 {id} 路径占位替换。
 */
import { request } from '@/utils/request'
import { isSafeLowcodeUrl } from './schema'
import type { DataSourceOperation, PageDataSource, RenderableSchema } from './schema'

type LowcodeApi = RenderableSchema['api']

/**
 * 根据页面 `dataSource` 配置构建 ProPage 可用的 API 适配器。
 *
 * - list/page：GET baseUrl，分页参数按 pageParam/sizeParam 映射；
 * - create/update/remove：按显式 operations 或 REST 缺省推导；
 * - toggleStatus：仅在显式配置 operations.toggleStatus 时提供，载荷为 `{ enabled }`；
 * - 所有 URL 必须为同源 `/api/` 或 `/admin-api/` 路径，拒绝外部地址与路径穿越。
 *
 * @param dataSource 页面数据源配置
 * @returns ProPage 使用的 API 适配器
 */
export function buildLowcodeApi(dataSource: PageDataSource): LowcodeApi {
  const baseUrl = assertSafeUrl(dataSource.baseUrl, 'dataSource.baseUrl')
  const operation = (name: keyof NonNullable<PageDataSource['operations']>, fallback?: DataSourceOperation) => {
    const explicit = dataSource.operations?.[name]
    if (explicit) {
      return {
        url: assertSafeUrl(explicit.url, `dataSource.operations.${name}.url`),
        method: explicit.method,
      }
    }
    return fallback
  }
  const base = baseUrl.replace(/\/+$/, '')
  const idField = dataSource.idField ?? 'id'
  const pageParam = dataSource.pageParam ?? 'page'
  const sizeParam = dataSource.sizeParam ?? 'size'

  const pageOp = operation('page', { url: baseUrl, method: 'GET' })
  const listOp = operation('list', { url: baseUrl, method: 'GET' })
  const createOp = operation('create', { url: baseUrl, method: 'POST' })
  const updateOp = operation('update', { url: `${base}/{id}`, method: 'PUT' })
  const removeOp = operation('remove', { url: `${base}/{id}`, method: 'DELETE' })
  const toggleOp = operation('toggleStatus')

  const api: LowcodeApi = {}

  if (pageOp) {
    api.page = async (params) => {
      const { pageNum, pageSize, ...filters } = params
      const query: Record<string, unknown> = {
        ...filters,
        [pageParam]: pageNum,
        [sizeParam]: pageSize,
      }
      const data = await send(pageOp, { params: query })
      return normalizePage(data)
    }
  }
  if (listOp) {
    api.list = async () => {
      const data = await send(listOp)
      return normalizeList(data)
    }
  }
  if (createOp) {
    api.create = async (payload) => send(createOp, { data: payload })
  }
  if (updateOp) {
    api.update = async (id, payload) => send(withId(updateOp, id, idField), { data: payload })
  }
  if (removeOp) {
    api.remove = async (id) => send(withId(removeOp, id, idField))
  }
  if (toggleOp) {
    api.toggleStatus = async (id, enabled) => send(withId(toggleOp, id, idField), { data: { enabled } })
  }
  return api
}

/** 允许的数据源 HTTP 方法白名单 */
const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])

/** 发送请求（运行期再次校验方法与同源路径，防止绕过构建期校验） */
async function send(op: DataSourceOperation, extra?: { params?: Record<string, unknown>; data?: unknown }) {
  const method = String(op.method ?? '').toUpperCase()
  if (!ALLOWED_METHODS.has(method)) {
    throw new Error(`数据源操作方法不支持：${String(op.method)}`)
  }
  const url = assertSafeUrl(op.url, '数据源操作地址')
  return request<unknown>({
    url,
    method,
    params: extra?.params,
    data: extra?.data,
  })
}

/** 替换 URL 中的 {id} 占位，缺失占位时显式报错避免误调集合端点 */
function withId(op: DataSourceOperation, id: string | number, idField: string): DataSourceOperation {
  const placeholder = idField === 'id' ? '{id}' : `{${idField}}`
  const target = op.url.includes('{id}') ? '{id}' : op.url.includes(placeholder) ? placeholder : ''
  if (!target) {
    throw new Error(`数据源操作地址缺少 ${placeholder} 占位：${op.url}`)
  }
  return { ...op, url: op.url.split(target).join(encodeURIComponent(String(id))) }
}

/** 运行时再次校验同源路径白名单（含百分号编码路径穿越） */
function assertSafeUrl(url: string, path: string): string {
  if (!isSafeLowcodeUrl(url)) {
    throw new Error(`${path} 数据源地址不合法`)
  }
  if (!url.startsWith('/api/') && !url.startsWith('/admin-api/')) {
    throw new Error(`${path} 数据源地址必须使用 /api/ 或 /admin-api/ 同源路径`)
  }
  return url
}

/** 将数组或分页对象统一为数组 */
function normalizeList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data
  if (data && typeof data === 'object') {
    const obj = data as { list?: unknown; records?: unknown }
    if (Array.isArray(obj.list)) return obj.list
    if (Array.isArray(obj.records)) return obj.records
  }
  return []
}

/** 将数组或分页对象统一为 { list, total } */
function normalizePage(data: unknown): { list: unknown[]; total: number } {
  if (Array.isArray(data)) return { list: data, total: data.length }
  if (data && typeof data === 'object') {
    const obj = data as { list?: unknown; records?: unknown; total?: unknown }
    const list = Array.isArray(obj.list) ? obj.list : Array.isArray(obj.records) ? obj.records : []
    const total = typeof obj.total === 'number' && Number.isFinite(obj.total) ? obj.total : list.length
    return { list, total }
  }
  return { list: [], total: 0 }
}
