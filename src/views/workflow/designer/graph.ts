/**
 * 工作流设计器图模型与纯函数工具
 * ------------------------------------------------------------------
 * 与后端 WorkflowDefinitionGraph 校验口径对齐：
 * - 节点类型仅 START / APPROVAL / END；审批节点 approverType 支持 SPECIFIED_USER / INITIATOR，
 *   approverValue 为单个正整数用户 ID；approvalStrategy 首期仅 SINGLE；
 *   timeoutAction 支持 AUTO_COMPLETE / ESCALATE，且必须配合 timeoutHours（正整数）；
 * - 连线字段为 edgeId / sourceNodeId / targetNodeId / condition；
 * - 节点坐标仅用于前端布局（layout map），不写入 definitionJson，避免引入后端未校验字段。
 */

/** 节点类型（后端首期仅支持三类） */
export type DesignerNodeType = 'START' | 'APPROVAL' | 'END'

/** 设计器节点（对应后端 DAG JSON 节点字段） */
export interface DesignerNode {
  /** 节点唯一标识 */
  nodeId: string
  /** 节点类型 */
  nodeType: string
  /** 节点名称 */
  nodeName: string
  /** 审批人类型：SPECIFIED_USER / INITIATOR */
  approverType?: string
  /** 审批人值：指定用户时为单个正整数用户 ID */
  approverValue?: string
  /** 审批策略：首期仅 SINGLE */
  approvalStrategy?: string
  /** 超时小时数（正整数） */
  timeoutHours?: number
  /** 超时动作：AUTO_COMPLETE / ESCALATE */
  timeoutAction?: string
  /** 节点级关联低代码表单编码 */
  formCode?: string
}

/** 设计器连线 */
export interface DesignerEdge {
  /** 连线唯一标识 */
  edgeId: string
  /** 源节点 ID */
  sourceNodeId: string
  /** 目标节点 ID */
  targetNodeId: string
  /** 流转条件表达式（可选） */
  condition?: string
}

/** 设计器图（definitionJson 结构） */
export interface DesignerGraph {
  /** 节点列表 */
  nodes: DesignerNode[]
  /** 连线列表 */
  edges: DesignerEdge[]
}

/** 节点坐标（仅前端布局用） */
export interface NodePosition {
  /** 横坐标（px） */
  x: number
  /** 纵坐标（px） */
  y: number
}

/** 节点坐标映射表（按 nodeId 索引，仅前端布局用） */
export type LayoutMap = Record<string, NodePosition>

/** 画布节点卡片宽度（px） */
export const NODE_WIDTH = 170

/** 画布节点卡片高度（px） */
export const NODE_HEIGHT = 72

/** 节点类型可选项 */
export const NODE_TYPE_OPTIONS: Array<{ value: DesignerNodeType; label: string }> = [
  { value: 'START', label: '开始' },
  { value: 'APPROVAL', label: '审批' },
  { value: 'END', label: '结束' },
]

/** 审批人类型可选项 */
export const APPROVER_TYPE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'SPECIFIED_USER', label: '指定用户' },
  { value: 'INITIATOR', label: '发起人' },
]

/** 超时动作可选项 */
export const TIMEOUT_ACTION_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'AUTO_COMPLETE', label: '自动通过' },
  { value: 'ESCALATE', label: '升级办理人' },
]

/** 空图 JSON 文本 */
export function emptyDefinitionJson(): string {
  return JSON.stringify({ nodes: [], edges: [] }, null, 2)
}

/** 默认节点坐标（按顺序平铺） */
export function defaultPosition(index: number): NodePosition {
  return { x: 40 + (index % 4) * 200, y: 40 + Math.floor(index / 4) * 110 }
}

/**
 * 为当前节点补齐坐标：优先保留已有坐标（含后端返回的 position 种子），缺失时按序号生成默认坐标。
 * @param nodes 节点列表
 * @param existing 已有坐标映射（可为空）
 * @returns 仅包含当前节点的新坐标映射
 */
export function ensureLayout(nodes: DesignerNode[], existing: LayoutMap = {}): LayoutMap {
  const next: LayoutMap = {}
  nodes.forEach((node, index) => {
    const pos = existing[node.nodeId]
    next[node.nodeId] = pos ? { x: pos.x, y: pos.y } : defaultPosition(index)
  })
  return next
}

/**
 * 解析 definitionJson 文本为设计器图模型。
 * @param json definitionJson 文本
 * @returns 归一化后的图模型
 * @throws Error JSON 非法或顶层结构不合法时抛出可读错误
 */
export function parseGraph(json: string): DesignerGraph {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error('definitionJson 不是合法 JSON')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('流程定义顶层结构必须是 JSON 对象')
  }
  const raw = parsed as Record<string, unknown>
  const rawNodes = raw.nodes
  const rawEdges = raw.edges
  if (rawNodes !== undefined && rawNodes !== null && !Array.isArray(rawNodes)) {
    throw new Error('nodes 必须是数组')
  }
  if (rawEdges !== undefined && rawEdges !== null && !Array.isArray(rawEdges)) {
    throw new Error('edges 必须是数组')
  }
  const nodes = ((rawNodes as unknown[] | undefined) ?? []).map((item, index) => parseNode(item, index))
  const edges = ((rawEdges as unknown[] | undefined) ?? []).map((item, index) => parseEdge(item, index))
  return { nodes, edges }
}

