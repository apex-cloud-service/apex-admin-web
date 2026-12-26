/**
 * 低代码运行期数据源适配器
 * ------------------------------------------------------------------
 * 将页面 schema 的 dataSource 纯数据配置转换为 ProPage 可执行的 api 函数，
 * 负责同源白名单校验、分页参数映射、响应归一化、注册表解析（dataSource.code）
 * 与 {id} 路径占位替换。
 */
import { request } from '@/utils/request'
import { proxyLowcodeDataSource } from '@/api/lowcode'
import { usePermissionStore } from '@/stores/permission'
import { isSafeLowcodeUrl } from './schema'
import type { DataSourceOperation, PageDataSource, RenderableSchema } from './schema'

type LowcodeApi = RenderableSchema['api']

/** 数据源注册表运行期响应（仅取所需字段） */
interface DataSourceRegistryDTO {
  baseUrl?: string
  operationsJson?: string
}

/** 注册表解析缓存（按编码缓存，失败时移除以便重试） */
const dataSourceCache = new Map<string, Promise<PageDataSource>>()

/** 清空数据源注册表解析缓存（测试或租户切换时使用） */
export function clearLowcodeDataSourceCache(): void {
  dataSourceCache.clear()
}

/**
 * 解析数据源配置：当声明了 `dataSource.code` 时从注册表读取基础地址与操作定义，
 * 页面内联配置（baseUrl/operations）优先覆盖注册表。
 *
 * @param dataSource 页面数据源配置
 * @returns 解析后的完整数据源配置
 */
export async function resolveLowcodeDataSource(dataSource: PageDataSource): Promise<PageDataSource> {
  if (!dataSource.code) {
    return dataSource
  }
  let pending = dataSourceCache.get(dataSource.code)
  if (!pending) {
    pending = request<DataSourceRegistryDTO>({
      url: `/admin-api/v1/lowcode/data-sources/by-code/${encodeURIComponent(dataSource.code)}`,
      method: 'GET',
    })
      .then((dto) => ({
        baseUrl: dto.baseUrl,
        operations: parseOperationsJson(dto.operationsJson),
      }))
      .catch((error) => {
        dataSourceCache.delete(dataSource.code as string)
        throw error
      })
    dataSourceCache.set(dataSource.code, pending)
  }
  const remote = await pending
  return {
    ...dataSource,
    baseUrl: dataSource.baseUrl ?? remote.baseUrl,
    operations: { ...(remote.operations ?? {}), ...(dataSource.operations ?? {}) },
  }
}

/** 解析注册表中的 operationsJson（忽略非法项，保留合法操作定义） */
function parseOperationsJson(raw: string | undefined): PageDataSource['operations'] {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const result: Record<string, DataSourceOperation> = {}
    for (const [name, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) continue
      const item = value as Record<string, unknown>
      if (typeof item.url !== 'string' || typeof item.method !== 'string') continue
      if (!isSafeLowcodeUrl(item.url)) continue
      result[name] = {
        url: item.url,
        method: item.method.toUpperCase() as DataSourceOperation['method'],
        ...(typeof item.permission === 'string' ? { permission: item.permission } : {}),
      }
    }
    return result as PageDataSource['operations']
  } catch {
    return {}
  }
}

/**
 * 根据页面 `dataSource` 配置构建 ProPage 可用的 API 适配器。
 *
 * - 配置 `dataSource.code` 时按需解析注册表，页面内联配置优先；
 * - list/page：GET baseUrl，分页参数按 pageParam/sizeParam 映射，支持 resultPath/totalPath/paramMap；
 * - create/update/remove：按显式 operations 或 REST 缺省推导；
 * - toggleStatus：仅在显式配置 operations.toggleStatus 时提供，载荷为 `{ enabled }`；
 * - 所有 URL 必须为同源 `/api/` 或 `/admin-api/` 路径，拒绝外部地址与路径穿越。
 *
 * @param dataSource 页面数据源配置
 * @returns ProPage 使用的 API 适配器
 */
