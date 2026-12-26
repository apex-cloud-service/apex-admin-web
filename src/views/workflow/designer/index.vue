<!--
  工作流设计器（C6 可视化流程设计器 / LC-M2 最小完整闭环）
  ------------------------------------------------------------------
  支持三种进入方式：
  - /workflow/designer?id={definitionId}：按主键加载流程定义
  - /workflow/designer?code={workflowCode}：按编码查询后加载
  - 工具栏输入 ID 或编码手动加载；无参数进入新建态
  可视化编辑：
  - 画布（绝对定位节点 + SVG 连线），节点卡片支持指针拖拽调整坐标（坐标仅前端布局，不写入 definitionJson）
  - 节点列表 / 属性面板：新增、删除、选择节点，编辑 nodeId、nodeName、nodeType、
    approverType、approverValue、approvalStrategy、timeoutHours、timeoutAction、formCode
  - 连线管理：选择源/目标节点与条件新增连线，支持删除
  - 高级 JSON：textarea 显示/编辑 definitionJson，非法 JSON 提示且不覆盖当前草稿
  工具栏：加载、校验、保存（create/update）、发布（保存后 publish）、返回列表。
  字段口径以后端 WorkflowDefinitionGraph 实际校验为准（START/APPROVAL/END 单链）。
-->
<template>
  <div class="workflow-designer">
    <el-page-header title="流程设计器" @back="goBack">
      <template #content>
        <span class="workflow-designer__title">{{ form.workflowName || '未命名流程' }}</span>
        <el-tag v-if="currentId" class="workflow-designer__tag" :type="status === 'PUBLISHED' ? 'success' : 'info'">
          {{ statusLabel }} · v{{ currentVersion ?? '-' }}
        </el-tag>
      </template>
      <template #extra>
        <div class="workflow-designer__actions">
          <el-input
            v-model="loadKey"
            class="workflow-designer__load"
            placeholder="流程定义 ID 或编码"
            data-testid="workflow-load-key"
          />
          <el-button data-testid="workflow-load-btn" :loading="loading" @click="handleLoad">加载</el-button>
          <el-button data-testid="workflow-validate-btn" :loading="validating" @click="handleValidate">校验</el-button>
          <el-button type="primary" data-testid="workflow-save-btn" :loading="saving" @click="save">保存</el-button>
          <el-button type="success" data-testid="workflow-publish-btn" :loading="publishing" @click="handlePublish">
            发布
          </el-button>
          <el-button data-testid="workflow-back-btn" @click="goBack">返回列表</el-button>
        </div>
      </template>
    </el-page-header>

    <el-alert
      v-if="loadError"
      data-testid="workflow-load-error"
      class="workflow-designer__alert"
      type="error"
      :closable="false"
      show-icon
      title="加载流程定义失败"
      :description="loadError"
    />

    <div class="workflow-designer__meta">
      <div class="workflow-designer__field">
        <label>流程编码</label>
        <el-input
          v-model="form.workflowCode"
          :disabled="Boolean(currentId)"
          data-testid="workflow-code"
          placeholder="字母开头，如 leave-approval"
        />
      </div>
      <div class="workflow-designer__field">
        <label>流程名称</label>
        <el-input v-model="form.workflowName" data-testid="workflow-name" placeholder="流程显示名称" />
      </div>
      <div class="workflow-designer__field">
        <label>关联表单</label>
        <el-select
          v-model="form.formCode"
          filterable
          allow-create
          clearable
          data-testid="workflow-form-code"
          placeholder="选择或输入已发布表单编码"
        >
          <el-option
            v-for="item in publishedForms"
            :key="item.code"
            :label="`${item.name}（${item.code}）`"
            :value="item.code"
          />
        </el-select>
      </div>
      <div class="workflow-designer__field workflow-designer__field--wide">
        <label>描述</label>
        <el-input v-model="form.description" data-testid="workflow-description" placeholder="流程说明（可选）" />
      </div>
    </div>

    <div class="workflow-designer__workspace">
      <div class="designer-panel workflow-designer__nodes">
        <div class="designer-panel__header">
          <span class="designer-panel__title">节点（{{ nodes.length }}）</span>
          <el-button size="small" data-testid="workflow-add-approval" @click="addNode('APPROVAL')">
            新增审批节点
          </el-button>
        </div>
        <div class="workflow-designer__node-actions">
          <el-button size="small" data-testid="workflow-add-start" @click="addNode('START')">开始</el-button>
          <el-button size="small" data-testid="workflow-add-end" @click="addNode('END')">结束</el-button>
        </div>
        <div v-if="nodes.length === 0" class="workflow-designer__empty">暂无节点，点击上方按钮新增</div>
        <div
          v-for="node in nodes"
          :key="node.nodeId"
          class="workflow-node-item"
          :class="{ 'is-active': selectedNodeId === node.nodeId }"
          :data-testid="`workflow-node-item-${node.nodeId}`"
          @click="selectNode(node.nodeId)"
        >
          <span class="workflow-node-item__name">{{ node.nodeName || node.nodeId }}</span>
          <el-tag size="small">{{ node.nodeType }}</el-tag>
          <el-button
            size="small"
            type="danger"
            :data-testid="`workflow-remove-node-${node.nodeId}`"
            @click.stop="removeNode(node.nodeId)"
          >
            删除
          </el-button>
        </div>
      </div>

      <div class="designer-panel workflow-designer__canvas-wrap">
        <div class="designer-panel__title">画布（拖拽节点调整位置）</div>
        <div class="workflow-canvas" data-testid="workflow-canvas">
          <svg class="workflow-canvas__svg" width="100%" height="100%">
            <defs>
              <marker id="workflow-arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#909399" />
              </marker>
            </defs>
            <line
              v-for="line in edgeLines"
              :key="line.edgeId"
              :x1="line.x1"
              :y1="line.y1"
              :x2="line.x2"
              :y2="line.y2"
              stroke="#909399"
              stroke-width="2"
              marker-end="url(#workflow-arrow)"
            />
          </svg>
          <div
            v-for="node in nodes"
            :key="node.nodeId"
            class="workflow-canvas-node"
            :class="[
              `is-${node.nodeType.toLowerCase()}`,
              { 'is-active': selectedNodeId === node.nodeId, 'is-dragging': dragging?.nodeId === node.nodeId },
            ]"
            :style="{ left: nodePosition(node.nodeId).x + 'px', top: nodePosition(node.nodeId).y + 'px' }"
            :data-testid="`workflow-canvas-node-${node.nodeId}`"
            @pointerdown="startDrag($event, node)"
            @click="selectNode(node.nodeId)"
          >
            <div class="workflow-canvas-node__name">{{ node.nodeName || node.nodeId }}</div>
            <div class="workflow-canvas-node__meta">{{ node.nodeId }} · {{ node.nodeType }}</div>
          </div>
        </div>
      </div>

      <div class="designer-panel workflow-designer__props">
        <div class="designer-panel__title">属性设置</div>
        <template v-if="selectedNode">
          <div class="workflow-designer__field">
            <label>节点 ID</label>
            <el-input
              :model-value="selectedNode.nodeId"
              data-testid="node-id-input"
              @update:model-value="renameSelectedNode"
            />
          </div>
          <div class="workflow-designer__field">
            <label>节点名称</label>
            <el-input
              :model-value="selectedNode.nodeName"
              data-testid="node-name-input"
              @update:model-value="onNodeNameInput"
            />
          </div>
          <div class="workflow-designer__field">
            <label>节点类型</label>
            <el-select
              :model-value="selectedNode.nodeType"
              data-testid="node-type-select"
              @update:model-value="onNodeTypeChange"
            >
              <el-option v-for="item in NODE_TYPE_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </div>
          <template v-if="selectedNode.nodeType === 'APPROVAL'">
            <div class="workflow-designer__field">
              <label>审批人类型</label>
              <el-select
                :model-value="selectedNode.approverType || ''"
                data-testid="node-approver-type-select"
                @update:model-value="onApproverTypeChange"
              >
                <el-option
                  v-for="item in APPROVER_TYPE_OPTIONS"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </div>
            <div v-if="selectedNode.approverType !== 'INITIATOR'" class="workflow-designer__field">
              <label>审批人值（用户 ID）</label>
              <el-input
                :model-value="selectedNode.approverValue || ''"
                data-testid="node-approver-value-input"
                @update:model-value="onApproverValueInput"
              />
            </div>
            <div class="workflow-designer__field">
              <label>审批策略</label>
              <el-select
                :model-value="selectedNode.approvalStrategy || 'SINGLE'"
                data-testid="node-strategy-select"
                @update:model-value="onApprovalStrategyChange"
              >
                <el-option label="单办理人（SINGLE）" value="SINGLE" />
              </el-select>
            </div>
            <div class="workflow-designer__field">
              <label>超时小时数</label>
              <el-input
                :model-value="selectedNode.timeoutHours != null ? String(selectedNode.timeoutHours) : ''"
                data-testid="node-timeout-hours-input"
                @update:model-value="onTimeoutHoursInput"
              />
            </div>
            <div class="workflow-designer__field">
              <label>超时动作</label>
              <el-select
                :model-value="selectedNode.timeoutAction || ''"
                clearable
                data-testid="node-timeout-action-select"
                @update:model-value="onTimeoutActionChange"
              >
                <el-option
                  v-for="item in TIMEOUT_ACTION_OPTIONS"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </div>
          </template>
          <div class="workflow-designer__field">
            <label>节点表单编码</label>
            <el-input
              :model-value="selectedNode.formCode || ''"
              data-testid="node-form-code"
              placeholder="手动输入或从下方选择已发布表单"
              @update:model-value="onNodeFormCodeInput"
            />
          </div>
          <div class="workflow-designer__field">
            <label>选择已发布表单</label>
            <el-select
              :model-value="selectedNode.formCode || ''"
              clearable
              filterable
              data-testid="node-form-code-select"
              @update:model-value="onNodeFormCodeSelect"
            >
              <el-option
                v-for="item in publishedForms"
                :key="item.code"
                :label="`${item.name}（${item.code}）`"
                :value="item.code"
              />
            </el-select>
          </div>
          <el-button type="danger" data-testid="node-delete-btn" @click="removeNode(selectedNode.nodeId)">
            删除节点
          </el-button>
        </template>
        <div v-else class="workflow-designer__empty">请选择节点</div>
      </div>
    </div>

    <div class="designer-panel workflow-designer__edges">
      <div class="designer-panel__title">连线（{{ edges.length }}）</div>
      <div class="workflow-designer__edge-form">
        <el-select v-model="edgeForm.sourceNodeId" placeholder="源节点" data-testid="edge-source-select">
          <el-option
            v-for="node in nodes"
            :key="node.nodeId"
            :label="node.nodeName || node.nodeId"
            :value="node.nodeId"
          />
        </el-select>
        <el-select v-model="edgeForm.targetNodeId" placeholder="目标节点" data-testid="edge-target-select">
          <el-option
            v-for="node in nodes"
            :key="node.nodeId"
            :label="node.nodeName || node.nodeId"
            :value="node.nodeId"
          />
        </el-select>
        <el-input v-model="edgeForm.condition" placeholder="流转条件（可选）" data-testid="edge-condition-input" />
        <el-button data-testid="edge-add-btn" @click="addEdge">新增连线</el-button>
      </div>
      <div v-if="edges.length === 0" class="workflow-designer__empty">暂无连线</div>
      <div
        v-for="edge in edges"
        :key="edge.edgeId"
        class="workflow-edge-item"
        :data-testid="`workflow-edge-item-${edge.edgeId}`"
      >
        <span>{{ edge.edgeId }}：{{ edge.sourceNodeId }} → {{ edge.targetNodeId }}</span>
        <span v-if="edge.condition" class="workflow-edge-item__condition">条件：{{ edge.condition }}</span>
        <el-button
          size="small"
          type="danger"
          :data-testid="`workflow-remove-edge-${edge.edgeId}`"
          @click="removeEdge(edge.edgeId)"
        >
          删除
        </el-button>
      </div>
    </div>

    <div class="designer-panel workflow-designer__json">
      <div class="designer-panel__title">高级 JSON（definitionJson）</div>
      <el-alert
        v-if="jsonError"
        data-testid="workflow-json-error"
        class="workflow-designer__alert"
        type="error"
        :closable="false"
        show-icon
        title="JSON 解析失败（已保留当前草稿）"
        :description="jsonError"
      />
      <el-input
        :model-value="definitionJson"
        data-testid="workflow-json-editor"
        type="textarea"
        :rows="12"
        @update:model-value="onJsonInput"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 工作流设计器脚本
 * - 加载：getWorkflowDefinition（按 id）/ listWorkflowDefinitions（按 code 解析 id）
 * - 可视化编辑：节点与连线的增删改，坐标仅保存在前端 layout map
 * - 高级 JSON：definitionJson 文本与图模型双向同步，非法 JSON 不覆盖草稿
 * - 校验/保存/发布：validateWorkflowDefinition / create|updateWorkflowDefinition / publishWorkflowDefinition
 */
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import { ElMessageBox } from 'element-plus/es/components/message-box/index.mjs'
import { showError } from '@/utils/request'
import { listPublishedForms, type PublishedFormDTO } from '@/api/lowcode'
import {
  createWorkflowDefinition,
  getWorkflowDefinition,
  listWorkflowDefinitions,
  publishWorkflowDefinition,
  updateWorkflowDefinition,
  validateWorkflowDefinition,
} from '@/api/workflow'
import type { WorkflowDefinitionEntity, WorkflowDefinitionInfo, WorkflowDefinitionNode } from '@/types/workflow'
import {
  APPROVER_TYPE_OPTIONS,
  NODE_HEIGHT,
  NODE_TYPE_OPTIONS,
  NODE_WIDTH,
  TIMEOUT_ACTION_OPTIONS,
  createEdge,
  createNode,
  defaultPosition,
  emptyDefinitionJson,
  ensureLayout,
  parseGraph,
  positionOf,
  serializeGraph,
  type DesignerEdge,
  type DesignerNode,
  type LayoutMap,
  type NodePosition,
} from './graph'

