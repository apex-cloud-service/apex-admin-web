/**
 * 低代码字段选项加载器测试
 * ------------------------------------------------------------------
 * 覆盖静态选项、字典缓存、远程接口权限校验与响应归一化。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const requestMock = vi.hoisted(() => vi.fn())
vi.mock('@/utils/request', () => ({ request: requestMock }))

import { useUserStore } from '@/stores/user'
import { clearLowcodeOptionsCache, loadFieldOptions } from '../lowcodeOptions'

/** 设置当前用户权限 */
function grantPermissions(permissions: string[]): void {
  const userStore = useUserStore()
  userStore.permissionsLoaded = true
  userStore.permissions = permissions
}

describe('loadFieldOptions', () => {
  beforeEach(() => {
    requestMock.mockReset()
    clearLowcodeOptionsCache()
    setActivePinia(createPinia())
  })

  it('静态选项直接返回字段 options', async () => {
    const options = await loadFieldOptions({
      prop: 'status',
      label: '状态',
      control: 'select',
      options: [{ value: '1', label: '启用' }],
    })
    expect(options).toEqual([{ value: '1', label: '启用' }])
    expect(requestMock).not.toHaveBeenCalled()
  })

  it('字典选项按 dictType 读取并缓存', async () => {
    requestMock.mockResolvedValue([
      { dictLabel: '正常', dictValue: '0' },
      { dictLabel: '停用', dictValue: '1' },
    ])
    const field = {
      prop: 'status',
      label: '状态',
      control: 'select' as const,
      optionsSource: { type: 'dict' as const, dictCode: 'sys_status' },
    }
    const first = await loadFieldOptions(field)
    const second = await loadFieldOptions(field)
    expect(first).toEqual([
      { value: '0', label: '正常' },
      { value: '1', label: '停用' },
    ])
    expect(second).toEqual(first)
    expect(requestMock).toHaveBeenCalledTimes(1)
    expect(requestMock).toHaveBeenCalledWith({
      url: '/admin-api/v1/dict/data',
      method: 'GET',
      params: { dictType: 'sys_status' },
    })
  })

  it('远程接口选项校验权限码并按 list 归一化', async () => {
    grantPermissions(['customer:options'])
    requestMock.mockResolvedValue({
      list: [
        { value: 'a', label: 'A区' },
        { value: 'b', name: 'B区' },
      ],
    })
    const options = await loadFieldOptions({
      prop: 'region',
      label: '区域',
      control: 'select',
      optionsSource: {
        type: 'api',
        api: { url: '/admin-api/v1/customers/options', method: 'GET', permission: 'customer:options' },
      },
    })
    expect(options).toEqual([
      { value: 'a', label: 'A区' },
      { value: 'b', label: 'B区' },
    ])
  })

  it('远程接口缺少权限时拒绝加载', async () => {
    grantPermissions([])
    await expect(
      loadFieldOptions({
        prop: 'region',
        label: '区域',
        control: 'select',
        optionsSource: {
          type: 'api',
          api: { url: '/admin-api/v1/customers/options', method: 'GET', permission: 'customer:options' },
        },
      }),
    ).rejects.toThrow('选项加载缺少权限：customer:options')
    expect(requestMock).not.toHaveBeenCalled()
  })

  it('远程接口地址非法时拒绝加载', async () => {
    await expect(
      loadFieldOptions({
        prop: 'region',
        label: '区域',
        control: 'select',
        optionsSource: {
          type: 'api',
          api: { url: 'https://evil.example/options', method: 'GET' },
        },
      }),
    ).rejects.toThrow('选项来源地址不合法')
  })
})