export function buildLowcodeApi(dataSource: PageDataSource): LowcodeApi {
  // 构建期同步校验内联地址与显式操作地址，非法配置立即抛出（不延迟到首次请求）
  if (dataSource.baseUrl) {
    assertSafeUrl(dataSource.baseUrl, 'dataSource.baseUrl')
  }
  for (const [name, op] of Object.entries(dataSource.operations ?? {})) {
    if (op) {
      assertSafeUrl(op.url, `dataSource.operations.${name}.url`)
    }
  }
  let opsPromise: Promise<ResolvedOperations> | null = null
  const getOps = (): Promise<ResolvedOperations> => {
    if (!opsPromise) {
      opsPromise = resolveLowcodeDataSource(dataSource).then(buildOperations)
    }
    return opsPromise
  }

  const api: LowcodeApi = {}

  api.page = async (params) => {
    const ops = await getOps()
    if (!ops.pageOp) return { list: [], total: 0 }
    const { pageNum, pageSize, ...filters } = params
    const query: Record<string, unknown> = {
      ...mapFilterKeys(filters, ops.paramMap),
      [ops.pageParam]: pageNum,
      [ops.sizeParam]: pageSize,
    }
    const data = await send(ops.pageOp, { params: query })
    return normalizePage(data, ops.resultPath, ops.totalPath)
  }
  api.list = async () => {
    const ops = await getOps()
    if (!ops.listOp) return []
    const data = await send(ops.listOp)
    return normalizeList(data, ops.resultPath)
  }
  api.create = async (payload) => {
    const ops = await getOps()
    if (!ops.createOp) throw new Error('数据源未配置 create 操作')
    return send(ops.createOp, { data: payload })
  }
  api.update = async (id, payload) => {
    const ops = await getOps()
    if (!ops.updateOp) throw new Error('数据源未配置 update 操作')
    return send(withId(ops.updateOp, id, ops.idField), { data: payload })
  }
  api.remove = async (id) => {
    const ops = await getOps()
    if (!ops.removeOp) throw new Error('数据源未配置 remove 操作')
    return send(withId(ops.removeOp, id, ops.idField))
  }
  if (dataSource.operations?.toggleStatus || dataSource.code) {
    api.toggleStatus = async (id, enabled) => {
      const ops = await getOps()
      if (!ops.toggleOp) throw new Error('数据源未配置 toggleStatus 操作')
      return send(withId(ops.toggleOp, id, ops.idField), { data: { enabled } })
    }
  }
  return api
}

/** 解析后的操作集合 */
interface ResolvedOperations {
  pageOp?: DataSourceOperation
  listOp?: DataSourceOperation
  createOp?: DataSourceOperation
  updateOp?: DataSourceOperation
  removeOp?: DataSourceOperation
  toggleOp?: DataSourceOperation
  idField: string
  pageParam: string
  sizeParam: string
  resultPath?: string
  totalPath?: string
  paramMap?: Record<string, string>
}

/** 由完整数据源配置构建操作集合（含默认 REST 推导） */
function buildOperations(dataSource: PageDataSource): ResolvedOperations {
  const baseUrl = assertSafeUrl(dataSource.baseUrl ?? '', 'dataSource.baseUrl')
  const operation = (name: keyof NonNullable<PageDataSource['operations']>, fallback?: DataSourceOperation) => {
    const explicit = dataSource.operations?.[name]
    if (explicit) {
      return {
        url: assertSafeUrl(explicit.url, `dataSource.operations.${name}.url`),
        method: explicit.method,
        ...(explicit.permission !== undefined ? { permission: explicit.permission } : {}),
      }
    }
    return fallback
  }
  const base = baseUrl.replace(/\/+$/, '')
  const idField = dataSource.idField ?? 'id'
  const pageParam = dataSource.pageParam ?? 'page'
  const sizeParam = dataSource.sizeParam ?? 'size'

  return {
    pageOp: operation('page', { url: baseUrl, method: 'GET' }),
    listOp: operation('list', { url: baseUrl, method: 'GET' }),
    createOp: operation('create', { url: baseUrl, method: 'POST' }),
    updateOp: operation('update', { url: `${base}/{id}`, method: 'PUT' }),
    removeOp: operation('remove', { url: `${base}/{id}`, method: 'DELETE' }),
    toggleOp: operation('toggleStatus'),
    idField,
    pageParam,
    sizeParam,
    resultPath: dataSource.resultPath,
    totalPath: dataSource.totalPath,
    paramMap: dataSource.paramMap,
  }
}

