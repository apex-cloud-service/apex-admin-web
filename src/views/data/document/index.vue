<!--
  文档查询页面
  ------------------------------------------------------------------
  功能说明：
  - 文档列表查询（支持分页）+ 多维度筛选（关键词、类型、分类、状态）
  - 文档详情查看、下载
  - 文档新增/编辑/删除、状态管理（草稿/正常/归档）

  权限要求：
  - 新增：data:document:create
  - 编辑：data:document:edit
  - 删除：data:document:delete

  FE-034 W4 迁移（data 域第 1 页，混合模式）：
  - 搜索（4 项）/ 表格 / 分页 / 新增编辑表单 / 状态映射 由 schema 表达；
  - 三处渲染器无法表达的交互走列 slot 与行操作监听：
    · 类型列显示名转换（docType → 中文）
    · 「下载」按钮仅在 `row.fileUrl` 存在时显示（行级条件）
    · 详情弹窗（el-dialog + el-descriptions，非表单非表格）
  - 状态为三态（0=草稿 1=正常 2=归档），statusMap 覆盖全部三态；
    「归档/启用」行按钮文案随 status 切换，用 labelOn/labelOff 表达。
  - 行为等价性：列顺序/标题、筛选语义、默认每页 20、权限码、行操作顺序均不变。
-->
<template>
  <ProPage ref="proPageRef" :schema="renderSchema" :toolbar="toolbar" @row-action="onRowAction" @toolbar="onToolbar">
    <!-- 类型列：编码 → 中文显示名（渲染器无此语义） -->
    <template #col-docType="{ row }">
      <el-tag>{{ getDocTypeName(String(row.docType)) }}</el-tag>
    </template>
  </ProPage>

  <!-- 文档详情：非表单/表格交互，保留手写 -->
  <el-dialog v-model="viewDialogVisible" title="文档详情" width="900px">
    <el-descriptions v-if="currentDoc" :column="2" border>
      <el-descriptions-item label="标题">{{ currentDoc.title }}</el-descriptions-item>
      <el-descriptions-item label="类型">{{ getDocTypeName(currentDoc.docType) }}</el-descriptions-item>
      <el-descriptions-item label="分类">{{ currentDoc.category }}</el-descriptions-item>
      <el-descriptions-item label="作者">{{ currentDoc.authorName }}</el-descriptions-item>
      <el-descriptions-item label="查看次数">{{ currentDoc.viewCount }}</el-descriptions-item>
      <el-descriptions-item label="下载次数">{{ currentDoc.downloadCount }}</el-descriptions-item>
      <el-descriptions-item label="创建时间">{{ currentDoc.createTime }}</el-descriptions-item>
      <el-descriptions-item label="更新时间">{{ currentDoc.updateTime }}</el-descriptions-item>
      <el-descriptions-item label="标签" :span="2">
        <el-tag v-for="tag in currentDoc.tags" :key="tag" style="margin-right: 8px">{{ tag }}</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="内容" :span="2">
        <div style="white-space: pre-wrap">{{ currentDoc.content }}</div>
      </el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessageBox } from 'element-plus/es/components/message-box/index.mjs'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import ProPage from '@/components/pro/ProPage.vue'
import type { PageSchema, RenderableSchema, ToolbarAction } from '@/components/pro/schema'
import { PERMISSIONS } from '@/constants/permissions'
import {
  createDocument,
  deleteDocument,
  downloadDocument,
  getDocumentDetail,
  listDocuments,
  updateDocument,
  updateDocumentStatus,
} from '@/api/document'
import { showError } from '@/utils/request'
import type { Document } from '@/types'

/** 文档表单载荷（对应 api/document 的 DocumentPayload 可编辑子集） */
interface DocumentForm {
  title: string
  docType: string
  category?: string
  content?: string
  fileUrl?: string
  tags?: string[]
  status: number
}

/** 文档类型选项（与迁移前的 el-option 一致） */
const DOC_TYPE_OPTIONS = [
  { value: 'contract', label: '合同' },
  { value: 'report', label: '报告' },
  { value: 'proposal', label: '方案' },
  { value: 'manual', label: '手册' },
  { value: 'other', label: '其他' },
]

/** 分类选项 */
const CATEGORY_OPTIONS = [
  { value: 'tech', label: '技术' },
  { value: 'business', label: '业务' },
  { value: 'finance', label: '财务' },
  { value: 'hr', label: '人力' },
]

