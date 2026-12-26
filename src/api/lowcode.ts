/**
 * 低代码平台元数据 API
 * ------------------------------------------------------------------
 * 封装后端 LowCodeRouter 的 17 个端点（前缀 /admin-api/v1/lowcode）：
 * - 表单 schema：列表（分页）/创建/按编码查询/按 ID 查询/更新/删除/发布/取消发布
 * - 页面 schema：列表（分页）/创建/已发布清单/按编码查询/按 ID 查询/更新/删除/发布/取消发布
 *
 * 统一响应由 request.ts 解包 Result<T>（code=0 返回 data）。
 * 分页参数为 page（缺省 1）/ size（缺省 20），后端返回 PageResponse。
 */
import { del, get, post, put } from '@/utils/request'
import { getTenantId } from '@/utils/auth'
import type { PageResponse } from '@/types'

/** 低代码主键类型：后端 Long 以字符串序列化避免 JS 精度丢失 */
export type LowcodeId = number | string

/** 低代码分页查询参数（后端 page/size 口径，非 common 的 PageQuery） */
export interface LowCodePageQuery {
  /** 页码（缺省 1） */
  page?: number
  /** 每页条数（缺省 20） */
  size?: number
  /** 关键字（编码/名称模糊） */
  keyword?: string
  /** 状态过滤（0 草稿 / 1 已发布） */
  status?: number
}

/** 表单 schema 传输对象（后端 FormSchemaDTO） */
export interface FormSchemaDTO {
  /** 主键 */
  id: LowcodeId
  /** 租户 ID */
  tenantId?: string
  /** 表单编码（唯一标识） */
  code: string
  /** 表单名称 */
  name: string
  /** schema JSON 原文（纯数据，白名单校验） */
  schemaJson: string
  /** 表单业务发布版本号（发布时递增） */
  version?: number
  /** 乐观锁版本号（更新时通过请求 parameter version 回传） */
  lockVersion?: number
  /** 状态：0 草稿 / 1 已发布 */
  status: number
  /** 当前线上发布版本号（发布快照 releaseVersion） */
  releaseVersion?: number
  /** 描述 */
  description?: string
  /** 创建时间 */
  createTime?: string
  /** 更新时间 */
  updateTime?: string
}

/** 表单 schema 创建/更新请求（后端 FormSchemaRequest） */
export interface FormSchemaRequest {
  /** 表单编码 */
  code: string
  /** 表单名称 */
  name: string
  /** schema JSON 原文 */
  schemaJson: string
  /** 描述 */
  description?: string
  /** 乐观锁版本号（更新草稿时必填，取详情 DTO 的 lockVersion） */
  version?: number
}

/** 页面 schema 传输对象（后端 PageSchemaDTO） */
export interface PageSchemaDTO {
  /** 主键 */
  id: LowcodeId
  /** 租户 ID */
  tenantId?: string
  /** 页面编码（唯一标识） */
  code: string
  /** 页面名称 */
  name: string
  /** 前端路由路径 */
  routePath?: string
  /** 菜单图标名 */
  icon?: string
  /** 访问权限码 */
  perms?: string
  /** schema JSON 原文（纯数据，白名单校验） */
  schemaJson: string
  /** 页面业务版本号 */
  version?: number
  /** 乐观锁版本号（更新时通过请求参数 version 回传） */
  lockVersion?: number
  /** 状态：0 草稿 / 1 已发布 */
  status: number
  /** 当前线上发布版本号（发布快照 releaseVersion） */
  releaseVersion?: number
  /** 关联 sys_menu 主键（发布登记菜单后写入） */
  menuId?: number
  /** 发布时是否登记为菜单 */
  registerMenu?: boolean
  /** 登记菜单的父级菜单 ID */
  menuParentId?: number
  /** 登记菜单的显示顺序 */
  menuSort?: number
  /** 登记菜单是否显示：0-隐藏，1-显示 */
  menuVisible?: number
  /** 描述 */
  description?: string
  /** 创建时间 */
  createTime?: string
  /** 更新时间 */
  updateTime?: string
}

