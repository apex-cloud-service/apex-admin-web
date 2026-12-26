/**
 * 工作流设计器测试
 * ------------------------------------------------------------------
 * 覆盖 LC-M2 最小完整闭环：
 * - 按 ?id= 加载流程定义并渲染节点/连线/JSON；?code= 先查编码再加载详情
 * - 新增/删除节点，连线新增/删除
 * - 属性面板编辑节点字段（名称、formCode、审批人类型、nodeId 重命名联动连线）
 * - 高级 JSON 合法时同步图模型，非法时提示且不覆盖草稿、保存被拦截
 * - 校验调用 validateWorkflowDefinition，保存走 update/create，发布先保存再 publish
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  route: { query: {} as Record<string, unknown> },
  listWorkflowDefinitions: vi.fn(),
  getWorkflowDefinition: vi.fn(),
  createWorkflowDefinition: vi.fn(),
  updateWorkflowDefinition: vi.fn(),
  validateWorkflowDefinition: vi.fn(),
  publishWorkflowDefinition: vi.fn(),
  listPublishedForms: vi.fn(),
  showError: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
  confirm: vi.fn().mockResolvedValue('confirm'),
}))

vi.mock('vue-router', () => ({
  useRoute: () => mocks.route,
  useRouter: () => ({ push: mocks.push }),
}))
vi.mock('@/api/workflow', () => ({
  listWorkflowDefinitions: mocks.listWorkflowDefinitions,
  getWorkflowDefinition: mocks.getWorkflowDefinition,
  createWorkflowDefinition: mocks.createWorkflowDefinition,
  updateWorkflowDefinition: mocks.updateWorkflowDefinition,
  validateWorkflowDefinition: mocks.validateWorkflowDefinition,
  publishWorkflowDefinition: mocks.publishWorkflowDefinition,
}))
vi.mock('@/api/lowcode', () => ({ listPublishedForms: mocks.listPublishedForms }))
vi.mock('@/utils/request', () => ({ showError: mocks.showError }))
vi.mock('element-plus/es/components/message-box/index.mjs', () => ({
  ElMessageBox: { confirm: mocks.confirm },
}))
vi.mock('element-plus/es/components/message/index.mjs', () => ({
  ElMessage: { success: mocks.success, warning: mocks.warning, error: mocks.error },
}))

import WorkflowDesigner from '../designer/index.vue'

/** 输入桩：支持 v-model 与 textarea */
const ElInputStub = defineComponent({
  name: 'ElInput',
  props: {
    modelValue: { type: [String, Number], default: '' },
    type: { type: String, default: 'text' },
    disabled: { type: Boolean, default: false },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () => {
      const value = props.modelValue == null ? '' : String(props.modelValue)
      if (props.type === 'textarea') {
        return h('textarea', {
          value,
          disabled: props.disabled,
          onInput: (event: Event) => emit('update:modelValue', (event.target as HTMLTextAreaElement).value),
        })
      }
      return h('input', {
        value,
        disabled: props.disabled,
        onInput: (event: Event) => emit('update:modelValue', (event.target as HTMLInputElement).value),
      })
    }
  },
})

/** 下拉桩：支持 v-model 与 data-testid 透传 */
const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: { modelValue: { type: [String, Number, Array], default: '' } },
  emits: ['update:modelValue'],
  setup(_, { slots }) {
    return () => h('div', { class: 'el-select-stub' }, slots.default?.())
  },
})

/** 选项桩 */
const ElOptionStub = defineComponent({
  name: 'ElOption',
  props: { label: { type: String, default: '' }, value: { type: String, default: '' } },
  setup(props) {
    return () => h('span', { class: 'el-option-stub' }, props.label)
  },
})

/** 页头桩：渲染标题与 content/extra 插槽 */
const ElPageHeaderStub = defineComponent({
  name: 'ElPageHeader',
  props: { title: { type: String, default: '' } },
  setup(props, { slots }) {
    return () => h('div', { class: 'page-header-stub' }, [h('span', props.title), slots.content?.(), slots.extra?.()])
  },
})

const STUBS = {
  'el-page-header': ElPageHeaderStub,
  'el-button': { template: '<button><slot /></button>' },
  'el-input': ElInputStub,
  'el-select': ElSelectStub,
  'el-option': ElOptionStub,
  'el-tag': { template: '<span><slot /></span>' },
  'el-alert': {
    props: ['title', 'description'],
    template: '<div class="alert-stub">{{ title }}|{{ description }}</div>',
  },
}