/** 状态选项（0=草稿 1=正常 2=归档） */
const STATUS_OPTIONS = [
  { value: 0, label: '草稿' },
  { value: 1, label: '正常' },
  { value: 2, label: '归档' },
]

/** 文档类型显示名映射 */
const DOC_TYPE_NAMES: Record<string, string> = Object.fromEntries(DOC_TYPE_OPTIONS.map((o) => [o.value, o.label]))

/**
 * 文档类型编码 → 显示名。
 * @param type 编码
 * @returns 显示名；未知编码原样返回
 */
function getDocTypeName(type: string): string {
  return DOC_TYPE_NAMES[type] ?? type
}

/** ProPage 实例引用（用于行操作后刷新列表） */
const proPageRef = ref<{ fetchList: () => Promise<void> } | null>(null)

/** 详情弹窗状态 */
const viewDialogVisible = ref(false)
const currentDoc = ref<Document | null>(null)

/** 工具栏：新增（带权限码）+ 刷新 */
const toolbar: ToolbarAction[] = [
  { key: 'create', label: '新增文档', type: 'primary', permission: PERMISSIONS.data.document_create, icon: 'Plus' },
  { key: 'refresh', label: '刷新', type: 'success', icon: 'Refresh' },
]

/** 页面 schema */
const schema: PageSchema<Document, DocumentForm> = {
  key: 'data-document',
  title: '文档',
  paginated: true,
  statusProp: 'status',
  statusOnValue: 1,
  statusMap: [
    { value: 0, label: '草稿', type: 'info' },
    { value: 1, label: '正常', type: 'success' },
    { value: 2, label: '归档', type: 'warning' },
  ],
  columns: [
    { prop: 'id', label: 'ID', width: 200, showOverflowTooltip: true },
    { prop: 'title', label: '标题', minWidth: 200, showOverflowTooltip: true },
    // 类型需编码转中文，用 slot
    { prop: 'docType', label: '类型', width: 100, slot: 'docType' },
    { prop: 'category', label: '分类', width: 100 },
    { prop: 'authorName', label: '作者', width: 120 },
    { prop: 'status', label: '状态', width: 90, format: 'status' },
    { prop: 'viewCount', label: '查看次数', width: 100 },
    { prop: 'createTime', label: '创建时间', width: 160, format: 'datetime' },
  ],
  search: [
    { prop: 'keyword', label: '关键词', control: 'input', placeholder: '标题/内容', width: 200 },
    {
      prop: 'docType',
      label: '文档类型',
      control: 'select',
      placeholder: '全部',
      options: DOC_TYPE_OPTIONS,
      width: 150,
    },
    { prop: 'category', label: '分类', control: 'select', placeholder: '全部', options: CATEGORY_OPTIONS, width: 150 },
    { prop: 'status', label: '状态', control: 'select', placeholder: '全部', options: STATUS_OPTIONS, width: 120 },
  ],
  form: [
    {
      prop: 'title',
      label: '标题',
      control: 'input',
      placeholder: '请输入文档标题',
      rules: [{ required: true, message: '请输入文档标题', trigger: 'blur' }],
    },
    {
      prop: 'docType',
      label: '文档类型',
      control: 'select',
      placeholder: '请选择文档类型',
      options: DOC_TYPE_OPTIONS,
      rules: [{ required: true, message: '请选择文档类型', trigger: 'change' }],
    },
    {
      prop: 'category',
      label: '分类',
      control: 'select',
      placeholder: '请选择分类',
      options: CATEGORY_OPTIONS,
    },
    { prop: 'content', label: '内容', control: 'textarea', placeholder: '请输入文档内容' },
    { prop: 'fileUrl', label: '文件URL', control: 'input', placeholder: '如有附件，请输入文件URL' },
    { prop: 'tags', label: '标签', control: 'tags', placeholder: '请输入标签', defaultValue: [] },
    {
      prop: 'status',
      label: '状态',
      control: 'select',
      options: STATUS_OPTIONS,
      defaultValue: 1,
      rules: [{ required: true, message: '请选择状态', trigger: 'change' }],
    },
  ],
  toolbar,
  rowActions: [
    { key: 'view', label: '查看', type: 'primary' },
    // 下载：仅当 fileUrl 存在（迁移前 v-if="row.fileUrl"）
    {
      key: 'download',
      label: '下载',
      type: 'primary',
      visibleWhen: (row) => Boolean(row.fileUrl),
    },
    {
      key: 'toggleStatus',
      label: '归档/启用',
      labelOn: '归档',
      labelOff: '启用',
      type: 'warning',
    },
    { key: 'edit', label: '编辑', type: 'primary', permission: PERMISSIONS.data.document_edit },
    { key: 'delete', label: '删除', type: 'danger', permission: PERMISSIONS.data.document_delete },
  ],
  api: {
    page: (params) =>
      listDocuments({
        page: Number(params.page),
        size: Number(params.size),
        keyword: (params.keyword as string) || undefined,
        docType: (params.docType as string) || undefined,
        category: (params.category as string) || undefined,
        status:
          params.status === '' || params.status === undefined || params.status === null
            ? undefined
            : Number(params.status),
      }),
    create: (payload) => createDocument(payload),
    update: (id, payload) => updateDocument(String(id), payload),
    remove: (id) => deleteDocument(String(id)),
  },
  messages: {
    create: '创建成功',
    update: '更新成功',
    remove: '删除成功',
    toggle: '状态已更新',
  },
  deleteMessage: (row) => `确认删除文档「${row.title}」？此操作不可撤销。`,
  /** 编辑前拉取详情回填（列表行不含 content 等字段时避免丢内容） */
  loadDetail: (id) => getDocumentDetail(String(id)),
  /** 分页口径换算：pageNum/pageSize → page/size */
  mapPageParams: (base) => ({ page: Number(base.pageNum), size: Number(base.pageSize) }),
  errorMessages: {
    load: '加载文档列表失败',
    create: '创建文档失败',
    update: '更新文档失败',
    remove: '删除文档失败',
  },
}

