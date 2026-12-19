/**
 * 低代码运行期数据源适配器测试
 * ------------------------------------------------------------------
 * 验证同源白名单校验、分页参数映射、分页响应归一化与 CRUD 路径占位替换。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const requestMock = vi.hoisted(() => vi.fn())
vi.mock('@/utils/request', () => ({ request: requestMock }))

import { buildLowcodeApi } from '../lowcodeDataSource'

describe('buildLowcodeApi', () => {
  beforeEach(() => {
    requestMock.mockReset()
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
    requestMock.mockResolvedValue(null)
    const api = buildLowcodeApi({
      baseUrl: '/admin-api/v1/customers',
      operations: {
        update: { url: '/admin-api/v1/customers/{id}', method: 'PATCH' },
        remove: { url: '/admin-api/v1/customers/{id}/delete', method: 'DELETE' },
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