/** 状态 → 中文名称 */
const STATUS_NAMES: Record<string, string> = {
  DRAFT: '草稿',
  PUBLISHED: '已发布',
  DISABLED: '已禁用',
}

/** 节点拖拽状态 */
interface DragState {
  /** 被拖拽节点 ID */
  nodeId: string
  /** 按下时指针 X 坐标 */
  startX: number
  /** 按下时指针 Y 坐标 */
  startY: number
  /** 拖拽前节点 X 坐标 */
  originX: number
  /** 拖拽前节点 Y 坐标 */
  originY: number
}

/** 画布连线（SVG line 坐标） */
interface EdgeLine {
  /** 连线 ID */
  edgeId: string
  /** 起点 X */
  x1: number
  /** 起点 Y */
  y1: number
  /** 终点 X */
  x2: number
  /** 终点 Y */
  y2: number
}

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const saving = ref(false)
const validating = ref(false)
const publishing = ref(false)
const loadError = ref('')

/** 当前流程定义 ID；null 表示尚未保存的新建态 */
const currentId = ref<number | null>(null)
/** 当前流程定义版本号（仅展示） */
const currentVersion = ref<number | null>(null)
/** 生命周期状态 */
const status = ref('DRAFT')
/** 工具栏加载输入（ID 或编码） */
const loadKey = ref('')

