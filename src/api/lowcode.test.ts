/**
 * 低代码平台 API 测试
 * ------------------------------------------------------------------
 * 断言 17 个端点（/admin-api/v1/lowcode）的 HTTP 方法、路径与参数：
 * 表单 schema 8 个（列表/创建/按编码/按ID/更新/删除/发布/取消发布），
 * 页面 schema 9 个（列表/创建/已发布清单/按编码/按ID/更新/删除/发布/取消发布）。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const request = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
}))

vi.mock('@/utils/request', () => request)

import {
  createFormSchema,
  createPageSchema,
  deleteFormSchema,
  deletePageSchema,
  getFormSchema,
  getFormSchemaByCode,
  getPageSchema,
  getPageSchemaByCode,
  listFormSchemas,
  listPageSchemas,
  listPublishedPages,
  publishFormSchema,
  publishPageSchema,
  unpublishFormSchema,
  unpublishPageSchema,
  updateFormSchema,
  updatePageSchema,
} from './lowcode'

describe('低代码表单 schema API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('列表查询透传分页与过滤参数', () => {
    listFormSchemas({ page: 2, size: 50, keyword: '客户', status: 1 })
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms', {
      page: 2,
      size: 50,
      keyword: '客户',
      status: 1,
    })
  })

  it('列表查询缺省参数为空对象', () => {
    listFormSchemas()
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms', {})
  })

  it('创建/更新/删除/发布/取消发布路径与方法正确', () => {
    const payload = { code: 'customer_form', name: '客户信息', schemaJson: '{}', description: 'd' }
    createFormSchema(payload)
    updateFormSchema(7, payload)
    deleteFormSchema(7)
    publishFormSchema(7)
    unpublishFormSchema(7)

    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms', payload)
    expect(request.put).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/7', payload)
    expect(request.del).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/7')
    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/7/publish')
    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/7/unpublish')
  })

  it('按 ID 与按编码查询路径正确，编码做 URL 编码', () => {
    getFormSchema(9)
    getFormSchemaByCode('customer/form 01')
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/9')
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/by-code/customer%2Fform%2001')
  })
})

describe('低代码页面 schema API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('列表与已发布清单路径正确', () => {
    listPageSchemas({ page: 1, size: 20 })
    listPublishedPages()
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages', { page: 1, size: 20 })
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/published')
  })

  it('创建/更新/删除/发布/取消发布路径与方法正确', () => {
    const payload = {
      code: 'customer_page',
      name: '客户列表',
      routePath: '/lowcode/render/customer_page',
      icon: 'User',
      perms: 'lowcode:page:read',
      schemaJson: '{}',
      description: 'd',
    }
    createPageSchema(payload)
    updatePageSchema(3, payload)
    deletePageSchema(3)
    publishPageSchema(3)
    unpublishPageSchema(3)

    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages', payload)
    expect(request.put).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/3', payload)
    expect(request.del).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/3')
    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/3/publish')
    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/3/unpublish')
  })

  it('按 ID 与按编码查询路径正确', () => {
    getPageSchema(4)
    getPageSchemaByCode('customer page')
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/4')
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/by-code/customer%20page')
  })
})