/** 页面 schema 创建/更新请求（后端 PageSchemaRequest） */
export interface PageSchemaRequest {
  /** 页面编码 */
  code: string
  /** 页面名称 */
  name: string
  /** 前端路由路径 */
  routePath?: string
  /** 菜单图标名 */
  icon?: string
  /** 访问权限码 */
  perms?: string
  /** schema JSON 原文 */
  schemaJson: string
  /** 描述 */
  description?: string
  /** 发布时是否登记为菜单 */
  registerMenu?: boolean
  /** 登记菜单的父级菜单 ID（0 表示顶级菜单） */
  menuParentId?: number
  /** 登记菜单的显示顺序 */
  menuSort?: number
  /** 登记菜单是否显示：0-隐藏，1-显示 */
  menuVisible?: number
  /** 乐观锁版本号（更新草稿时必填，取详情 DTO 的 lockVersion） */
  version?: number
}

/** 已发布页面摘要（后端 PublishedPageDTO，供动态路由注册） */
export interface PublishedPageDTO {
  /** 页面编码 */
  code: string
  /** 页面名称 */
  name: string
  /** 前端路由路径（如 /lowcode/render/customer_page） */
  routePath?: string
  /** 菜单图标名 */
  icon?: string
  /** 访问权限码 */
  perms?: string
  /** 当前线上发布版本号 */
  releaseVersion?: number
  /** 关联表单编码 */
  formCode?: string
  /** 后端新增扩展字段（兼容忽略） */
  [key: string]: unknown
}

/** 已发布表单摘要（后端 /forms/published） */
export interface PublishedFormDTO {
  /** 表单编码 */
  code: string
  /** 表单名称 */
  name: string
  /** 业务版本号 */
  version?: number
  /** 当前线上发布版本号 */
  releaseVersion?: number
  /** 后端新增扩展字段（兼容忽略） */
  [key: string]: unknown
}

/** 发布前校验错误项 */
export interface SchemaValidationError {
  /** 出错字段路径 */
  path: string
  /** 错误说明 */
  message: string
}

/** 发布前校验结果 */
export interface SchemaValidationResult {
  /** 是否通过校验 */
  valid: boolean
  /** 错误列表 */
  errors: SchemaValidationError[]
}

/** 发布历史条目 */
export interface ReleaseVersionDTO {
  /** 发布版本号 */
  releaseVersion: number
  /** 快照状态（ACTIVE/INACTIVE/ROLLED_BACK 等） */
  status: string
  /** 发布人 */
  publishedBy?: string
  /** 发布时间 */
  publishedTime?: string
  /** 创建时间 */
  createTime?: string
}

/** 指定版本快照 */
export interface ReleaseSnapshotDTO {
  /** 发布版本号 */
  releaseVersion: number
  /** 快照状态 */
  status: string
  /** Schema 快照 JSON 原文 */
  schemaJson: string
  /** 元数据快照 JSON 原文 */
  metaJson?: string
  /** 发布人 */
  publishedBy?: string
  /** 发布时间 */
  publishedTime?: string
}

/** 版本差异项 */
export interface ReleaseDiffChange {
  /** JSON 路径 */
  path: string
  /** 变更类型（ADDED | REMOVED | CHANGED） */
  changeType: string
  /** 旧值 */
  from?: unknown
  /** 新值 */
  to?: unknown
}

/** 版本差异结果 */
export interface ReleaseDiffDTO {
  /** 起始版本 */
  fromVersion: number
  /** 目标版本 */
  toVersion: number
  /** 变更列表 */
  changes: ReleaseDiffChange[]
}

/** 低代码模板摘要（后端 /templates） */
export interface LowcodeTemplateDTO {
  /** 模板唯一键 */
  key: string
  /** 模板名称 */
  name: string
  /** 模板类型（FORM/PAGE 等） */
  type?: string
  /** 模板说明 */
  description?: string
  /** 模板 Schema JSON 原文 */
  schemaJson?: string
}