/** 流程定义元数据 */
const form = reactive({
  workflowCode: '',
  workflowName: '',
  description: '',
  formCode: '',
})

/** 节点与连线（可视化草稿） */
const nodes = ref<DesignerNode[]>([])
const edges = ref<DesignerEdge[]>([])
/** 节点坐标映射（仅前端布局，不写入 definitionJson） */
const layout = reactive<LayoutMap>({})

/** definitionJson 文本（高级 JSON 兜底） */
const definitionJson = ref(emptyDefinitionJson())
/** JSON 解析错误信息（空串表示合法） */
const jsonError = ref('')

/** 当前选中节点 ID */
const selectedNodeId = ref<string | null>(null)

/** 已发布低代码表单清单（formCode 选择） */
const publishedForms = ref<PublishedFormDTO[]>([])

/** 新增连线表单 */
const edgeForm = reactive({
  sourceNodeId: '',
  targetNodeId: '',
  condition: '',
})

/** 当前拖拽状态 */
const dragging = ref<DragState | null>(null)

/** 当前选中节点 */
const selectedNode = computed<DesignerNode | null>(() => {
  if (!selectedNodeId.value) return null
  return nodes.value.find((node) => node.nodeId === selectedNodeId.value) ?? null
})

/** 状态中文名 */
const statusLabel = computed(() => STATUS_NAMES[status.value] || status.value)

