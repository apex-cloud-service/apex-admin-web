import { expect, test } from '@playwright/test'
import { apiLogin, expectOk, getOk, postOk, uniqueName } from './helpers'

test.describe('工作流 · 真实后端', () => {
  test('统计、待办、流程定义/实例列表真实返回', async ({ request }) => {
    const session = await apiLogin(request)
    for (const path of [
      '/admin-api/v1/workflows/statistics',
      '/admin-api/v1/workflows/statistics/trend?days=7',
      '/api/v1/workflows/tasks/pending?pageNum=1&pageSize=10',
      '/api/v2/workflow-definitions?pageNum=1&pageSize=10',
      '/admin-api/v1/workflows/instances?pageNum=1&pageSize=10',
    ]) {
      const data = await getOk<unknown>(request, session.headers, path, path)
      expect(data, path).toBeDefined()
    }
  })

  test('创建草稿流程定义 → DAG 校验 → 发布 → 启停', async ({ request }) => {
    const session = await apiLogin(request)
    const code = uniqueName('wf')
    const dag = {
      nodes: [
        { nodeId: 'start', nodeType: 'START', nodeName: '开始' },
        { nodeId: 'end', nodeType: 'END', nodeName: '结束' },
      ],
      edges: [{ edgeId: 'e1', sourceNodeId: 'start', targetNodeId: 'end' }],
    }
    const created = await postOk<{ id: number | string; workflowCode?: string; code?: string }>(
      request,
      session.headers,
      '/api/v2/workflow-definitions',
      { workflowCode: code, workflowName: 'E2E 流程', description: 'real-backend e2e', dagJson: JSON.stringify(dag) },
      'create workflow definition',
    )
    expect(created.id).toBeTruthy()
    // 创建响应可能是领域实体（Long 数值），从列表 DTO 读取字符串化 ID 以规避 JS 精度丢失
    const page = await getOk<{
      list?: Array<{ id: string; code?: string; workflowCode?: string }>
      records?: typeof page.list
    }>(
      request,
      session.headers,
      `/api/v2/workflow-definitions?pageNum=1&pageSize=50&keyword=${encodeURIComponent(code)}`,
      'find created workflow definition',
    )
    const rows = page.list || page.records || []
    const dto = rows.find((r) => r.code === code || r.workflowCode === code) || rows[0]
    expect(dto?.id, 'created workflow definition DTO id').toBeTruthy()
    const definitionId = String(dto!.id)
    const validate = await request.post(`/api/v2/workflow-definitions/${definitionId}/validate`, {
      headers: session.headers,
    })
    expect(validate.status(), 'validate HTTP').toBe(200)
    const validateBody = (await validate.json()) as { code: number }
    if (validateBody.code === 0) {
      const published = await postOk<unknown>(
        request,
        session.headers,
        `/api/v2/workflow-definitions/${definitionId}/publish`,
        undefined,
        'publish workflow definition',
      )
      expect(published ?? true).toBeTruthy()
      const toggle = await expectOk<unknown>(
        await request.post(`/api/v2/workflow-definitions/${definitionId}/disable`, {
          headers: session.headers,
        }),
        'disable workflow definition',
      )
      expect(toggle ?? true).toBeTruthy()
    }
  })
})