/** 低代码导出包 */
export interface LowcodeExportPackage {
  /** 导出格式版本 */
  exportVersion?: string
  /** 导出时间 */
  exportedAt?: string
  /** 表单列表 */
  forms?: unknown[]
  /** 页面列表 */
  pages?: unknown[]
}

/** 低代码导入请求 */
export interface LowcodeImportPayload {
  /** 导入模式：NEW 新建 / OVERWRITE_DRAFT 覆盖草稿 */
  mode?: 'NEW' | 'OVERWRITE_DRAFT'
  /** 导出包数据 */
  package?: LowcodeExportPackage
}

/** 低代码导入结果 */
export interface LowcodeImportResult {
  /** 新建表单数 */
  formsCreated?: number
  /** 更新表单数 */
  formsUpdated?: number
  /** 新建页面数 */
  pagesCreated?: number
  /** 更新页面数 */
  pagesUpdated?: number
  /** 冲突列表 */
  conflicts?: string[]
  /** 告警列表 */
  warnings?: string[]
}

/** 已发布 schema 客户端缓存条目（按租户 + 编码，按 releaseVersion 失效） */
interface PublishedSchemaCacheEntry<T> {
  /** 缓存对应的线上发布版本号 */
  releaseVersion?: number
  /** 缓存的 DTO 数据 */
  data: T
}

/** 已发布表单客户端缓存 */
const publishedFormCache = new Map<string, PublishedSchemaCacheEntry<FormSchemaDTO>>()
/** 已发布页面客户端缓存 */
const publishedPageCache = new Map<string, PublishedSchemaCacheEntry<PageSchemaDTO>>()

/** 生成缓存键（租户维度隔离） */
function publishedCacheKey(code: string): string {
  return `${getTenantId()}:${code}`
}

/**
 * 按 releaseVersion 复用已发布 schema 缓存：
 * 版本号未变化时复用缓存对象，版本变化（或无版本号）时刷新并覆盖缓存。
 * @param cache 对应类型的缓存表
 * @param code 表单/页面编码
 * @param fetcher 远端拉取函数
 * @returns 最新或复用的 DTO
 */
async function fetchWithReleaseCache<T extends { releaseVersion?: number }>(
  cache: Map<string, PublishedSchemaCacheEntry<T>>,
  code: string,
  fetcher: () => Promise<T>,
): Promise<T> {
  const fresh = await fetcher()
  if (!fresh || typeof fresh !== 'object') return fresh
  const key = publishedCacheKey(code)
  const cached = cache.get(key)
  if (cached && cached.releaseVersion !== undefined && cached.releaseVersion === fresh.releaseVersion) {
    return cached.data
  }
  cache.set(key, { releaseVersion: fresh.releaseVersion, data: fresh })
  return fresh
}

/** 清空已发布表单/页面客户端缓存（测试与登出场景使用） */
export function clearLowcodePublishedCache(): void {
  publishedFormCache.clear()
  publishedPageCache.clear()
}

/** 分页查询表单 schema 列表 */
export function listFormSchemas(query: LowCodePageQuery = {}): Promise<PageResponse<FormSchemaDTO>> {
  return get<PageResponse<FormSchemaDTO>>('/admin-api/v1/lowcode/forms', query as unknown as Record<string, unknown>)
}

/** 创建表单 schema */
export function createFormSchema(payload: FormSchemaRequest): Promise<FormSchemaDTO> {
  return post<FormSchemaDTO>('/admin-api/v1/lowcode/forms', payload)
}

/** 按编码查询已发布表单 schema（同 releaseVersion 复用客户端缓存） */
export function getFormSchemaByCode(code: string): Promise<FormSchemaDTO> {
  return fetchWithReleaseCache(publishedFormCache, code, () =>
    get<FormSchemaDTO>(`/admin-api/v1/lowcode/forms/by-code/${encodeURIComponent(code)}`),
  )
}

