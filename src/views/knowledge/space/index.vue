<!--
  知识空间管理页面
  ------------------------------------------------------------------
  功能：知识空间的查询、新建、编辑、删除（租户内唯一名称约束）。
  权限要求：kb:space:read（页面）、kb:space:create（新建）、
           kb:space:update（编辑）、kb:space:delete（删除）。
  菜单组件路径：knowledge/space/index

  FE-034 试点迁移（第 2 页，验证「分页 + 搜索」路径）：
  - 后端分页参数为 page/size，渲染器内部用 pageNum/pageSize，
    经 schema.mapPageParams 转换，页面无需重复适配。
  - 原 el-radio-group 状态选择降级为 select（渲染器支持的控件），
    选项与语义保持一致（1=正常，0=停用）。
  - 错误提示上下文通过 schema.errorMessages 透传，与迁移前文案一致。
-->
<template>
  <ProPage :schema="renderSchema" :toolbar="toolbar" />
</template>

<script setup lang="ts">
import ProPage from '@/components/pro/ProPage.vue'
import type { PageSchema, RenderableSchema } from '@/components/pro/schema'
import { createSpace, deleteSpace, listSpaces, updateSpace } from '@/api/knowledge'
import { PERMISSIONS } from '@/constants/permissions'
import type { KnowledgeSpace } from '@/types'

/** 表单载荷（与 api/knowledge 的 SpacePayload 字段一致） */
interface SpaceForm {
  name: string
  description: string
  status: number
}

/** 工具栏（新建空间，沿用原权限码） */
const toolbar = [
  { key: 'create', label: '新建空间', type: 'primary' as const, permission: PERMISSIONS.kb.space_create, icon: 'Plus' },
  { key: 'refresh', label: '刷新', type: 'success' as const, icon: 'Refresh' },
]

/** 页面 schema */
const schema: PageSchema<KnowledgeSpace, SpaceForm> = {
  key: 'knowledge-space',
  title: '空间',
  paginated: true,
  statusProp: 'status',
  statusOnValue: 1,
  statusMap: [
    { value: 1, label: '正常', type: 'success' },
    { value: 0, label: '停用', type: 'info' },
  ],
  columns: [
    { prop: 'id', label: 'ID', width: 180, showOverflowTooltip: true },
    { prop: 'name', label: '空间名称', minWidth: 160 },
    { prop: 'description', label: '描述', minWidth: 220, showOverflowTooltip: true },
    { prop: 'status', label: '状态', width: 90, format: 'status' },
    { prop: 'updateTime', label: '更新时间', width: 170 },
  ],
  search: [{ prop: 'keyword', label: '名称', control: 'input', placeholder: '按名称模糊查询', width: 220 }],
  form: [
    {
      prop: 'name',
      label: '空间名称',
      control: 'input',
      placeholder: '租户内唯一，最长 64 字符',
      rules: [
        { required: true, message: '请输入空间名称', trigger: 'blur' },
        { max: 64, message: '最长 64 字符', trigger: 'blur' },
      ],
    },
    {
      prop: 'description',
      label: '描述',
      control: 'textarea',
      placeholder: '可选，最长 512 字符',
      rules: [{ max: 512, message: '最长 512 字符', trigger: 'blur' }],
    },
    {
      prop: 'status',
      label: '状态',
      control: 'select',
      options: [
        { value: 1, label: '正常' },
        { value: 0, label: '停用' },
      ],
    },
  ],
  rowActions: [
    { key: 'edit', label: '编辑', type: 'primary', permission: PERMISSIONS.kb.space_update },
    { key: 'delete', label: '删除', type: 'danger', permission: PERMISSIONS.kb.space_delete },
  ],
  api: {
    // 后端分页口径为 page/size
    page: (params) =>
      listSpaces({
        page: Number(params.pageNum),
        size: Number(params.pageSize),
        keyword: (params.keyword as string) || undefined,
      }),
    create: (payload) => createSpace(payload),
    update: (id, payload) => updateSpace(id as number, payload),
    remove: (id) => deleteSpace(id as number),
  },
  deleteMessage: (row) =>
    `确定删除空间「${row.name}」吗？空间下仍有文档时将拒绝删除。`,
  errorMessages: {
    load: '加载知识空间失败',
    create: '空间创建失败',
    update: '空间更新失败',
    remove: '空间删除失败',
  },
  messages: {
    create: '空间创建成功',
    update: '空间更新成功',
    remove: '空间删除成功',
  },
}

/** 传给渲染器的 schema（页面内仍保留强类型约束） */
const renderSchema = schema as unknown as RenderableSchema
</script>
