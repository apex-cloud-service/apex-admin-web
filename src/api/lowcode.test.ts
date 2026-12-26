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
  clearLowcodePublishedCache,
  cloneFormSchema,
  clonePageSchema,
  createFormSchema,
  createLowcodeDataModel,
  createPageSchema,
  deleteFormSchema,
  deleteLowcodeDataModel,
  deletePageSchema,
  diffFormReleases,
  diffPageReleases,
  exportLowcodeDataModels,
  exportLowcodeSchemas,
  getFormRelease,
  getFormSchema,
  getFormSchemaByCode,
  getLowcodeDataModel,
  getPageRelease,
  getPageSchema,
  getPageSchemaByCode,
  importLowcodeSchemas,
  listFormReleases,
  listFormSchemas,
  listLowcodeDataModels,
  listLowcodeTemplates,
  listPageReleases,
  listPageSchemas,
  listPublishedForms,
  listPublishedPages,
  previewLowcodeDataModelDdl,
  proxyLowcodeDataSource,
  publishFormSchema,
  publishLowcodeDataModel,
  publishPageSchema,
  rollbackFormSchema,
  rollbackPageSchema,
  unpublishFormSchema,
  unpublishPageSchema,
  updateFormSchema,
  updateLowcodeDataModel,
  updatePageSchema,
  validateFormSchema,
  validatePageSchema,
} from './lowcode'

beforeEach(() => {
  clearLowcodePublishedCache()
})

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

  it('已发布页面按 releaseVersion 复用缓存，版本变化后刷新', async () => {
    request.get.mockResolvedValueOnce({ id: 1, releaseVersion: 2, schemaJson: '{"v":2}' })
    const first = await getPageSchemaByCode('customer_page')
    request.get.mockResolvedValueOnce({ id: 1, releaseVersion: 2, schemaJson: '{"v":2}' })
    const second = await getPageSchemaByCode('customer_page')
    expect(second).toBe(first)
    expect(request.get).toHaveBeenCalledTimes(2)

    request.get.mockResolvedValueOnce({ id: 1, releaseVersion: 3, schemaJson: '{"v":3}' })
    const third = await getPageSchemaByCode('customer_page')
    expect(third).not.toBe(first)
    expect(third.releaseVersion).toBe(3)
  })

  it('已发布表单按 releaseVersion 复用缓存', async () => {
    request.get.mockResolvedValueOnce({ id: 1, releaseVersion: 1, schemaJson: '{"v":1}' })
    const first = await getFormSchemaByCode('customer_form')
    request.get.mockResolvedValueOnce({ id: 1, releaseVersion: 1, schemaJson: '{"v":1}' })
    const second = await getFormSchemaByCode('customer_form')
    expect(second).toBe(first)
  })
})

describe('低代码发布/校验/模板/导入导出 API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('发布前校验与已发布表单清单路径正确', () => {
    validateFormSchema(7)
    validatePageSchema(8)
    listPublishedForms()
    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/7/validate')
    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/8/validate')
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/published')
  })

  it('发布历史列表/快照/差异/回滚路径与参数正确', () => {
    listFormReleases(7)
    getFormRelease(7, 3)
    diffFormReleases(7, 2, 3)
    rollbackFormSchema(7, 3)
    listPageReleases(8)
    getPageRelease(8, 5)
    diffPageReleases(8, 4, 5)
    rollbackPageSchema(8, 5)

    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/7/releases')
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/7/releases/3')
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/7/releases/diff', { from: 2, to: 3 })
    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/7/rollback/3')
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/8/releases')
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/8/releases/5')
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/8/releases/diff', { from: 4, to: 5 })
    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/8/rollback/5')
  })

  it('数据源代理按编码与操作名拼接路径并透传载荷', () => {
    const payload = { pathParams: { id: 1 }, queryParams: { a: 'b' }, body: { name: 'x' } }
    proxyLowcodeDataSource('customer api', 'custom:approve', payload)
    expect(request.post).toHaveBeenCalledWith(
      '/admin-api/v1/lowcode/data-sources/by-code/customer%20api/proxy/custom%3Aapprove',
      payload,
    )
    proxyLowcodeDataSource('customer_api', 'list')
    expect(request.post).toHaveBeenLastCalledWith(
      '/admin-api/v1/lowcode/data-sources/by-code/customer_api/proxy/list',
      {},
    )
  })

  it('数据模型接口路径与方法正确', () => {
    listLowcodeDataModels({ keyword: 'cust', status: 0, pageNum: 2, pageSize: 20 })
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/data-models', {
      keyword: 'cust',
      status: 0,
      pageNum: 2,
      pageSize: 20,
    })
    listLowcodeDataModels()
    expect(request.get).toHaveBeenLastCalledWith('/admin-api/v1/lowcode/data-models', {})

    const payload = {
      code: 'customer',
      name: '客户',
      fields: [{ fieldCode: 'name', type: 'string' as const }],
      relations: [{ fieldCode: 'owner_id', targetModelCode: 'user', relationType: 'many-to-one' as const }],
      version: 3,
    }
    createLowcodeDataModel(payload)
    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/data-models', payload)
    getLowcodeDataModel(1)
    expect(request.get).toHaveBeenLastCalledWith('/admin-api/v1/lowcode/data-models/1')
    updateLowcodeDataModel(1, payload)
    expect(request.put).toHaveBeenCalledWith('/admin-api/v1/lowcode/data-models/1', payload)
    deleteLowcodeDataModel(1)
    expect(request.del).toHaveBeenCalledWith('/admin-api/v1/lowcode/data-models/1')
    publishLowcodeDataModel(1)
    expect(request.post).toHaveBeenLastCalledWith('/admin-api/v1/lowcode/data-models/1/publish')
    previewLowcodeDataModelDdl(1)
    expect(request.post).toHaveBeenLastCalledWith('/admin-api/v1/lowcode/data-models/1/ddl-preview')
    exportLowcodeDataModels()
    expect(request.get).toHaveBeenLastCalledWith('/admin-api/v1/lowcode/data-models/export')
  })

  it('克隆、模板、导出与导入路径正确', () => {
    cloneFormSchema(7)
    clonePageSchema(8)
    listLowcodeTemplates()
    exportLowcodeSchemas(['form:a', 'page:b'])
    importLowcodeSchemas({ mode: 'NEW', package: { exportVersion: '1' } })

    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/forms/7/clone')
    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/pages/8/clone')
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/templates')
    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/lowcode/export', { codes: 'form:a,page:b' })
    expect(request.post).toHaveBeenCalledWith('/admin-api/v1/lowcode/import', {
      mode: 'NEW',
      package: { exportVersion: '1' },
    })
  })
})