/** 查询已发布表单摘要清单（页面设计器关联表单、工作流定义绑定表单使用） */
export function listPublishedForms(): Promise<PublishedFormDTO[]> {
  return get<PublishedFormDTO[]>('/admin-api/v1/lowcode/forms/published')
}

/** 发布前校验表单 schema */
export function validateFormSchema(id: LowcodeId): Promise<SchemaValidationResult> {
  return post<SchemaValidationResult>(`/admin-api/v1/lowcode/forms/${id}/validate`)
}

/** 克隆表单为草稿 */
export function cloneFormSchema(id: LowcodeId): Promise<FormSchemaDTO> {
  return post<FormSchemaDTO>(`/admin-api/v1/lowcode/forms/${id}/clone`)
}

/** 查询表单发布历史 */
export function listFormReleases(id: LowcodeId): Promise<ReleaseVersionDTO[]> {
  return get<ReleaseVersionDTO[]>(`/admin-api/v1/lowcode/forms/${id}/releases`)
}

/** 查询表单指定版本快照 */
export function getFormRelease(id: LowcodeId, version: number): Promise<ReleaseSnapshotDTO> {
  return get<ReleaseSnapshotDTO>(`/admin-api/v1/lowcode/forms/${id}/releases/${version}`)
}

/** 对比表单两个发布版本差异 */
export function diffFormReleases(id: LowcodeId, from: number, to: number): Promise<ReleaseDiffDTO> {
  return get<ReleaseDiffDTO>(`/admin-api/v1/lowcode/forms/${id}/releases/diff`, { from, to })
}

/** 回滚表单到指定版本（生成新版本快照） */
export function rollbackFormSchema(id: LowcodeId, version: number): Promise<FormSchemaDTO> {
  return post<FormSchemaDTO>(`/admin-api/v1/lowcode/forms/${id}/rollback/${version}`)
}

/** 按主键查询表单 schema */
export function getFormSchema(id: LowcodeId): Promise<FormSchemaDTO> {
  return get<FormSchemaDTO>(`/admin-api/v1/lowcode/forms/${id}`)
}

/** 更新表单 schema */
export function updateFormSchema(id: LowcodeId, payload: FormSchemaRequest): Promise<FormSchemaDTO> {
  return put<FormSchemaDTO>(`/admin-api/v1/lowcode/forms/${id}`, payload)
}

/** 删除表单 schema */
export function deleteFormSchema(id: LowcodeId): Promise<void> {
  return del<void>(`/admin-api/v1/lowcode/forms/${id}`)
}

/** 发布表单 schema */
export function publishFormSchema(id: LowcodeId): Promise<FormSchemaDTO> {
  return post<FormSchemaDTO>(`/admin-api/v1/lowcode/forms/${id}/publish`)
}

/** 取消发布表单 schema */
export function unpublishFormSchema(id: LowcodeId): Promise<FormSchemaDTO> {
  return post<FormSchemaDTO>(`/admin-api/v1/lowcode/forms/${id}/unpublish`)
}

/** 分页查询页面 schema 列表 */
export function listPageSchemas(query: LowCodePageQuery = {}): Promise<PageResponse<PageSchemaDTO>> {
  return get<PageResponse<PageSchemaDTO>>('/admin-api/v1/lowcode/pages', query as unknown as Record<string, unknown>)
}

/** 创建页面 schema */
export function createPageSchema(payload: PageSchemaRequest): Promise<PageSchemaDTO> {
  return post<PageSchemaDTO>('/admin-api/v1/lowcode/pages', payload)
}

/** 查询已发布页面清单（供动态路由与渲染页使用） */
export function listPublishedPages(): Promise<PublishedPageDTO[]> {
  return get<PublishedPageDTO[]>('/admin-api/v1/lowcode/pages/published')
}