/** 画布连线坐标（按当前节点坐标实时计算） */
const edgeLines = computed<EdgeLine[]>(() => {
  const lines: EdgeLine[] = []
  for (const edge of edges.value) {
    const source = layout[edge.sourceNodeId]
    const target = layout[edge.targetNodeId]
    if (!source || !target) continue
    lines.push({
      edgeId: edge.edgeId,
      x1: source.x + NODE_WIDTH,
      y1: source.y + NODE_HEIGHT / 2,
      x2: target.x,
      y2: target.y + NODE_HEIGHT / 2,
    })
  }
  return lines
})

/** 读取节点坐标（缺失时回退默认坐标） */
function nodePosition(nodeId: string): NodePosition {
  return positionOf(layout, nodeId)
}

/** 将图模型同步为 definitionJson 文本 */
function syncJson(): void {
  definitionJson.value = serializeGraph(nodes.value, edges.value)
  jsonError.value = ''
}

/** 用新坐标映射替换响应式 layout */
function replaceLayout(next: LayoutMap): void {
  Object.keys(layout).forEach((key) => {
    delete layout[key]
  })
  Object.assign(layout, next)
}

/** 加载已发布表单清单（失败时保持空列表，仍可手动输入 formCode） */
async function loadPublishedForms(): Promise<void> {
  try {
    const res = await listPublishedForms()
    publishedForms.value = Array.isArray(res) ? res : []
  } catch {
    publishedForms.value = []
  }
}

