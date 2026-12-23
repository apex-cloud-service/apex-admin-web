<!--
  低代码表单管理
  ------------------------------------------------------------------
  基于 ProPage 的标准 CRUD：分页列表、关键字/状态搜索、创建/编辑/删除，
  以及发布/下线/进入设计器三类自定义行操作。
  后端接口：/admin-api/v1/lowcode/forms（权限 lowcode:form:*）。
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
  createFormSchema,
  deleteFormSchema,
  listFormSchemas,
  publishFormSchema,
  unpublishFormSchema,
  updateFormSchema,
  type FormSchemaDTO,
  type FormSchemaRequest,
} from '@/api/lowcode'
import { showError } from '@/utils/request'

/** 列表行 id → 乐观锁版本号（更新草稿时随请求回传 version） */
const lockVersions = new Map<number, number>()

/** 表单弹窗模型（仅包含可编辑字段） */
interface FormModel {
  code: string
  name: string
  description: string
  schemaJson: string
}

/** 列表页声明式 schema */
const schema: PageSchema<FormSchemaDTO, FormModel> = {
  key: 'lowcode-form',
  title: '表单',
  paginated: true,
  columns: [
    { prop: 'code', label: '表单编码', minWidth: 160 },
    { prop: 'name', label: '表单名称', minWidth: 160 },
    { prop: 'version', label: '版本', width: 80 },
    { prop: 'status', label: '状态', width: 100, format: 'status' },
    { prop: 'description', label: '描述', minWidth: 180, showOverflowTooltip: true },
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
      label: '表单编码',
      control: 'input',
      placeholder: '如 customer_form',
      rules: [{ required: true, message: '请输入表单编码' }],
    },
    {
      prop: 'name',
      label: '表单名称',
      control: 'input',
      placeholder: '如 客户信息',
      rules: [{ required: true, message: '请输入表单名称' }],
    },
    { prop: 'description', label: '描述', control: 'textarea' },
    {
      prop: 'schemaJson',
      label: 'Schema JSON',
      control: 'textarea',
      defaultValue: '{"title":"新建表单","form":[]}',
      rules: [
        { required: true, message: '请输入 schemaJson' },
        { validator: 'json', message: 'schemaJson 必须是合法 JSON' },
      ],
    },
  ],
  rowActions: [
    { key: 'edit', label: '编辑', type: 'primary', permission: 'lowcode:form:update' },
    { key: 'designer', label: '设计', type: 'primary', permission: 'lowcode:form:update' },
    { key: 'publish', label: '发布', type: 'success', permission: 'lowcode:form:publish', visibleWhen: 'status-off' },
    { key: 'unpublish', label: '下线', type: 'warning', permission: 'lowcode:form:publish', visibleWhen: 'status-on' },
    { key: 'delete', label: '删除', type: 'danger', permission: 'lowcode:form:delete' },
  ],
  statusMap: [
    { value: 0, label: '草稿', type: 'info' },
    { value: 1, label: '已发布', type: 'success' },
  ],
  api: {
    page: async (params) => {
      const statusRaw = params.status
      const status = statusRaw === '' || statusRaw === undefined || statusRaw === null ? undefined : Number(statusRaw)
      const res = await listFormSchemas({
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
    create: (payload) => createFormSchema(payload as unknown as FormSchemaRequest),
    update: (id, payload) => {
      const version = lockVersions.get(Number(id))
      const request = { ...(payload as unknown as FormSchemaRequest), ...(version === undefined ? {} : { version }) }
      return updateFormSchema(Number(id), request)
    },
    remove: (id) => deleteFormSchema(Number(id)),
  },
  mapPageParams: (base) => ({ page: base.pageNum, size: base.pageSize }),
  messages: { create: '表单创建成功', update: '表单更新成功', remove: '表单已删除' },
  errorMessages: { load: '加载表单列表失败', create: '创建表单失败', update: '更新表单失败', remove: '删除表单失败' },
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
    await router.push({ path: '/lowcode/form-designer', query: { id: String(id) } })
    return
  }
  if (key === 'publish' || key === 'unpublish') {
    try {
      if (key === 'publish') {
        await publishFormSchema(id)
        ElMessage.success('表单已发布')
      } else {
        await unpublishFormSchema(id)
        ElMessage.success('表单已下线')
      }
      await pageRef.value?.fetchList()
    } catch (error) {
      showError(error, key === 'publish' ? '发布表单失败' : '下线表单失败')
    }
  }
}
</script>