/** 按编码查询已发布页面 schema（同 releaseVersion 复用客户端缓存） */
export function getPageSchemaByCode(code: string): Promise<PageSchemaDTO> {
  return fetchWithReleaseCache(publishedPageCache, code, () =>
    get<PageSchemaDTO>(`/admin-api/v1/lowcode/pages/by-code/${encodeURIComponent(code)}`),
  )
}

/** 发布前校验页面 schema */
export function validatePageSchema(id: LowcodeId): Promise<SchemaValidationResult> {
  return post<SchemaValidationResult>(`/admin-api/v1/lowcode/pages/${id}/validate`)
}

/** 克隆页面为草稿 */
export function clonePageSchema(id: LowcodeId): Promise<PageSchemaDTO> {
  return post<PageSchemaDTO>(`/admin-api/v1/lowcode/pages/${id}/clone`)
}

/** 查询页面发布历史 */
export function listPageReleases(id: LowcodeId): Promise<ReleaseVersionDTO[]> {
  return get<ReleaseVersionDTO[]>(`/admin-api/v1/lowcode/pages/${id}/releases`)
}

/** 查询页面指定版本快照 */
export function getPageRelease(id: LowcodeId, version: number): Promise<ReleaseSnapshotDTO> {
  return get<ReleaseSnapshotDTO>(`/admin-api/v1/lowcode/pages/${id}/releases/${version}`)
}

/** 对比页面两个发布版本差异 */
export function diffPageReleases(id: LowcodeId, from: number, to: number): Promise<ReleaseDiffDTO> {
  return get<ReleaseDiffDTO>(`/admin-api/v1/lowcode/pages/${id}/releases/diff`, { from, to })
}

/** 回滚页面到指定版本（生成新版本快照） */
export function rollbackPageSchema(id: LowcodeId, version: number): Promise<PageSchemaDTO> {
  return post<PageSchemaDTO>(`/admin-api/v1/lowcode/pages/${id}/rollback/${version}`)
}

/** 查询低代码模板清单 */
export function listLowcodeTemplates(): Promise<LowcodeTemplateDTO[]> {
  return get<LowcodeTemplateDTO[]>('/admin-api/v1/lowcode/templates')
}

/**
 * 导出低代码 schema 包。
 * @param codes 导出编码列表（如 form:a、page:b）
 * @returns 导出包
 */
export function exportLowcodeSchemas(codes: string[]): Promise<LowcodeExportPackage> {
  return get<LowcodeExportPackage>('/admin-api/v1/lowcode/export', { codes: codes.join(',') })
}

/**
 * 导入低代码 schema 包（不直接发布）。
 * @param payload 导入模式与导出包
 * @returns 导入结果与冲突报告
 */
export function importLowcodeSchemas(payload: LowcodeImportPayload): Promise<LowcodeImportResult> {
  return post<LowcodeImportResult>('/admin-api/v1/lowcode/import', payload)
}

/** 按主键查询页面 schema */
export function getPageSchema(id: LowcodeId): Promise<PageSchemaDTO> {
  return get<PageSchemaDTO>(`/admin-api/v1/lowcode/pages/${id}`)
}

/** 更新页面 schema */
export function updatePageSchema(id: LowcodeId, payload: PageSchemaRequest): Promise<PageSchemaDTO> {
  return put<PageSchemaDTO>(`/admin-api/v1/lowcode/pages/${id}`, payload)
}

/** 删除页面 schema */
export function deletePageSchema(id: LowcodeId): Promise<void> {
  return del<void>(`/admin-api/v1/lowcode/pages/${id}`)
}

/** 发布页面 schema */
export function publishPageSchema(id: LowcodeId): Promise<PageSchemaDTO> {
  return post<PageSchemaDTO>(`/admin-api/v1/lowcode/pages/${id}/publish`)
}

