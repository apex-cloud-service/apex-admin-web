/**
 * 工作流设计器 E2E（C6 / LC-M2）
 * ------------------------------------------------------------------
 * 覆盖：按 ?id= 加载流程定义渲染节点，新增节点并编辑节点 formCode，
 * 校验/保存/发布按钮调用对应后端接口（全部经 page.route 打桩，不依赖真实后端）。
 * 路由 /workflow/designer 为静态隐藏路由（无需菜单权限），仍覆盖权限接口返回工作流权限码以防守卫变化。
 */
import { expect, test } from '@playwright/test'
import { loginViaForm, mockBackend, ok } from './helpers'

/** 工作流定义查询 DTO 夹具（与后端 WorkflowDefinitionDTO 对齐） */
const DEFINITION = {
  id: 1,
  code: 'leave-approval',
  name: '请假审批',
  description: '请假流程',
  version: 1,
  enabled: false,
  status: 'DRAFT',
  formCode: 'leave_form',
  nodes: [
    { nodeId: 'start', nodeType: 'START', nodeName: '开始' },
    {
      nodeId: 'approval_1',
      nodeType: 'APPROVAL',
      nodeName: '部门审批',
      approverType: 'SPECIFIED_USER',
      approverValue: '200',
      approvalStrategy: 'SINGLE',
    },
    { nodeId: 'end', nodeType: 'END', nodeName: '结束' },
  ],
  edges: [
    { edgeId: 'edge_1', sourceNodeId: 'start', targetNodeId: 'approval_1' },
    { edgeId: 'edge_2', sourceNodeId: 'approval_1', targetNodeId: 'end' },
  ],
}

/** 覆盖权限接口，返回工作流定义相关权限码 */
async function mockWorkflowPermissions(page: Parameters<typeof mockBackend>[0]): Promise<void> {
  const permissions = [
    'workflow:definition:list',
    'workflow:definition:create',
    'workflow:definition:update',
    'workflow:definition:publish',
  ].map((code, idx) => ({ id: idx + 1, code, name: code }))
  await page.route(/\/api\/v1\/auth\/permissions\/my/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: ok(permissions) }),
  )
}

test.describe('工作流设计器', () => {
  test('按 id 加载节点，新增节点/编辑 formCode，校验、保存与发布调用后端', async ({ page }) => {
    await mockBackend(page)
    await mockWorkflowPermissions(page)

    const calls: string[] = []
    let savedPayload: Record<string, unknown> | null = null

    await page.route(/\/api\/v2\/workflow-definitions\/1(\?.*)?$/, (route) => {
      if (route.request().method() === 'PUT') {
        savedPayload = route.request().postDataJSON() as Record<string, unknown>
        calls.push('PUT /workflow-definitions/1')
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: ok({
            id: 1,
            workflowCode: DEFINITION.code,
            workflowName: String(savedPayload?.workflowName ?? DEFINITION.name),
            dagJson: String(savedPayload?.dagJson ?? ''),
            version: 1,
            enabled: 0,
            status: 'DRAFT',
          }),
        })
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: ok(DEFINITION) })
    })
    await page.route(/\/api\/v2\/workflow-definitions\/1\/validate$/, (route) => {
      calls.push('POST /workflow-definitions/1/validate')
      return route.fulfill({ status: 200, contentType: 'application/json', body: ok(null) })
    })
    await page.route(/\/api\/v2\/workflow-definitions\/1\/publish$/, (route) => {
      calls.push('POST /workflow-definitions/1/publish')
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({
          id: 1,
          workflowCode: DEFINITION.code,
          workflowName: DEFINITION.name,
          dagJson: '',
          version: 2,
          enabled: 1,
          status: 'PUBLISHED',
        }),
      })
    })
    await page.route(/\/admin-api\/v1\/lowcode\/forms\/published$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok([{ code: 'leave_form', name: '请假单', version: 1, releaseVersion: 1 }]),
      }),
    )

    await loginViaForm(page)
    await page.goto('/workflow/designer?id=1')

    // 加载定义并渲染画布节点与连线
    await expect(page.getByTestId('workflow-canvas-node-start')).toBeVisible()
    await expect(page.getByTestId('workflow-canvas-node-approval_1')).toBeVisible()
    await expect(page.getByTestId('workflow-canvas-node-end')).toBeVisible()
    await expect(page.getByTestId('workflow-edge-item-edge_1')).toBeVisible()
    await expect(page.getByTestId('workflow-edge-item-edge_2')).toBeVisible()

    // 新增审批节点（自动选中）并编辑节点 formCode
    await page.getByTestId('workflow-add-approval').click()
    const newNode = page.getByTestId('workflow-canvas-node-approval_2')
    await expect(newNode).toBeVisible()
    await newNode.click()
    await page.getByTestId('node-form-code').fill('leave_form')

    // 校验
    await page.getByTestId('workflow-validate-btn').click()
    await expect.poll(() => calls.includes('POST /workflow-definitions/1/validate')).toBe(true)
    await expect(page.getByText('流程校验通过')).toBeVisible()

    // 保存（PUT）：校验 dagJson 包含新节点及其 formCode
    await page.getByTestId('workflow-save-btn').click()
    await expect.poll(() => savedPayload).not.toBeNull()
    expect(savedPayload).toMatchObject({ workflowName: '请假审批', formCode: 'leave_form' })
    const dag = JSON.parse(String(savedPayload?.dagJson)) as {
      nodes: Array<{ nodeId: string; formCode?: string }>
      edges: unknown[]
    }
    expect(dag.nodes.find((node) => node.nodeId === 'approval_2')?.formCode).toBe('leave_form')
    expect(dag.edges).toHaveLength(2)
    await expect(page.getByText('流程定义已保存')).toBeVisible()

    // 发布：确认后先保存再 publish
    await page.getByTestId('workflow-publish-btn').click()
    await page.locator('.el-message-box').getByRole('button', { name: '确定', exact: true }).click()
    await expect.poll(() => calls.includes('POST /workflow-definitions/1/publish')).toBe(true)
    await expect(page.getByText('流程已发布')).toBeVisible()
  })
})
