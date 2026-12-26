/**
 * 工作流 API（workflow.ts）单元测试
 * ------------------------------------------------------------------
 * 覆盖：
 * - 实例详情接口走注册路由 /admin-api/v1/workflows/instances/{id}
 * - 办理任务与发起流程对低代码表单数据 formData 的透传
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const request = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}))

vi.mock('@/utils/request', () => request)

import { completeTask, getWorkflowInstanceDetail, startWorkflowInstance } from './workflow'

describe('getWorkflowInstanceDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requests the registered instance detail route', () => {
    getWorkflowInstanceDetail(123)

    expect(request.get).toHaveBeenCalledWith('/admin-api/v1/workflows/instances/123')
  })
})

describe('completeTask', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('未传 formData 时请求体不包含 formData', () => {
    completeTask(7, '同意')

    expect(request.post).toHaveBeenCalledWith('/api/v1/workflows/tasks/7/complete', { comment: '同意' })
  })

  it('传入 formData 时原样透传 JSON 字符串', () => {
    completeTask(7, undefined, '{"days":3}')

    expect(request.post).toHaveBeenCalledWith('/api/v1/workflows/tasks/7/complete', {
      comment: undefined,
      formData: '{"days":3}',
    })
  })
})

describe('startWorkflowInstance', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('payload 支持透传 formData 并保留 contextJson', () => {
    startWorkflowInstance('leave-approval', {
      businessKey: 'BK-001',
      contextJson: '{"days":3}',
      formData: '{"days":3}',
    })

    expect(request.post).toHaveBeenCalledWith('/api/v1/workflows/leave-approval/instances', {
      businessKey: 'BK-001',
      contextJson: '{"days":3}',
      formData: '{"days":3}',
    })
  })
})