/** 取消发布页面 schema */
export function unpublishPageSchema(id: LowcodeId): Promise<PageSchemaDTO> {
  return post<PageSchemaDTO>(`/admin-api/v1/lowcode/pages/${id}/unpublish`)
}

// ===== 数据源注册（C2） =====

/** 低代码数据源注册信息 */
export interface LowCodeDataSourceDTO {
  id: LowcodeId
  tenantId?: string
  code: string
  name: string
  baseUrl: string
  operationsJson: string
  status: number
  description?: string
  lockVersion?: number
  createTime?: string
  updateTime?: string
}

/** 数据源创建/更新请求 */
export interface LowCodeDataSourceRequest {
  code: string
  name: string
  baseUrl: string
  operationsJson: string
  description?: string
  version?: number
}

/** 分页查询数据源注册列表 */
export function listLowcodeDataSources(
  query: { page?: number; size?: number; keyword?: string; status?: number } = {},
): Promise<PageResponse<LowCodeDataSourceDTO>> {
  return get<PageResponse<LowCodeDataSourceDTO>>(
    '/admin-api/v1/lowcode/data-sources',
    query as unknown as Record<string, unknown>,
  )
}

/** 创建数据源草稿 */
export function createLowcodeDataSource(payload: LowCodeDataSourceRequest): Promise<LowCodeDataSourceDTO> {
  return post<LowCodeDataSourceDTO>('/admin-api/v1/lowcode/data-sources', payload)
}

/** 更新数据源 */
export function updateLowcodeDataSource(
  id: LowcodeId,
  payload: LowCodeDataSourceRequest,
): Promise<LowCodeDataSourceDTO> {
  return put<LowCodeDataSourceDTO>(`/admin-api/v1/lowcode/data-sources/${id}`, payload)
}

/** 删除数据源 */
export function deleteLowcodeDataSource(id: LowcodeId): Promise<void> {
  return del<void>(`/admin-api/v1/lowcode/data-sources/${id}`)
}

/** 发布数据源 */
export function publishLowcodeDataSource(id: LowcodeId): Promise<LowCodeDataSourceDTO> {
  return post<LowCodeDataSourceDTO>(`/admin-api/v1/lowcode/data-sources/${id}/publish`)
}

/** 下线数据源 */
export function unpublishLowcodeDataSource(id: LowcodeId): Promise<LowCodeDataSourceDTO> {
  return post<LowCodeDataSourceDTO>(`/admin-api/v1/lowcode/data-sources/${id}/unpublish`)
}

// ===== 物料注册中心（C4） =====

/** 低代码物料信息 */
export interface LowCodeMaterialDTO {
  code: string
  name: string
  category: string
  control: string
  propsSchema?: string
  version?: number
  status?: number
  builtin?: boolean
}

/** 查询已发布物料清单（内置 + 租户自定义） */
export function listLowcodeMaterials(): Promise<LowCodeMaterialDTO[]> {
  return get<LowCodeMaterialDTO[]>('/admin-api/v1/lowcode/materials')
}

// ===== 数据源服务端代理（C 边界项） =====

/** 数据源代理请求载荷（路径参数 / 查询参数 / 请求体） */
export interface LowcodeProxyRequest {
  /** URL 占位符参数（如 {id}） */
  pathParams?: Record<string, unknown>
  /** 查询参数（GET 等） */
  queryParams?: Record<string, unknown>
  /** 请求体（POST/PUT/PATCH/DELETE 等） */
  body?: unknown
}

/**
 * 通过后端代理执行已注册数据源的操作。
 *
 * 后端按注册表编码解析 baseUrl 与操作定义并代为发起请求，
 * 避免前端直连内网地址；返回后端 Result 解包后的数据对象。
 *
 * @param code 数据源注册编码
 * @param operation 操作名（内置操作或 custom:xxx）
 * @param payload 路径参数、查询参数与请求体
 * @returns 解包后的响应数据
 */