/** 将查询 DTO 节点转换为设计器节点 */
function toDesignerNode(node: WorkflowDefinitionNode): DesignerNode {
  const raw = node as unknown as Record<string, unknown>
  const result: DesignerNode = {
    nodeId: node.nodeId ?? '',
    nodeType: node.nodeType ?? 'APPROVAL',
    nodeName: node.nodeName ?? '',
  }
  if (node.approverType) result.approverType = node.approverType
  if (node.approverValue !== undefined) result.approverValue = node.approverValue
  if (node.approvalStrategy) result.approvalStrategy = node.approvalStrategy
  if (typeof node.timeoutHours === 'number') result.timeoutHours = node.timeoutHours
  if (node.timeoutAction) result.timeoutAction = node.timeoutAction
  if (typeof raw.formCode === 'string' && raw.formCode.trim() !== '') result.formCode = raw.formCode
  return result
}

/** 从查询 DTO 节点读取已有坐标（历史数据容错） */
function extractPosition(node: WorkflowDefinitionNode): NodePosition | null {
  const pos = node.position
  if (!pos || typeof pos !== 'object') return null
  const x = pos.x
  const y = pos.y
  if (typeof x === 'number' && typeof y === 'number') return { x, y }
  return null
}

/** 用查询 DTO 回填设计器状态 */
function fillFromDefinition(info: WorkflowDefinitionInfo): void {
  currentId.value = info.id
  currentVersion.value = typeof info.version === 'number' ? info.version : null
  status.value = info.status || 'DRAFT'
  form.workflowCode = info.code ?? ''
  form.workflowName = info.name ?? ''
  form.description = info.description ?? ''
  form.formCode = info.formCode ?? ''
  const rawNodes = info.nodes ?? []
  nodes.value = rawNodes.map(toDesignerNode)
  edges.value = (info.edges ?? []).map((edge) => {
    const next: DesignerEdge = {
      edgeId: edge.edgeId,
      sourceNodeId: edge.sourceNodeId,
      targetNodeId: edge.targetNodeId,
    }
    if (edge.condition) next.condition = edge.condition
    return next
  })
  const seeded: LayoutMap = {}
  rawNodes.forEach((node) => {
    const pos = extractPosition(node)
    if (pos && node.nodeId) seeded[node.nodeId] = pos
  })
  replaceLayout(ensureLayout(nodes.value, seeded))
  selectedNodeId.value = nodes.value[0]?.nodeId ?? null
  definitionJson.value = serializeGraph(nodes.value, edges.value)
  jsonError.value = ''
  loadError.value = ''
}

/** 按 ID 加载流程定义 */
async function loadById(id: number): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    const info = await getWorkflowDefinition(id)
    fillFromDefinition(info)
    loadKey.value = String(info.id ?? id)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : String(error)
    showError(error, '加载流程定义失败')
  } finally {
    loading.value = false
  }
}

/** 按流程编码查询 ID 后加载流程定义 */
async function loadByCode(code: string): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    const page = await listWorkflowDefinitions({ workflowCode: code, pageNum: 1, pageSize: 1 })
    const hit = page?.list?.[0]
    if (!hit) {
      loadError.value = `未找到流程编码为 ${code} 的流程定义`
      ElMessage.warning(loadError.value)
      return
    }
    const info = await getWorkflowDefinition(hit.id)
    fillFromDefinition(info)
    loadKey.value = String(info.id ?? hit.id)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : String(error)
    showError(error, '加载流程定义失败')
  } finally {
    loading.value = false
  }
}