/** 解析单个节点对象 */
function parseNode(item: unknown, index: number): DesignerNode {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw new Error(`nodes[${index}] 必须是 JSON 对象`)
  }
  const raw = item as Record<string, unknown>
  const node: DesignerNode = {
    nodeId: stringValue(raw.nodeId) ?? '',
    nodeType: stringValue(raw.nodeType) ?? 'APPROVAL',
    nodeName: stringValue(raw.nodeName) ?? '',
  }
  const approverType = stringValue(raw.approverType)
  if (approverType) node.approverType = approverType
  const approverValue = stringValue(raw.approverValue)
  if (approverValue !== undefined) node.approverValue = approverValue
  const approvalStrategy = stringValue(raw.approvalStrategy)
  if (approvalStrategy) node.approvalStrategy = approvalStrategy
  if (typeof raw.timeoutHours === 'number' && Number.isFinite(raw.timeoutHours)) {
    node.timeoutHours = raw.timeoutHours
  }
  const timeoutAction = stringValue(raw.timeoutAction)
  if (timeoutAction) node.timeoutAction = timeoutAction
  const formCode = stringValue(raw.formCode)
  if (formCode) node.formCode = formCode
  return node
}

/** 解析单条连线对象 */
function parseEdge(item: unknown, index: number): DesignerEdge {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw new Error(`edges[${index}] 必须是 JSON 对象`)
  }
  const raw = item as Record<string, unknown>
  const edge: DesignerEdge = {
    edgeId: stringValue(raw.edgeId) ?? '',
    sourceNodeId: stringValue(raw.sourceNodeId) ?? '',
    targetNodeId: stringValue(raw.targetNodeId) ?? '',
  }
  const condition = stringValue(raw.condition)
  if (condition) edge.condition = condition
  return edge
}

/** 读取字符串字段（非字符串/空白返回 undefined） */
function stringValue(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

/**
 * 将设计器图模型序列化为 definitionJson（2 空格缩进，剔除空可选字段）。
 * @param nodes 节点列表
 * @param edges 连线列表
 * @returns JSON 文本
 */
export function serializeGraph(nodes: DesignerNode[], edges: DesignerEdge[]): string {
  const payload = {
    nodes: nodes.map((node) => {
      const out: Record<string, unknown> = {
        nodeId: node.nodeId,
        nodeType: node.nodeType,
        nodeName: node.nodeName,
      }
      if (node.approverType) out.approverType = node.approverType
      if (node.approverValue !== undefined && node.approverValue !== '') out.approverValue = node.approverValue
      if (node.approvalStrategy) out.approvalStrategy = node.approvalStrategy
      if (node.timeoutHours !== undefined && node.timeoutHours !== null) out.timeoutHours = node.timeoutHours
      if (node.timeoutAction) out.timeoutAction = node.timeoutAction
      if (node.formCode) out.formCode = node.formCode
      return out
    }),
    edges: edges.map((edge) => {
      const out: Record<string, unknown> = {
        edgeId: edge.edgeId,
        sourceNodeId: edge.sourceNodeId,
        targetNodeId: edge.targetNodeId,
      }
      if (edge.condition) out.condition = edge.condition
      return out
    }),
  }
  return JSON.stringify(payload, null, 2)
}

/**
 * 创建新节点（自动生成不重复的 nodeId 与默认名称）。
 * @param existing 现有节点列表（用于去重与命名计数）
 * @param nodeType 节点类型
 * @returns 新节点
 */
export function createNode(existing: DesignerNode[], nodeType: string = 'APPROVAL'): DesignerNode {
  const type: DesignerNodeType = nodeType === 'START' || nodeType === 'END' ? nodeType : 'APPROVAL'
  const prefix = type === 'START' ? 'start' : type === 'END' ? 'end' : 'approval'
  let index = type === 'APPROVAL' ? existing.filter((n) => n.nodeType === 'APPROVAL').length + 1 : 1
  let nodeId = `${prefix}_${index}`
  while (existing.some((n) => n.nodeId === nodeId)) {
    index += 1
    nodeId = `${prefix}_${index}`
  }
  const node: DesignerNode = {
    nodeId,
    nodeType: type,
    nodeName: type === 'START' ? '开始' : type === 'END' ? '结束' : `审批节点 ${index}`,
  }
  if (type === 'APPROVAL') {
    node.approverType = 'SPECIFIED_USER'
    node.approverValue = ''
    node.approvalStrategy = 'SINGLE'
  }
  return node
}

/**
 * 创建新连线（自动生成不重复的 edgeId）。
 * @param existing 现有连线列表
 * @param sourceNodeId 源节点 ID
 * @param targetNodeId 目标节点 ID
 * @param condition 流转条件（可选）
 * @returns 新连线
 */
export function createEdge(
  existing: DesignerEdge[],
  sourceNodeId: string,
  targetNodeId: string,
  condition?: string,
): DesignerEdge {
  let index = existing.length + 1
  let edgeId = `edge_${index}`
  while (existing.some((e) => e.edgeId === edgeId)) {
    index += 1
    edgeId = `edge_${index}`
  }
  const edge: DesignerEdge = { edgeId, sourceNodeId, targetNodeId }
  if (condition) edge.condition = condition
  return edge
}

/**
 * 计算节点坐标（缺失时回退到默认坐标）。
 * @param layout 坐标映射
 * @param nodeId 节点 ID
 * @returns 节点坐标
 */
export function positionOf(layout: LayoutMap, nodeId: string): NodePosition {
  return layout[nodeId] ?? { x: 0, y: 0 }
}