/** 流程定义查询 DTO 夹具（含三个节点与两条连线） */
const DEFINITION_INFO = {
  id: 1,
  code: 'leave-approval',
  name: '请假审批',
  description: '请假流程',
  version: 1,
  status: 'DRAFT',
  enabled: false,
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

/** 挂载设计器并设置路由 query */
function mountDesigner(query: Record<string, unknown> = {}) {
  mocks.route.query = query
  return mount(WorkflowDesigner, { global: { stubs: STUBS } })
}

/** 读取高级 JSON textarea 当前文本并解析 */
function readJson(wrapper: ReturnType<typeof mount>): {
  nodes: Array<Record<string, unknown>>
  edges: Array<Record<string, unknown>>
} {
  const textarea = wrapper.find('[data-testid="workflow-json-editor"]').element as HTMLTextAreaElement
  return JSON.parse(textarea.value)
}

/** 按 data-testid 查找下拉组件 */
function findSelect(wrapper: ReturnType<typeof mount>, testId: string) {
  return wrapper.findAllComponents(ElSelectStub).find((item) => item.attributes('data-testid') === testId)
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.route.query = {}
  mocks.getWorkflowDefinition.mockResolvedValue(DEFINITION_INFO)
  mocks.listWorkflowDefinitions.mockResolvedValue({ list: [{ id: 1 }], total: 1 })
  mocks.createWorkflowDefinition.mockResolvedValue({
    id: 9,
    workflowCode: 'new-flow',
    workflowName: '新流程',
    version: 1,
    dagJson: '{}',
    enabled: 0,
    status: 'DRAFT',
  })
  mocks.updateWorkflowDefinition.mockResolvedValue({
    id: 1,
    workflowCode: 'leave-approval',
    workflowName: '请假审批',
    version: 2,
    dagJson: '{}',
    enabled: 0,
    status: 'DRAFT',
  })
  mocks.publishWorkflowDefinition.mockResolvedValue({
    id: 1,
    workflowCode: 'leave-approval',
    workflowName: '请假审批',
    version: 2,
    dagJson: '{}',
    enabled: 0,
    status: 'PUBLISHED',
  })
  mocks.validateWorkflowDefinition.mockResolvedValue(undefined)
  mocks.listPublishedForms.mockResolvedValue([{ code: 'leave_form', name: '请假单', version: 1, releaseVersion: 1 }])
  mocks.confirm.mockResolvedValue('confirm')
})