/** 工具栏「加载」：纯数字按 ID，否则按流程编码 */
async function handleLoad(): Promise<void> {
  const key = loadKey.value.trim()
  if (key === '') {
    ElMessage.warning('请输入流程定义 ID 或编码')
    return
  }
  if (/^\d+$/.test(key)) {
    await loadById(Number(key))
  } else {
    await loadByCode(key)
  }
}

/** 选择节点 */
function selectNode(nodeId: string): void {
  selectedNodeId.value = nodeId
}

/** 新增节点并选中 */
function addNode(nodeType: string = 'APPROVAL'): void {
  const node = createNode(nodes.value, nodeType)
  nodes.value = [...nodes.value, node]
  layout[node.nodeId] = defaultPosition(nodes.value.length - 1)
  selectedNodeId.value = node.nodeId
  syncJson()
}

/** 删除节点及其关联连线 */
function removeNode(nodeId: string): void {
  nodes.value = nodes.value.filter((node) => node.nodeId !== nodeId)
  edges.value = edges.value.filter((edge) => edge.sourceNodeId !== nodeId && edge.targetNodeId !== nodeId)
  delete layout[nodeId]
  if (selectedNodeId.value === nodeId) {
    selectedNodeId.value = nodes.value[0]?.nodeId ?? null
  }
  syncJson()
}

/** 修改选中节点 ID（同步更新连线引用与坐标映射） */
function renameSelectedNode(nextId: string): void {
  const node = selectedNode.value
  if (!node) return
  const trimmed = nextId.trim()
  if (trimmed === '' || trimmed === node.nodeId) return
  if (nodes.value.some((item) => item.nodeId === trimmed)) return
  const oldId = node.nodeId
  node.nodeId = trimmed
  edges.value.forEach((edge) => {
    if (edge.sourceNodeId === oldId) edge.sourceNodeId = trimmed
    if (edge.targetNodeId === oldId) edge.targetNodeId = trimmed
  })
  const pos = layout[oldId]
  if (pos) {
    layout[trimmed] = pos
    delete layout[oldId]
  }
  selectedNodeId.value = trimmed
  syncJson()
}

/** 更新选中节点字段并同步 JSON */
function updateSelectedNode(patch: Partial<DesignerNode>): void {
  const node = selectedNode.value
  if (!node) return
  Object.assign(node, patch)
  syncJson()
}

/** 节点名称输入 */
function onNodeNameInput(value: string): void {
  updateSelectedNode({ nodeName: value })
}

/** 节点类型选择 */
function onNodeTypeChange(value: string): void {
  updateSelectedNode({ nodeType: value })
}

/** 审批人类型选择 */
function onApproverTypeChange(value: string | undefined): void {
  updateSelectedNode({ approverType: value || undefined })
}

/** 审批人值输入 */
function onApproverValueInput(value: string): void {
  updateSelectedNode({ approverValue: value })
}

/** 审批策略选择 */
function onApprovalStrategyChange(value: string | undefined): void {
  updateSelectedNode({ approvalStrategy: value || undefined })
}

/** 超时小时数输入 */
function onTimeoutHoursInput(value: string): void {
  const trimmed = value.trim()
  if (trimmed === '') {
    updateSelectedNode({ timeoutHours: undefined })
    return
  }
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    updateSelectedNode({ timeoutHours: undefined })
    return
  }
  updateSelectedNode({ timeoutHours: Math.trunc(parsed) })
}

/** 超时动作选择 */
function onTimeoutActionChange(value: string | undefined): void {
  updateSelectedNode({ timeoutAction: value || undefined })
}

/** 节点表单编码手动输入 */
function onNodeFormCodeInput(value: string): void {
  updateSelectedNode({ formCode: value.trim() === '' ? undefined : value })
}

/** 节点表单编码下拉选择 */
function onNodeFormCodeSelect(value: string | undefined): void {
  updateSelectedNode({ formCode: value || undefined })
}

