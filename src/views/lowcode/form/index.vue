<!--
  低代码表单管理
  ------------------------------------------------------------------
  基于 ProPage 的标准 CRUD：分页列表、关键字/状态搜索、创建/编辑/删除，
  以及发布/下线/进入设计器三类自定义行操作。
  后端接口：/admin-api/v1/lowcode/forms（权限 lowcode:form:*）。
-->
<template>
  <ProPage ref="pageRef" :schema="renderSchema" @toolbar="onToolbar" @row-action="onRowAction">
    <template #col-releaseVersion="{ row }">
      {{ row.releaseVersion ? `v${row.releaseVersion}` : '-' }}
    </template>
  </ProPage>
  <ReleaseHistoryDrawer
    v-model="historyVisible"
    type="form"
    :schema-id="historyId"
    :schema-name="historyName"
    @rolled-back="onRolledBack"
  />
  <el-dialog v-model="templateVisible" title="从模板创建表单" width="560px">
    <el-form label-width="90px">
      <el-form-item label="选择模板">
        <el-select
          v-model="selectedTemplateKey"
          data-testid="form-template-select"
          filterable
          placeholder="请选择模板"
          style="width: 100%"
        >
          <el-option
            v-for="item in templates"
            :key="item.key"
            :label="item.description ? `${item.name}（${item.key}）` : item.name"
            :value="item.key"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <el-empty v-if="!templateLoading && templates.length === 0" description="暂无可用表单模板" :image-size="50" />
    <template #footer>
      <el-button @click="templateVisible = false">取消</el-button>
      <el-button
        type="primary"
        :loading="creatingFromTemplate"
        :disabled="!selectedTemplateKey"
        data-testid="form-template-create"
        @click="createFromTemplate"
      >
        创建草稿
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import ProPage from '@/components/pro/ProPage.vue'
import type { PageSchema, RenderableSchema } from '@/components/pro/schema'
import {
  cloneFormSchema,
  createFormSchema,
  deleteFormSchema,
  listFormSchemas,
  listLowcodeTemplates,
  publishFormSchema,
  unpublishFormSchema,
  updateFormSchema,
  type FormSchemaDTO,
  type FormSchemaRequest,
  type LowcodeTemplateDTO,
} from '@/api/lowcode'
import { showError } from '@/utils/request'
import ReleaseHistoryDrawer from '../components/ReleaseHistoryDrawer.vue'

/** 列表行 id → 乐观锁版本号（更新草稿时随请求回传 version） */
const lockVersions = new Map<string, number>()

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
  toolbar: [{ key: 'from-template', label: '从模板创建', type: 'primary', permission: 'lowcode:form:create' }],
  columns: [
    { prop: 'code', label: '表单编码', minWidth: 160 },
    { prop: 'name', label: '表单名称', minWidth: 160 },
    { prop: 'version', label: '版本', width: 80 },
    { prop: 'releaseVersion', label: '线上版本', width: 100, slot: 'releaseVersion' },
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
    { key: 'clone', label: '克隆', type: 'info', permission: 'lowcode:form:create' },
    { key: 'history', label: '版本历史', type: 'primary', permission: 'lowcode:form:read' },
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
        if (typeof item.lockVersion === 'number') lockVersions.set(String(item.id), item.lockVersion)
        else lockVersions.delete(String(item.id))
      }
      return { list, total: res.total ?? 0 }
    },
    create: (payload) => createFormSchema(payload as unknown as FormSchemaRequest),
    update: (id, payload) => {
      const version = lockVersions.get(String(id))
      const request = { ...(payload as unknown as FormSchemaRequest), ...(version === undefined ? {} : { version }) }
      return updateFormSchema(id as string | number, request)
    },
    remove: (id) => deleteFormSchema(id as string | number),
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
/** 版本历史抽屉状态 */
const historyVisible = ref(false)
const historyId = ref<string | number>(0)
const historyName = ref('')
/** 从模板创建弹窗状态 */
const templateVisible = ref(false)
const templateLoading = ref(false)
const creatingFromTemplate = ref(false)
const templates = ref<LowcodeTemplateDTO[]>([])
const selectedTemplateKey = ref('')

/**
 * 基于模板 key + 时间戳生成合法且唯一的草稿编码。
 * @param key 模板 key
 * @returns 小写字母开头的编码
 */
function buildTemplateCode(key: string): string {
  const base = (key || 'template')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
  const safe = /^[a-z]/.test(base) ? base : `tpl_${base || 'template'}`
  return `${safe}_${Date.now()}`
}

/**
 * 工具栏动作：处理自定义的「从模板创建」。
 * @param key 动作标识
 */
function onToolbar(key: string): void {
  if (key === 'from-template') {
    void openTemplateDialog()
  }
}

/** 打开模板选择弹窗并加载表单类型模板 */
async function openTemplateDialog(): Promise<void> {
  templateVisible.value = true
  templateLoading.value = true
  try {
    const res = await listLowcodeTemplates()
    templates.value = (Array.isArray(res) ? res : []).filter((item) => (item.type ?? '').toUpperCase() === 'FORM')
    selectedTemplateKey.value = templates.value[0]?.key ?? ''
  } catch (error) {
    templates.value = []
    selectedTemplateKey.value = ''
    showError(error, '加载表单模板失败')
  } finally {
    templateLoading.value = false
  }
}

/** 使用所选模板直接创建草稿并刷新列表 */
async function createFromTemplate(): Promise<void> {
  const template = templates.value.find((item) => item.key === selectedTemplateKey.value)
  if (!template) {
    ElMessage.warning('请选择表单模板')
    return
  }
  creatingFromTemplate.value = true
  try {
    await createFormSchema({
      code: buildTemplateCode(template.key),
      name: template.name,
      description: template.description ?? '',
      schemaJson: template.schemaJson || '{"title":"新建表单","form":[]}',
    })
    ElMessage.success('已从模板创建表单草稿')
    templateVisible.value = false
    await pageRef.value?.fetchList()
  } catch (error) {
    showError(error, '从模板创建表单失败')
  } finally {
    creatingFromTemplate.value = false
  }
}

/**
 * 自定义行操作处理：发布 / 下线 / 克隆 / 版本历史 / 进入设计器。
 * 内置 edit/delete 已由 ProPage 内部处理，此处忽略。
 * @param key 动作标识
 * @param row 行数据
 */
async function onRowAction(key: string, row: Record<string, unknown>): Promise<void> {
  const id = row.id as string | number
  if (key === 'designer') {
    await router.push({ path: '/lowcode/form-designer', query: { id: String(id) } })
    return
  }
  if (key === 'history') {
    historyId.value = id
    historyName.value = typeof row.name === 'string' ? row.name : ''
    historyVisible.value = true
    return
  }
  if (key === 'clone') {
    try {
      await cloneFormSchema(id)
      ElMessage.success('表单已克隆为草稿')
      await pageRef.value?.fetchList()
    } catch (error) {
      showError(error, '克隆表单失败')
    }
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

/** 版本回滚成功：提示并刷新列表 */
function onRolledBack(): void {
  ElMessage.success('已回滚到指定版本')
  void pageRef.value?.fetchList()
}
</script>
