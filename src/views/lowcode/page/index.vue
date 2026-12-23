<!--
  低代码页面管理
  ------------------------------------------------------------------
  基于 ProPage 的标准 CRUD：分页列表、关键字/状态搜索、创建/编辑/删除，
  以及发布/下线/进入设计器三类自定义行操作。
  后端接口：/admin-api/v1/lowcode/pages（权限 lowcode:page:*）。
-->
<template>
  <ProPage ref="pageRef" :schema="renderSchema" @row-action="onRowAction" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import ProPage from '@/components/pro/ProPage.vue'
import type { PageSchema, RenderableSchema } from '@/components/pro/schema'
import {
  createPageSchema,
  deletePageSchema,
  listPageSchemas,
  publishPageSchema,
  unpublishPageSchema,
  updatePageSchema,
  type PageSchemaDTO,
  type PageSchemaRequest,
} from '@/api/lowcode'
import { showError } from '@/utils/request'

/** 列表行 id → 乐观锁版本号（更新草稿时随请求回传 version） */
const lockVersions = new Map<number, number>()

/** 页面弹窗模型（仅包含可编辑字段） */
interface PageFormModel {
  code: string
  name: string
  routePath: string
  icon: string
  perms: string
  description: string
  schemaJson: string
}

/** 列表页声明式 schema */
const schema: PageSchema<PageSchemaDTO, PageFormModel> = {
  key: 'lowcode-page',
  title: '页面',
  paginated: true,
  columns: [
    { prop: 'code', label: '页面编码', minWidth: 160 },
    { prop: 'name', label: '页面名称', minWidth: 160 },
    { prop: 'routePath', label: '路由路径', minWidth: 200, showOverflowTooltip: true },
    { prop: 'perms', label: '权限码', minWidth: 160, showOverflowTooltip: true },
    { prop: 'status', label: '状态', width: 100, format: 'status' },
    { prop: 'updateTime', label: '更新时间', width: 180, format: 'datetime' },
  ],
  search: [
    { prop: 'keyword', label: '关键字', control: 'input', placeholder: '编码/名称', width: 200 },
    {
      prop: 'status',
      label: '状态',
      control: 'select',
      placeholder: '全部',
      width: 140,
      options: [
        { value: 0, label: '草稿' },
        { value: 1, label: '已发布' },
      ],
    },
  ],
  form: [
    {
      prop: 'code',
      label: '页面编码',
      control: 'input',
      placeholder: '如 customer_page',
      rules: [{ required: true, message: '请输入页面编码' }],
    },
    {
      prop: 'name',
      label: '页面名称',
      control: 'input',
      placeholder: '如 客户列表',
      rules: [{ required: true, message: '请输入页面名称' }],
    },
    { prop: 'routePath', label: '路由路径', control: 'input', placeholder: '如 /lowcode/render/customer_page' },
    { prop: 'icon', label: '图标', control: 'input', placeholder: 'Element Plus 图标名' },
    { prop: 'perms', label: '权限码', control: 'input', placeholder: '如 lowcode:page:read' },
    { prop: 'description', label: '描述', control: 'textarea' },
    {
      prop: 'schemaJson',
      label: 'Schema JSON',
      control: 'textarea',
      defaultValue: '{"title":"新建页面","columns":[],"form":[]}',
      rules: [
        { required: true, message: '请输入 schemaJson' },
        { validator: 'json', message: 'schemaJson 必须是合法 JSON' },
      ],
    },
  ],
  rowActions: [
    { key: 'edit', label: '编辑', type: 'primary', permission: 'lowcode:page:update' },
    { key: 'designer', label: '设计', type: 'primary', permission: 'lowcode:page:update' },
    { key: 'publish', label: '发布', type: 'success', permission: 'lowcode:page:publish', visibleWhen: 'status-off' },
    { key: 'unpublish', label: '下线', type: 'warning', permission: 'lowcode:page:publish', visibleWhen: 'status-on' },
    { key: 'delete', label: '删除', type: 'danger', permission: 'lowcode:page:delete' },
  ],
  statusMap: [
    { value: 0, label: '草稿', type: 'info' },
    { value: 1, label: '已发布', type: 'success' },
  ],
  api: {
    page: async (params) => {
      const statusRaw = params.status
      const status = statusRaw === '' || statusRaw === undefined || statusRaw === null ? undefined : Number(statusRaw)
      const res = await listPageSchemas({
        page: Number(params.page ?? 1),
        size: Number(params.size ?? 20),
        keyword: typeof params.keyword === 'string' && params.keyword !== '' ? params.keyword : undefined,
        status,
      })
      const list = res.list ?? []
      for (const item of list) {
        if (typeof item.lockVersion === 'number') lockVersions.set(Number(item.id), item.lockVersion)
        else lockVersions.delete(Number(item.id))
      }
      return { list, total: res.total ?? 0 }
    },
    create: (payload) => createPageSchema(payload as unknown as PageSchemaRequest),
    update: (id, payload) => {
      const version = lockVersions.get(Number(id))
      const request = { ...(payload as unknown as PageSchemaRequest), ...(version === undefined ? {} : { version }) }
      return updatePageSchema(Number(id), request)
    },
    remove: (id) => deletePageSchema(Number(id)),
  },
  mapPageParams: (base) => ({ page: base.pageNum, size: base.pageSize }),
  messages: { create: '页面创建成功', update: '页面更新成功', remove: '页面已删除' },
  errorMessages: { load: '加载页面列表失败', create: '创建页面失败', update: '更新页面失败', remove: '删除页面失败' },
}

/** ProPage 以渲染契约工作，此处做一次显式断言转换 */
const renderSchema = schema as unknown as RenderableSchema

/** ProPage 实例引用（发布/下线后刷新列表） */
const pageRef = ref<{ fetchList: () => Promise<void> } | null>(null)
const router = useRouter()

/**
 * 自定义行操作处理：发布 / 下线 / 进入设计器。
 * 内置 edit/delete 已由 ProPage 内部处理，此处忽略。
 * @param key 动作标识
 * @param row 行数据
 */
async function onRowAction(key: string, row: Record<string, unknown>): Promise<void> {
  const id = Number(row.id)
  if (key === 'designer') {
    await router.push({ path: '/lowcode/page-designer', query: { id: String(id) } })
    return
  }
  if (key === 'publish' || key === 'unpublish') {
    try {
      if (key === 'publish') {
        await publishPageSchema(id)
        ElMessage.success('页面已发布')
      } else {
        await unpublishPageSchema(id)
        ElMessage.success('页面已下线')
      }
      await pageRef.value?.fetchList()
    } catch (error) {
      showError(error, key === 'publish' ? '发布页面失败' : '下线页面失败')
    }
  }
}
</script>
