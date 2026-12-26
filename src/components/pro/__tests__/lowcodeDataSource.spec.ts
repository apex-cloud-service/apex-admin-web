/**
 * 低代码运行期数据源适配器测试
 * ------------------------------------------------------------------
 * 验证同源白名单校验、分页参数映射、分页响应归一化与 CRUD 路径占位替换。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const requestMock = vi.hoisted(() => vi.fn())
const proxyMock = vi.hoisted(() => vi.fn())
vi.mock('@/utils/request', () => ({ request: requestMock }))
vi.mock('@/api/lowcode', () => ({ proxyLowcodeDataSource: proxyMock }))

import { useUserStore } from '@/stores/user'
import { buildLowcodeApi, clearLowcodeDataSourceCache, sendLowcodeOperation } from '../lowcodeDataSource'

/** 设置当前用户权限（已加载完成） */
function grantPermissions(permissions: string[]): void {
  const userStore = useUserStore()
  userStore.permissionsLoaded = true
  userStore.permissions = permissions
}

describe('buildLowcodeApi', () => {
  beforeEach(() => {
    requestMock.mockReset()
    proxyMock.mockReset()
    clearLowcodeDataSourceCache()
    setActivePinia(createPinia())
  })

  it('按 pageParam/sizeParam 映射分页请求并归一化 records 响应', async () => {
    requestMock.mockResolvedValue({ records: [{ id: 1 }], total: 12 })
    const api = buildLowcodeApi({
      baseUrl: '/admin-api/v1/customers',
      pageParam: 'pageNo',
      sizeParam: 'pageSize',
    })

    const result = await api.page?.({ pageNum: 2, pageSize: 5, keyword: '张' })

    expect(requestMock).toHaveBeenCalledWith({
      url: '/admin-api/v1/customers',
      method: 'GET',
      params: { keyword: '张', pageNo: 2, pageSize: 5 },
      data: undefined,
    })
    expect(result).toEqual({ list: [{ id: 1 }], total: 12 })
  })

  it('配置 operations 时按显式地址与方法调用并替换 {id}', async () => {
    grantPermissions(['crm:customer:update', 'crm:customer:remove'])
    requestMock.mockResolvedValue(null)
    const api = buildLowcodeApi({
      baseUrl: '/admin-api/v1/customers',
      operations: {
        update: { url: '/admin-api/v1/customers/{id}', method: 'PATCH', permission: 'crm:customer:update' },
        remove: { url: '/admin-api/v1/customers/{id}/delete', method: 'DELETE', permission: 'crm:customer:remove' },
      },
    })

    await api.update?.(7, { name: '新名称' })
    await api.remove?.(8)

    expect(requestMock).toHaveBeenNthCalledWith(1, {
      url: '/admin-api/v1/customers/7',
      method: 'PATCH',
      params: undefined,
      data: { name: '新名称' },
    })
    expect(requestMock).toHaveBeenNthCalledWith(2, {
      url: '/admin-api/v1/customers/8/delete',
      method: 'DELETE',
      params: undefined,
      data: undefined,
    })
  })

  it('配置了 permission 但当前用户缺少权限时拒绝请求', async () => {
    grantPermissions(['crm:customer:list'])
    const api = buildLowcodeApi({
      baseUrl: '/admin-api/v1/customers',
      operations: {
        create: { url: '/admin-api/v1/customers', method: 'POST', permission: 'crm:customer:create' },
      },
    })

    await expect(api.create?.({ name: '新客户' })).rejects.toThrow('数据源操作缺少权限：crm:customer:create')
    expect(requestMock).not.toHaveBeenCalled()
  })

  it('GET 操作配置 permission 时同样校验权限（未加载权限按 fail-closed 拒绝）', async () => {
    const api = buildLowcodeApi({
      baseUrl: '/admin-api/v1/customers',
      operations: {
        list: { url: '/admin-api/v1/customers', method: 'GET', permission: 'crm:customer:list' },
      },
    })

    await expect(api.list?.()).rejects.toThrow('数据源操作缺少权限：crm:customer:list')
    expect(requestMock).not.toHaveBeenCalled()
  })

  it('写操作未配置 permission 时运行期拒绝', async () => {
    grantPermissions(['crm:customer:create'])
    const api = buildLowcodeApi({
      baseUrl: '/admin-api/v1/customers',
      operations: {
        create: { url: '/admin-api/v1/customers', method: 'POST' },
      },
    })

    await expect(api.create?.({ name: '新客户' })).rejects.toThrow('数据源写操作未配置 permission')
    expect(requestMock).not.toHaveBeenCalled()
  })

  it('未配置 operations 时缺省写操作（POST/PUT/DELETE）因无 permission 被拒绝，GET 仍可调用', async () => {
    requestMock.mockResolvedValue([])
    const api = buildLowcodeApi({ baseUrl: '/admin-api/v1/customers' })

    await expect(api.create?.({})).rejects.toThrow('数据源写操作未配置 permission')
    await expect(api.update?.(1, {})).rejects.toThrow('数据源写操作未配置 permission')
    await expect(api.remove?.(1)).rejects.toThrow('数据源写操作未配置 permission')
    await expect(api.list?.()).resolves.toEqual([])
    expect(requestMock).toHaveBeenCalledTimes(1)
  })

  it('未配置 toggleStatus 时不提供切换方法，列表响应兼容数组', async () => {
    requestMock.mockResolvedValue([{ id: 1 }, { id: 2 }])
    const api = buildLowcodeApi({ baseUrl: '/api/v1/items' })

    expect(api.toggleStatus).toBeUndefined()
    expect(await api.list?.()).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('拒绝外部地址、路径穿越与内部接口', () => {
    expect(() => buildLowcodeApi({ baseUrl: 'https://evil.example/x' })).toThrow('数据源地址不合法')
    expect(() => buildLowcodeApi({ baseUrl: '/api/v1/../internal/x' })).toThrow('数据源地址不合法')
    expect(() => buildLowcodeApi({ baseUrl: '/api/v1/x/internal/y' })).toThrow('数据源地址不合法')
    expect(() => buildLowcodeApi({ baseUrl: 'javascript:alert(1)' })).toThrow('数据源地址不合法')
    expect(() => buildLowcodeApi({ baseUrl: '/other/v1/x' })).toThrow('同源路径')
  })
})

describe('sendLowcodeOperation 服务端代理', () => {
  /** 注册表返回的操作定义 JSON */
  const REGISTRY_DTO = {
    baseUrl: '/admin-api/v1/customers',
    operationsJson: JSON.stringify({
      list: { url: '/admin-api/v1/customers', method: 'GET', permission: 'crm:customer:list' },
      update: { url: '/admin-api/v1/customers/{id}', method: 'PUT', permission: 'crm:customer:update' },
      custom_approve: {
        url: '/admin-api/v1/customers/{id}/approve',
        method: 'POST',
        permission: 'crm:customer:approve',
      },
    }),
  }

  beforeEach(() => {
    requestMock.mockReset()
    proxyMock.mockReset()
    clearLowcodeDataSourceCache()
    setActivePinia(createPinia())
  })

  it('注册表 code 的 GET 操作走代理并传 queryParams', async () => {
    grantPermissions(['crm:customer:list'])
    requestMock.mockResolvedValueOnce(REGISTRY_DTO)
    proxyMock.mockResolvedValueOnce({ list: [], total: 0 })

    const result = await sendLowcodeOperation({ code: 'customer_api' }, 'list', { keyword: '张' })

    expect(requestMock).toHaveBeenCalledWith({
      url: '/admin-api/v1/lowcode/data-sources/by-code/customer_api',
      method: 'GET',
    })
    expect(proxyMock).toHaveBeenCalledWith('customer_api', 'list', {
      pathParams: {},
      queryParams: { keyword: '张' },
      body: undefined,
    })
    expect(result).toEqual({ list: [], total: 0 })
  })

  it('注册表 code 的写操作替换 {id} 为 pathParams 并传 body', async () => {
    grantPermissions(['crm:customer:update', 'crm:customer:approve'])
    requestMock.mockResolvedValue(REGISTRY_DTO)
    proxyMock.mockResolvedValue({ id: 7 })

    await sendLowcodeOperation({ code: 'customer_api' }, 'update', { id: 7, name: '新名称' })
    expect(proxyMock).toHaveBeenLastCalledWith('customer_api', 'update', {
      pathParams: { id: 7 },
      queryParams: undefined,
      body: { id: 7, name: '新名称' },
    })

    await sendLowcodeOperation({ code: 'customer_api' }, 'custom_approve', { id: 8 })
    expect(proxyMock).toHaveBeenLastCalledWith('customer_api', 'custom_approve', {
      pathParams: { id: 8 },
      queryParams: undefined,
      body: { id: 8 },
    })
  })

  it('代理路径仍校验权限，缺少权限时拒绝且不调用代理', async () => {
    grantPermissions(['crm:customer:list'])
    requestMock.mockResolvedValue(REGISTRY_DTO)

    await expect(sendLowcodeOperation({ code: 'customer_api' }, 'update', { id: 7 })).rejects.toThrow(
      '数据源操作缺少权限：crm:customer:update',
    )
    expect(proxyMock).not.toHaveBeenCalled()
  })

  it('代理路径缺少主键参数时显式报错', async () => {
    grantPermissions(['crm:customer:update'])
    requestMock.mockResolvedValue(REGISTRY_DTO)

    await expect(sendLowcodeOperation({ code: 'customer_api' }, 'update', {})).rejects.toThrow('缺少主键参数')
    expect(proxyMock).not.toHaveBeenCalled()
  })

  it('内联 baseUrl 数据源保持直连逻辑，不走代理', async () => {
    requestMock.mockResolvedValue({ ok: true })
    const result = await sendLowcodeOperation(
      {
        baseUrl: '/admin-api/v1/customers',
        operations: { list: { url: '/admin-api/v1/customers', method: 'GET' } },
      },
      'list',
      { keyword: '李' },
    )

    expect(proxyMock).not.toHaveBeenCalled()
    expect(requestMock).toHaveBeenCalledWith({
      url: '/admin-api/v1/customers',
      method: 'GET',
      params: { keyword: '李' },
      data: undefined,
    })
    expect(result).toEqual({ ok: true })
  })
})