export function proxyLowcodeDataSource(
  code: string,
  operation: string,
  payload: LowcodeProxyRequest = {},
): Promise<unknown> {
  const url = `/admin-api/v1/lowcode/data-sources/by-code/${encodeURIComponent(code)}/proxy/${encodeURIComponent(operation)}`
  return post<unknown>(url, payload)
}

// ===== 数据模型设计器（D） =====

/** 数据模型字段类型白名单 */
export const LOWCODE_DATA_MODEL_FIELD_TYPES = [
  'string',
  'text',
  'number',
  'decimal',
  'boolean',
  'date',
  'datetime',
  'json',
  'enum',
] as const

/** 数据模型字段类型 */
export type LowcodeDataModelFieldType = (typeof LOWCODE_DATA_MODEL_FIELD_TYPES)[number]

/** 数据模型关系类型白名单 */
export const LOWCODE_DATA_MODEL_RELATION_TYPES = ['many-to-one', 'one-to-many'] as const

/** 数据模型关系类型 */
export type LowcodeDataModelRelationType = (typeof LOWCODE_DATA_MODEL_RELATION_TYPES)[number]

/** 数据模型字段定义 */
export interface LowcodeDataModelFieldDTO {
  /** 字段编码 */
  fieldCode: string
  /** 字段展示名 */
  label?: string
  /** 字段类型（白名单内） */
  type: LowcodeDataModelFieldType
  /** 字符串/数值长度 */
  length?: number
  /** 小数精度 */
  precision?: number
  /** 是否可空 */
  nullable?: boolean
  /** 默认值 */
  defaultValue?: string
  /** 枚举选项（type=enum 时使用） */
  enumOptions?: string[]
  /** 是否建索引 */
  indexed?: boolean
  /** 排序号 */
  sort?: number
}

/** 数据模型关系定义 */
export interface LowcodeDataModelRelationDTO {
  /** 本模型字段编码（one-to-many 时为子表外键列） */
  fieldCode: string
  /** 目标模型编码 */
  targetModelCode: string
  /** 关系类型 */
  relationType: LowcodeDataModelRelationType
  /** 目标表名（可选，跨包目标时显式指定） */
  targetTable?: string
  /** 目标展示字段（可选，many-to-one 联表展示列） */
  targetDisplayField?: string
}

/** 数据模型传输对象 */
export interface LowcodeDataModelDTO {
  /** 主键 */
  id: LowcodeId
  /** 租户 ID */
  tenantId?: string
  /** 模型编码 */
  code: string
  /** 模型名称 */
  name: string
  /** 物理表名 */
  physicalTable?: string
  /** 描述 */
  description?: string
  /** 状态（草稿/已发布） */
  status?: string | number
  /** 业务版本号 */
  version?: number
  /** 乐观锁版本号（更新时通过请求 version 回传） */
  lockVersion?: number
  /** 字段列表 */
  fields?: LowcodeDataModelFieldDTO[]
  /** 关系列表 */
  relations?: LowcodeDataModelRelationDTO[]
  /** 创建时间 */
  createTime?: string
  /** 更新时间 */
  updateTime?: string
}

/** 数据模型创建/更新请求 */
export interface LowcodeDataModelRequest {
  /** 模型编码 */
  code: string
  /** 模型名称 */
  name: string
  /** 物理表名 */
  physicalTable?: string
  /** 描述 */
  description?: string
  /** 字段列表 */
  fields: LowcodeDataModelFieldDTO[]
  /** 关系列表 */
  relations: LowcodeDataModelRelationDTO[]
  /** 乐观锁版本号（更新时必填，取详情 DTO 的 lockVersion） */
  version?: number
}

/** 数据模型分页查询参数 */
export interface LowcodeDataModelQuery {
  /** 关键字（编码/名称模糊） */
  keyword?: string
  /** 状态过滤 */
  status?: string | number
  /** 页码（从 1 开始） */
  pageNum?: number
  /** 每页条数 */
  pageSize?: number
}