/**
 * 执行数据源上的任意操作（供动作编排等场景调用）。
 *
 * - 通过 `dataSource.code` 引用注册表时按需解析；
 * - URL 含 `{id}` / `{<idField>}` 占位时从载荷主键替换；
 * - GET 操作以载荷作为查询参数，其余方法以载荷作为请求体。
 *
 * @param dataSource 页面数据源配置
 * @param operation 操作名（内置或 custom:xxx）
 * @param payload 载荷/行数据
 * @returns 接口响应数据
 */
export async function sendLowcodeOperation(
  dataSource: PageDataSource,
  operation: string,
  payload?: Record<string, unknown>,
): Promise<unknown> {
  const resolved = await resolveLowcodeDataSource(dataSource)
  const raw = resolved.operations?.[operation as keyof NonNullable<PageDataSource['operations']>]
  if (!raw) {
    throw new Error(`数据源未配置操作：${operation}`)
  }
  // 注册表 code 解析而来的数据源走服务端代理（内联 baseUrl 保持原直连逻辑）
  if (dataSource.code) {
    return sendViaProxy(dataSource.code, resolved, operation, raw, payload)
  }
  const ops = buildOperations(resolved)
  let target: DataSourceOperation = {
    url: assertSafeUrl(raw.url, `dataSource.operations.${operation}.url`),
    method: raw.method,
    ...(raw.permission !== undefined ? { permission: raw.permission } : {}),
  }
  const placeholder = ops.idField === 'id' ? '{id}' : `{${ops.idField}}`
  if (target.url.includes('{id}') || target.url.includes(placeholder)) {
    const id = payload?.[ops.idField] ?? payload?.id
    if (id === undefined || id === null || id === '') {
      throw new Error(`操作「${operation}」缺少主键参数`)
    }
    target = withId(target, id as string | number, ops.idField)
  }
  const method = String(target.method).toUpperCase()
  if (method === 'GET') {
    return send(target, { params: payload })
  }
  return send(target, { data: payload })
}

/**
 * 通过后端代理执行注册表数据源操作。
 *
 * 权限校验仍在前端执行（与直连路径一致）：配置了 permission 时校验当前用户权限，
 * 未配置 permission 时仅允许 GET。路径占位参数由 `pathParams` 传递，
 * GET 操作载荷作为 `queryParams`，其余方法作为 `body`。
 *
 * @param code 数据源注册编码
 * @param resolved 合并后的完整数据源配置
 * @param operation 操作名
 * @param raw 操作定义（含权限与方法）
 * @param payload 载荷/行数据
 * @returns 后端解包后的响应数据
 */
async function sendViaProxy(
  code: string,
  resolved: PageDataSource,
  operation: string,
  raw: DataSourceOperation,
  payload?: Record<string, unknown>,
): Promise<unknown> {
  const method = String(raw.method ?? '').toUpperCase()
  if (!ALLOWED_METHODS.has(method)) {
    throw new Error(`数据源操作方法不支持：${String(raw.method)}`)
  }
  assertOperationPermission(raw, method)
  const idField = resolved.idField ?? 'id'
  const pathParams: Record<string, unknown> = {}
  const placeholder = idField === 'id' ? '{id}' : `{${idField}}`
  if (raw.url.includes('{id}') || raw.url.includes(placeholder)) {
    const id = payload?.[idField] ?? payload?.id
    if (id === undefined || id === null || id === '') {
      throw new Error(`操作「${operation}」缺少主键参数`)
    }
    pathParams.id = id
    if (idField !== 'id') pathParams[idField] = id
  }
  const queryParams = method === 'GET' ? payload : undefined
  const body = method === 'GET' ? undefined : payload
  return proxyLowcodeDataSource(code, operation, { pathParams, queryParams, body })
}

