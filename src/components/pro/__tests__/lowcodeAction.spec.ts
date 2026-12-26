/**
 * 低代码声明式动作执行器测试
 * ------------------------------------------------------------------
 * 覆盖权限校验、二次确认、api/navigate/openForm/startWorkflow/message 执行与失败提示。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const messageMock = vi.hoisted(() => ({
  success: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}))
const confirmMock = vi.hoisted(() => vi.fn())
vi.mock('element-plus', () => ({
  ElMessage: messageMock,
  ElMessageBox: { confirm: confirmMock },
}))

const sendOperationMock = vi.hoisted(() => vi.fn())
vi.mock('../lowcodeDataSource', () => ({ sendLowcodeOperation: sendOperationMock }))

const startWorkflowMock = vi.hoisted(() => vi.fn())
vi.mock('@/api/workflow', () => ({ startWorkflowInstance: startWorkflowMock }))

import { useUserStore } from '@/stores/user'
import { executeLowcodeAction } from '../lowcodeAction'
import type { ActionDef } from '../schema'

/** 设置当前用户权限 */
function grantPermissions(permissions: string[]): void {
  const userStore = useUserStore()
  userStore.permissionsLoaded = true
  userStore.permissions = permissions
}

const dataSource = { baseUrl: '/admin-api/v1/customers' }

describe('executeLowcodeAction', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    messageMock.success.mockReset()
    messageMock.warning.mockReset()
    messageMock.error.mockReset()
    messageMock.info.mockReset()
    confirmMock.mockReset()
    sendOperationMock.mockReset()
    startWorkflowMock.mockReset()
  })

  it('message 动作按级别输出提示', async () => {
    const action: ActionDef = { type: 'message', level: 'success', text: '已完成' }
    const ok = await executeLowcodeAction(action, undefined, {})
    expect(ok).toBe(true)
    expect(messageMock.success).toHaveBeenCalledWith('已完成')
  })

  it('缺少权限时拒绝执行并提示', async () => {
    grantPermissions([])
    const ok = await executeLowcodeAction({ type: 'message', text: 'hi', permission: 'customer:read' }, undefined, {})
    expect(ok).toBe(false)
    expect(messageMock.error).toHaveBeenCalledWith('缺少权限：customer:read')
  })

  it('二次确认取消时不执行动作', async () => {
    confirmMock.mockRejectedValue(new Error('cancel'))
    const ok = await executeLowcodeAction({ type: 'message', text: 'hi', confirm: '确认执行？' }, undefined, {})
    expect(ok).toBe(false)
    expect(messageMock.info).not.toHaveBeenCalled()
  })

  it('api 动作调用数据源操作并触发刷新与成功提示', async () => {
    sendOperationMock.mockResolvedValue({})
    const refresh = vi.fn()
    const row = { id: 7 }
    const ok = await executeLowcodeAction({ type: 'api', operation: 'remove', successMessage: '已删除' }, row, {
      dataSource,
      refresh,
    })
    expect(ok).toBe(true)
    expect(sendOperationMock).toHaveBeenCalledWith(dataSource, 'remove', row)
    expect(refresh).toHaveBeenCalled()
    expect(messageMock.success).toHaveBeenCalledWith('已删除')
  })

  it('api 动作失败时提示错误', async () => {
    sendOperationMock.mockRejectedValue(new Error('后端拒绝'))
    const ok = await executeLowcodeAction({ type: 'api', operation: 'remove' }, { id: 1 }, { dataSource })
    expect(ok).toBe(false)
    expect(messageMock.error).toHaveBeenCalledWith('后端拒绝')
  })

  it('navigate 动作执行站内跳转', async () => {
    const push = vi.fn().mockResolvedValue(undefined)
    const ok = await executeLowcodeAction({ type: 'navigate', path: '/system/user' }, undefined, {
      router: { push } as never,
    })
    expect(ok).toBe(true)
    expect(push).toHaveBeenCalledWith('/system/user')
  })

  it('openForm 动作收集表单数据并按 operation 提交', async () => {
    sendOperationMock.mockResolvedValue({})
    const openForm = vi.fn().mockResolvedValue({ id: 1, name: '新客户' })
    const ok = await executeLowcodeAction(
      { type: 'openForm', formCode: 'customer_form', mode: 'create', operation: 'create' },
      undefined,
      { dataSource, openForm },
    )
    expect(ok).toBe(true)
    expect(openForm).toHaveBeenCalled()
    expect(sendOperationMock).toHaveBeenCalledWith(dataSource, 'create', { id: 1, name: '新客户' })
  })

  it('openForm 取消时返回 false 且不提交', async () => {
    const openForm = vi.fn().mockResolvedValue(null)
    const ok = await executeLowcodeAction(
      { type: 'openForm', formCode: 'customer_form', operation: 'create' },
      undefined,
      { dataSource, openForm },
    )
    expect(ok).toBe(false)
    expect(sendOperationMock).not.toHaveBeenCalled()
  })

  it('startWorkflow 动作按行数据发起流程', async () => {
    startWorkflowMock.mockResolvedValue({ id: 1 })
    const ok = await executeLowcodeAction(
      { type: 'startWorkflow', workflowCode: 'customer_approval' },
      { id: 9, name: '客户A' },
      {},
    )
    expect(ok).toBe(true)
    expect(startWorkflowMock).toHaveBeenCalledWith('customer_approval', {
      businessKey: 'lowcode-9',
      formData: JSON.stringify({ id: 9, name: '客户A' }),
    })
  })
})