/** 数据模型分页响应（兼容 records 与 list 两种字段口径） */
export interface LowcodeDataModelPage {
  /** 当前页记录（records 口径） */
  records?: LowcodeDataModelDTO[]
  /** 当前页记录（list 口径） */
  list?: LowcodeDataModelDTO[]
  /** 总记录数 */
  total?: number
  /** 当前页码 */
  pageNum?: number
  /** 每页条数 */
  pageSize?: number
  /** 总页数 */
  pages?: number
}

/** 数据模型 DDL 预览结果 */
export interface LowcodeDataModelDdlDTO {
  /** MySQL 建表语句 */
  mysql: string
  /** PostgreSQL 建表语句 */
  postgresql: string
}

/** 数据模型导出结果 */
export interface LowcodeDataModelExportDTO {
  /** 模型列表 */
  models: LowcodeDataModelDTO[]
}

/** 低代码应用模板实例化结果 */
export interface LowcodeAppInstantiateResult {
  /** 应用模板键 */
  templateKey: string
  /** 创建的数据模型列表 */
  models: LowcodeDataModelDTO[]
  /** 创建的表单列表 */
  forms: Array<Record<string, unknown>>
  /** 创建的页面列表 */
  pages: Array<Record<string, unknown>>
}

/** 查询低代码应用模板（模型 + 表单 + 页面资产包） */
export function listLowcodeAppTemplates(): Promise<LowcodeTemplateDTO[]> {
  return get<LowcodeTemplateDTO[]>('/admin-api/v1/lowcode/app-templates')
}

/** 按模板键一键实例化应用模板 */
export function instantiateLowcodeAppTemplate(key: string): Promise<LowcodeAppInstantiateResult> {
  return post<LowcodeAppInstantiateResult>(`/admin-api/v1/lowcode/app-templates/${encodeURIComponent(key)}/instantiate`)
}

/** 分页查询数据模型列表 */
export function listLowcodeDataModels(query: LowcodeDataModelQuery = {}): Promise<LowcodeDataModelPage> {
  return get<LowcodeDataModelPage>('/admin-api/v1/lowcode/data-models', query as unknown as Record<string, unknown>)
}

/** 创建数据模型 */
export function createLowcodeDataModel(payload: LowcodeDataModelRequest): Promise<LowcodeDataModelDTO> {
  return post<LowcodeDataModelDTO>('/admin-api/v1/lowcode/data-models', payload)
}

/** 按主键查询数据模型 */
export function getLowcodeDataModel(id: LowcodeId): Promise<LowcodeDataModelDTO> {
  return get<LowcodeDataModelDTO>(`/admin-api/v1/lowcode/data-models/${id}`)
}

/** 更新数据模型 */
export function updateLowcodeDataModel(id: LowcodeId, payload: LowcodeDataModelRequest): Promise<LowcodeDataModelDTO> {
  return put<LowcodeDataModelDTO>(`/admin-api/v1/lowcode/data-models/${id}`, payload)
}

/** 删除数据模型 */
export function deleteLowcodeDataModel(id: LowcodeId): Promise<void> {
  return del<void>(`/admin-api/v1/lowcode/data-models/${id}`)
}

/** 发布数据模型 */
export function publishLowcodeDataModel(id: LowcodeId): Promise<LowcodeDataModelDTO> {
  return post<LowcodeDataModelDTO>(`/admin-api/v1/lowcode/data-models/${id}/publish`)
}

/** 预览数据模型 DDL（MySQL / PostgreSQL） */
export function previewLowcodeDataModelDdl(id: LowcodeId): Promise<LowcodeDataModelDdlDTO> {
  return post<LowcodeDataModelDdlDTO>(`/admin-api/v1/lowcode/data-models/${id}/ddl-preview`)
}

/** 导出数据模型（JSON） */
export function exportLowcodeDataModels(): Promise<LowcodeDataModelExportDTO> {
  return get<LowcodeDataModelExportDTO>('/admin-api/v1/lowcode/data-models/export')
}