/** 新增连线 */
function addEdge(): void {
  const source = edgeForm.sourceNodeId
  const target = edgeForm.targetNodeId
  if (!source || !target) {
    ElMessage.warning('请选择源节点和目标节点')
    return
  }
  if (source === target) {
    ElMessage.warning('连线不允许自连')
    return
  }
  const condition = edgeForm.condition.trim()
  const edge = createEdge(edges.value, source, target, condition === '' ? undefined : condition)
  edges.value = [...edges.value, edge]
  edgeForm.condition = ''
  syncJson()
}

/** 删除连线 */
function removeEdge(edgeId: string): void {
  edges.value = edges.value.filter((edge) => edge.edgeId !== edgeId)
  syncJson()
}

/** 高级 JSON 输入：合法则同步图模型，非法仅提示并保留当前草稿 */
function onJsonInput(value: string): void {
  definitionJson.value = value
  try {
    const graph = parseGraph(value)
    nodes.value = graph.nodes
    edges.value = graph.edges
    replaceLayout(ensureLayout(graph.nodes, layout))
    if (selectedNodeId.value && !graph.nodes.some((node) => node.nodeId === selectedNodeId.value)) {
      selectedNodeId.value = graph.nodes[0]?.nodeId ?? null
    }
    jsonError.value = ''
  } catch (error) {
    jsonError.value = error instanceof Error ? error.message : String(error)
  }
}

/** 节点拖拽开始 */
function startDrag(event: PointerEvent, node: DesignerNode): void {
  if (event.button !== 0) return
  selectedNodeId.value = node.nodeId
  const pos = positionOf(layout, node.nodeId)
  dragging.value = {
    nodeId: node.nodeId,
    startX: event.clientX,
    startY: event.clientY,
    originX: pos.x,
    originY: pos.y,
  }
  event.preventDefault()
}

/** 节点拖拽移动 */
function onPointerMove(event: PointerEvent): void {
  const drag = dragging.value
  if (!drag) return
  layout[drag.nodeId] = {
    x: Math.max(0, drag.originX + (event.clientX - drag.startX)),
    y: Math.max(0, drag.originY + (event.clientY - drag.startY)),
  }
}

/** 节点拖拽结束 */
function onPointerUp(): void {
  dragging.value = null
}

/** 回填保存/发布接口返回的领域对象 */
function applySavedEntity(entity: WorkflowDefinitionEntity | null | undefined): void {
  if (!entity) return
  if (typeof entity.id === 'number' && entity.id > 0) {
    currentId.value = entity.id
    loadKey.value = String(entity.id)
  }
  if (typeof entity.version === 'number') currentVersion.value = entity.version
  if (entity.status) status.value = entity.status
}

/**
 * 保存流程定义（新建走 create，已有 ID 走 update）。
 * @returns 是否保存成功
 */
async function save(): Promise<boolean> {
  if (form.workflowCode.trim() === '') {
    ElMessage.warning('请输入流程编码')
    return false
  }
  if (form.workflowName.trim() === '') {
    ElMessage.warning('请输入流程名称')
    return false
  }
  try {
    parseGraph(definitionJson.value)
    jsonError.value = ''
  } catch (error) {
    jsonError.value = error instanceof Error ? error.message : String(error)
    ElMessage.error(jsonError.value)
    return false
  }
  saving.value = true
  try {
    const dagJson = definitionJson.value
    const description = form.description || undefined
    const formCode = form.formCode || undefined
    if (currentId.value) {
      const updated = await updateWorkflowDefinition(currentId.value, {
        workflowName: form.workflowName.trim(),
        description,
        dagJson,
        formCode,
      })
      applySavedEntity(updated)
      ElMessage.success('流程定义已保存')
    } else {
      const created = await createWorkflowDefinition({
        workflowCode: form.workflowCode.trim(),
        workflowName: form.workflowName.trim(),
        description,
        dagJson,
        formCode,
      })
      applySavedEntity(created)
      ElMessage.success('流程定义已创建')
    }
    return true
  } catch (error) {
    showError(error, '保存流程定义失败')
    return false
  } finally {
    saving.value = false
  }
}

/** 校验流程定义 DAG（需先保存取得定义 ID） */
async function handleValidate(): Promise<void> {
  if (!currentId.value) {
    ElMessage.warning('请先保存流程定义后再校验')
    return
  }
  validating.value = true
  try {
    await validateWorkflowDefinition(currentId.value)
    ElMessage.success('流程校验通过')
  } catch (error) {
    showError(error, '流程校验未通过')
  } finally {
    validating.value = false
  }
}