const renderSchema = schema as unknown as RenderableSchema

/**
 * 行操作分发。
 *
 * 渲染器对 `edit` / `delete` / `toggle` 有内置处理；本页刻意避开：
 * - `toggleStatus`（自定义名）→ 归档/启用是 0/1/2 三态中的两态切换，
 *   内置 `toggle` 只做布尔翻转，语义不符；
 * - `view` / `download` 渲染器无内置逻辑。
 *
 * @param key 动作标识
 * @param row 行数据
 */
async function onRowAction(key: string, row: Record<string, unknown>): Promise<void> {
  const doc = row as unknown as Document
  if (key === 'view') {
    await openDetail(doc)
    return
  }
  if (key === 'download') {
    await handleDownload(doc)
    return
  }
  if (key === 'toggleStatus') {
    await handleToggleStatus(doc)
  }
}

/**
 * 归档/启用切换：正常(1) ↔ 归档(2)，草稿(0) 一律启用为正常（迁移前语义）。
 * 渲染器内置 `toggle` 只做布尔翻转，故用自定义键在页面处理。
 * @param row 列表行
 */
async function handleToggleStatus(row: Document): Promise<void> {
  const next = row.status === 1 ? 2 : 1
  const action = next === 1 ? '启用' : '归档'
  try {
    await ElMessageBox.confirm(`确定${action}文档「${row.title}」吗？`, '提示', { type: 'warning' })
  } catch {
    return
  }
  try {
    await updateDocumentStatus(row.id, next)
    ElMessage.success(`${action}成功`)
    await proPageRef.value?.fetchList()
  } catch (error) {
    showError(error)
  }
}

/** 工具栏动作：create/refresh 由渲染器内置处理 */
function onToolbar(_key: string): void {
  // 本页无额外工具栏动作
}

/**
 * 打开详情弹窗（拉取最新详情）。
 * @param row 列表行
 */
async function openDetail(row: Document): Promise<void> {
  currentDoc.value = row
  viewDialogVisible.value = true
  try {
    currentDoc.value = await getDocumentDetail(row.id)
  } catch (error) {
    showError(error, '查询文档详情失败')
  }
}

/**
 * 下载文档附件。
 * @param row 列表行
 */
async function handleDownload(row: Document): Promise<void> {
  if (!row.fileUrl) {
    ElMessage.warning('该文档没有可下载的附件')
    return
  }
  try {
    await downloadDocument(row.id)
  } catch (error) {
    showError(error, '下载文档失败')
  }
}
</script>