describe('工作流设计器', () => {
  it('按 ?id= 加载流程定义并渲染节点、连线与 JSON', async () => {
    const wrapper = mountDesigner({ id: '1' })
    await flushPromises()

    expect(mocks.getWorkflowDefinition).toHaveBeenCalledWith(1)
    expect(mocks.listPublishedForms).toHaveBeenCalled()
    expect(wrapper.find('[data-testid="workflow-canvas-node-start"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="workflow-canvas-node-approval_1"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="workflow-canvas-node-end"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="workflow-edge-item-edge_1"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="workflow-edge-item-edge_2"]').exists()).toBe(true)

    const json = readJson(wrapper)
    expect(json.nodes.map((node) => node.nodeId)).toEqual(['start', 'approval_1', 'end'])
    expect(json.edges).toHaveLength(2)
  })

  it('按 ?code= 先查询编码对应 ID 再加载详情', async () => {
    const wrapper = mountDesigner({ code: 'leave-approval' })
    await flushPromises()

    expect(mocks.listWorkflowDefinitions).toHaveBeenCalledWith({
      workflowCode: 'leave-approval',
      pageNum: 1,
      pageSize: 1,
    })
    expect(mocks.getWorkflowDefinition).toHaveBeenCalledWith(1)
    expect(wrapper.find('[data-testid="workflow-canvas-node-approval_1"]').exists()).toBe(true)
  })

  it('新增节点与删除节点并同步 definitionJson', async () => {
    const wrapper = mountDesigner()
    await flushPromises()

    await wrapper.find('[data-testid="workflow-add-approval"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="workflow-canvas-node-approval_1"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="workflow-node-item-approval_1"]').exists()).toBe(true)
    let json = readJson(wrapper)
    expect(json.nodes).toHaveLength(1)
    expect(json.nodes[0]).toMatchObject({
      nodeId: 'approval_1',
      nodeType: 'APPROVAL',
      approverType: 'SPECIFIED_USER',
      approvalStrategy: 'SINGLE',
    })
    // 坐标仅前端布局，不写入 definitionJson
    expect(json.nodes[0]).not.toHaveProperty('position')

    await wrapper.find('[data-testid="workflow-remove-node-approval_1"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="workflow-canvas-node-approval_1"]').exists()).toBe(false)
    json = readJson(wrapper)
    expect(json.nodes).toHaveLength(0)
  })

  it('属性面板编辑节点名称、formCode、审批人类型并支持 nodeId 重命名联动连线', async () => {
    const wrapper = mountDesigner({ id: '1' })
    await flushPromises()

    await wrapper.find('[data-testid="workflow-canvas-node-approval_1"]').trigger('click')
    await flushPromises()

    await wrapper.find('[data-testid="node-name-input"]').setValue('经理审批')
    await wrapper.find('[data-testid="node-form-code"]').setValue('leave_form')
    const approverSelect = findSelect(wrapper, 'node-approver-type-select')
    expect(approverSelect).toBeTruthy()
    approverSelect!.vm.$emit('update:modelValue', 'INITIATOR')
    await flushPromises()

    let json = readJson(wrapper)
    let approval = json.nodes.find((node) => node.nodeId === 'approval_1')
    expect(approval).toMatchObject({
      nodeName: '经理审批',
      formCode: 'leave_form',
      approverType: 'INITIATOR',
    })

    await wrapper.find('[data-testid="node-id-input"]').setValue('approval_mgr')
    await flushPromises()
    json = readJson(wrapper)
    expect(json.nodes.some((node) => node.nodeId === 'approval_mgr')).toBe(true)
    approval = json.nodes.find((node) => node.nodeId === 'approval_mgr')
    expect(approval?.nodeName).toBe('经理审批')
    expect(json.edges[0].targetNodeId).toBe('approval_mgr')
    expect(wrapper.find('[data-testid="workflow-canvas-node-approval_mgr"]').exists()).toBe(true)
  })

  it('连线支持新增与删除并同步 definitionJson', async () => {
    const wrapper = mountDesigner({ id: '1' })
    await flushPromises()

    const sourceSelect = findSelect(wrapper, 'edge-source-select')
    const targetSelect = findSelect(wrapper, 'edge-target-select')
    expect(sourceSelect).toBeTruthy()
    expect(targetSelect).toBeTruthy()
    sourceSelect!.vm.$emit('update:modelValue', 'start')
    targetSelect!.vm.$emit('update:modelValue', 'end')
    await flushPromises()
    await wrapper.find('[data-testid="edge-condition-input"]').setValue('#days > 3')
    await wrapper.find('[data-testid="edge-add-btn"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-testid="workflow-edge-item-edge_3"]').exists()).toBe(true)
    let json = readJson(wrapper)
    expect(json.edges).toHaveLength(3)
    expect(json.edges[2]).toMatchObject({
      edgeId: 'edge_3',
      sourceNodeId: 'start',
      targetNodeId: 'end',
      condition: '#days > 3',
    })

    await wrapper.find('[data-testid="workflow-remove-edge-edge_3"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="workflow-edge-item-edge_3"]').exists()).toBe(false)
    json = readJson(wrapper)
    expect(json.edges).toHaveLength(2)
  })

  it('高级 JSON：合法时同步图模型，非法时提示且不覆盖草稿并拦截保存', async () => {
    const wrapper = mountDesigner({ id: '1' })
    await flushPromises()
    const editor = wrapper.find('[data-testid="workflow-json-editor"]')

    await editor.setValue(
      JSON.stringify({
        nodes: [{ nodeId: 'only', nodeType: 'START', nodeName: '新开始' }],
        edges: [],
      }),
    )
    await flushPromises()
    expect(wrapper.find('[data-testid="workflow-canvas-node-only"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="workflow-json-error"]').exists()).toBe(false)

    await editor.setValue('{bad json')
    await flushPromises()
    expect(wrapper.find('[data-testid="workflow-json-error"]').exists()).toBe(true)
    // 非法 JSON 不覆盖草稿
    expect(wrapper.find('[data-testid="workflow-canvas-node-only"]').exists()).toBe(true)

    await wrapper.find('[data-testid="workflow-save-btn"]').trigger('click')
    await flushPromises()
    expect(mocks.updateWorkflowDefinition).not.toHaveBeenCalled()
    expect(mocks.error).toHaveBeenCalled()
  })

  it('校验、保存与发布调用对应接口', async () => {
    const wrapper = mountDesigner({ id: '1' })
    await flushPromises()

    await wrapper.find('[data-testid="workflow-validate-btn"]').trigger('click')
    await flushPromises()
    expect(mocks.validateWorkflowDefinition).toHaveBeenCalledWith(1)
    expect(mocks.success).toHaveBeenCalledWith('流程校验通过')

    await wrapper.find('[data-testid="workflow-save-btn"]').trigger('click')
    await flushPromises()
    expect(mocks.updateWorkflowDefinition).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        workflowName: '请假审批',
        formCode: 'leave_form',
        dagJson: expect.any(String),
      }),
    )
    expect(mocks.success).toHaveBeenCalledWith('流程定义已保存')

    await wrapper.find('[data-testid="workflow-publish-btn"]').trigger('click')
    await flushPromises()
    expect(mocks.confirm).toHaveBeenCalled()
    expect(mocks.publishWorkflowDefinition).toHaveBeenCalledWith(1)
    expect(mocks.success).toHaveBeenCalledWith('流程已发布')
  })

  it('无 ID 新建态保存走 createWorkflowDefinition', async () => {
    const wrapper = mountDesigner()
    await flushPromises()

    await wrapper.find('[data-testid="workflow-code"]').setValue('new-flow')
    await wrapper.find('[data-testid="workflow-name"]').setValue('新流程')
    await wrapper.find('[data-testid="workflow-add-start"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-testid="workflow-save-btn"]').trigger('click')
    await flushPromises()

    expect(mocks.createWorkflowDefinition).toHaveBeenCalledWith(
      expect.objectContaining({
        workflowCode: 'new-flow',
        workflowName: '新流程',
        dagJson: expect.stringContaining('"nodeType": "START"'),
      }),
    )
    expect(mocks.success).toHaveBeenCalledWith('流程定义已创建')
  })
})