/** 按 paramMap 重命名查询参数键 */
function mapFilterKeys(filters: Record<string, unknown>, paramMap?: Record<string, string>): Record<string, unknown> {
  if (!paramMap) return filters
  const mapped: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(filters)) {
    mapped[paramMap[key] ?? key] = value
  }
  return mapped
}

/** 按点分路径取值 */
function pickPath(data: unknown, path?: string): unknown {
  if (!path) return undefined
  let current: unknown = data
  for (const segment of path.split('.')) {
    if (!current || typeof current !== 'object' || Array.isArray(current)) return undefined
    current = (current as Record<string, unknown>)[segment]
  }
  return current
}

/** 允许的数据源 HTTP 方法白名单 */
const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])

/**
 * 校验操作权限：配置了 permission 时校验当前用户权限；
 * 未配置 permission 时仅允许 GET，写操作直接拒绝（fail-closed）。
 * @param op 数据源操作
 * @param method 已归一化的 HTTP 方法
 */
function assertOperationPermission(op: DataSourceOperation, method: string): void {
  if (op.permission) {
    const permissionStore = usePermissionStore()
    if (!permissionStore.hasPermission(op.permission)) {
      throw new Error(`数据源操作缺少权限：${op.permission}`)
    }
    return
  }
  if (method !== 'GET') {
    throw new Error('数据源写操作未配置 permission')
  }
}

/** 发送请求（运行期再次校验方法、权限与同源路径，防止绕过构建期校验） */
async function send(op: DataSourceOperation, extra?: { params?: Record<string, unknown>; data?: unknown }) {
  const method = String(op.method ?? '').toUpperCase()
  if (!ALLOWED_METHODS.has(method)) {
    throw new Error(`数据源操作方法不支持：${String(op.method)}`)
  }
  assertOperationPermission(op, method)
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

/** 将数组或分页对象统一为数组（支持 resultPath） */
function normalizeList(data: unknown, resultPath?: string): unknown[] {
  if (resultPath) {
    const picked = pickPath(data, resultPath)
    if (Array.isArray(picked)) return picked
  }
  if (Array.isArray(data)) return data
  if (data && typeof data === 'object') {
    const obj = data as { list?: unknown; records?: unknown; data?: unknown }
    if (Array.isArray(obj.list)) return obj.list
    if (Array.isArray(obj.records)) return obj.records
    if (Array.isArray(obj.data)) return obj.data
    if (obj.data && typeof obj.data === 'object') {
      const nested = obj.data as { list?: unknown; records?: unknown }
      if (Array.isArray(nested.list)) return nested.list
      if (Array.isArray(nested.records)) return nested.records
    }
  }
  return []
}

/** 将数组或分页对象统一为 { list, total }（支持 resultPath/totalPath） */
function normalizePage(data: unknown, resultPath?: string, totalPath?: string): { list: unknown[]; total: number } {
  if (Array.isArray(data)) return { list: data, total: data.length }
  if (data && typeof data === 'object') {
    const list = normalizeList(data, resultPath)
    let total: number | undefined
    if (totalPath) {
      const picked = pickPath(data, totalPath)
      if (typeof picked === 'number' && Number.isFinite(picked)) total = picked
    }
    if (total === undefined) {
      const obj = data as { total?: unknown; data?: unknown }
      if (typeof obj.total === 'number' && Number.isFinite(obj.total)) total = obj.total
      if (total === undefined && obj.data && typeof obj.data === 'object') {
        const nestedTotal = (obj.data as { total?: unknown }).total
        if (typeof nestedTotal === 'number' && Number.isFinite(nestedTotal)) total = nestedTotal
      }
    }
    return { list, total: total ?? list.length }
  }
  return { list: [], total: 0 }
}