/** 发布流程定义（确认后先保存，再调用 publish） */
async function handlePublish(): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确认发布「${form.workflowName || form.workflowCode || '流程定义'}」？发布后不可再编辑。`,
      '提示',
      { type: 'warning', confirmButtonText: '确定', cancelButtonText: '取消' },
    )
  } catch {
    return
  }
  publishing.value = true
  try {
    const saved = await save()
    if (!saved || !currentId.value) return
    const published = await publishWorkflowDefinition(currentId.value)
    applySavedEntity(published)
    if (!published?.status) status.value = 'PUBLISHED'
    ElMessage.success('流程已发布')
  } catch (error) {
    showError(error, '发布流程定义失败')
  } finally {
    publishing.value = false
  }
}

/** 返回流程定义列表 */
function goBack(): void {
  void router.push('/workflow/definition')
}

/** 初始加载：按 query.id / query.code 拉取，无参数保持新建态 */
async function init(): Promise<void> {
  const idParam = typeof route.query.id === 'string' ? route.query.id.trim() : ''
  const codeParam = typeof route.query.code === 'string' ? route.query.code.trim() : ''
  if (idParam !== '') {
    loadKey.value = idParam
    if (/^\d+$/.test(idParam)) {
      await loadById(Number(idParam))
    } else {
      await loadByCode(idParam)
    }
    return
  }
  if (codeParam !== '') {
    loadKey.value = codeParam
    await loadByCode(codeParam)
  }
}

onMounted(() => {
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  void loadPublishedForms()
  void init()
})

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
})
</script>

<style scoped>
.workflow-designer__title {
  font-weight: 600;
}
.workflow-designer__tag {
  margin-left: 8px;
}
.workflow-designer__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.workflow-designer__load {
  width: 180px;
}
.workflow-designer__alert {
  margin: 12px 0;
}
.workflow-designer__meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 12px 0;
}
.workflow-designer__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 10px;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
.workflow-designer__field--wide {
  grid-column: 1 / -1;
}
.workflow-designer__workspace {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr) 280px;
  gap: 12px;
  align-items: start;
}
.designer-panel {
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
}
.designer-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.designer-panel__title {
  margin-bottom: 8px;
  font-weight: 600;
}
.designer-panel__header .designer-panel__title {
  margin-bottom: 0;
}
.workflow-designer__node-actions {
  display: flex;
  gap: 6px;
  margin: 8px 0;
}
.workflow-designer__empty {
  color: var(--el-text-color-secondary);
  font-size: 13px;
  padding: 8px 0;
}
.workflow-node-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  margin-bottom: 6px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
  cursor: pointer;
}
.workflow-node-item.is-active {
  border-color: var(--el-color-primary);
}
.workflow-node-item__name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}
.workflow-canvas {
  position: relative;
  min-height: 420px;
  overflow: auto;
  border: 1px dashed var(--el-border-color);
  border-radius: 4px;
  background-color: var(--el-fill-color-lighter);
}
.workflow-canvas__svg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.workflow-canvas-node {
  position: absolute;
  width: 170px;
  height: 72px;
  padding: 8px 10px;
  box-sizing: border-box;
  border: 1px solid var(--el-border-color);
  border-radius: 6px;
  background-color: var(--el-bg-color);
  cursor: move;
  user-select: none;
}
.workflow-canvas-node.is-start {
  border-left: 4px solid var(--el-color-success);
}
.workflow-canvas-node.is-approval {
  border-left: 4px solid var(--el-color-primary);
}
.workflow-canvas-node.is-end {
  border-left: 4px solid var(--el-color-danger);
}
.workflow-canvas-node.is-active {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 2px var(--el-color-primary-light-7);
}
.workflow-canvas-node.is-dragging {
  opacity: 0.85;
}
.workflow-canvas-node__name {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.workflow-canvas-node__meta {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.workflow-designer__edges,
.workflow-designer__json {
  margin-top: 12px;
}
.workflow-designer__edge-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 200px)) minmax(0, 1fr) auto;
  gap: 8px;
  margin-bottom: 10px;
}
.workflow-edge-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  margin-bottom: 6px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
  font-size: 13px;
}
.workflow-edge-item__condition {
  color: var(--el-text-color-secondary);
}
</style>
