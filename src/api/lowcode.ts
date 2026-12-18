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
import type { PageResponse } from '@/types'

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
  id: number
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
  id: number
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
  /** 乐观锁版本号（更新时通过请求参数 version 回传） */
  lockVersion?: number
  /** 状态：0 草稿 / 1 已发布 */
  status: number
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
}

/** 分页查询表单 schema 列表 */
export function listFormSchemas(query: LowCodePageQuery = {}): Promise<PageResponse<FormSchemaDTO>> {
  return get<PageResponse<FormSchemaDTO>>('/admin-api/v1/lowcode/forms', query as unknown as Record<string, unknown>)
}

/** 创建表单 schema */
export function createFormSchema(payload: FormSchemaRequest): Promise<FormSchemaDTO> {
  return post<FormSchemaDTO>('/admin-api/v1/lowcode/forms', payload)
}

/** 按编码查询表单 schema */
export function getFormSchemaByCode(code: string): Promise<FormSchemaDTO> {
  return get<FormSchemaDTO>(`/admin-api/v1/lowcode/forms/by-code/${encodeURIComponent(code)}`)
}

/** 按主键查询表单 schema */
export function getFormSchema(id: number): Promise<FormSchemaDTO> {
  return get<FormSchemaDTO>(`/admin-api/v1/lowcode/forms/${id}`)
}

/** 更新表单 schema */
export function updateFormSchema(id: number, payload: FormSchemaRequest): Promise<FormSchemaDTO> {
  return put<FormSchemaDTO>(`/admin-api/v1/lowcode/forms/${id}`, payload)
}

/** 删除表单 schema */
export function deleteFormSchema(id: number): Promise<void> {
  return del<void>(`/admin-api/v1/lowcode/forms/${id}`)
}

/** 发布表单 schema */
export function publishFormSchema(id: number): Promise<FormSchemaDTO> {
  return post<FormSchemaDTO>(`/admin-api/v1/lowcode/forms/${id}/publish`)
}

/** 取消发布表单 schema */
export function unpublishFormSchema(id: number): Promise<FormSchemaDTO> {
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

/** 按编码查询页面 schema */
export function getPageSchemaByCode(code: string): Promise<PageSchemaDTO> {
  return get<PageSchemaDTO>(`/admin-api/v1/lowcode/pages/by-code/${encodeURIComponent(code)}`)
}

/** 按主键查询页面 schema */
export function getPageSchema(id: number): Promise<PageSchemaDTO> {
  return get<PageSchemaDTO>(`/admin-api/v1/lowcode/pages/${id}`)
}

/** 更新页面 schema */
export function updatePageSchema(id: number, payload: PageSchemaRequest): Promise<PageSchemaDTO> {
  return put<PageSchemaDTO>(`/admin-api/v1/lowcode/pages/${id}`, payload)
}

/** 删除页面 schema */
export function deletePageSchema(id: number): Promise<void> {
  return del<void>(`/admin-api/v1/lowcode/pages/${id}`)
}

/** 发布页面 schema */
export function publishPageSchema(id: number): Promise<PageSchemaDTO> {
  return post<PageSchemaDTO>(`/admin-api/v1/lowcode/pages/${id}/publish`)
}

/** 取消发布页面 schema */
export function unpublishPageSchema(id: number): Promise<PageSchemaDTO> {
  return post<PageSchemaDTO>(`/admin-api/v1/lowcode/pages/${id}/unpublish`)
}
