<!--
  低代码页面管理
  ------------------------------------------------------------------
  基于 ProPage 的标准 CRUD：分页列表、关键字/状态搜索、创建/编辑/删除，
  以及发布/下线/进入设计器三类自定义行操作。
  后端接口：/admin-api/v1/lowcode/pages（权限 lowcode:page:*）。
-->
<template>
  <ProPage ref="pageRef" :schema="renderSchema" @toolbar="onToolbar" @row-action="onRowAction">
    <template #col-releaseVersion="{ row }">
      {{ row.releaseVersion ? `v${row.releaseVersion}` : '-' }}
    </template>
    <template #toolbar-extra="{ selectedRows, clearSelection }">
      <el-button
        v-permission="'lowcode:page:publish'"
        type="success"
        data-testid="page-batch-publish"
        :disabled="!selectedRows || selectedRows.length === 0"
        :loading="batchPublishing"
        @click="onBatchPublish(selectedRows ?? [], clearSelection)"
      >
        批量发布
      </el-button>
      <el-button
        v-permission="'lowcode:page:publish'"
        type="warning"
        data-testid="page-batch-unpublish"
        :disabled="!selectedRows || selectedRows.length === 0"
        :loading="batchUnpublishing"
        @click="onBatchUnpublish(selectedRows ?? [], clearSelection)"
      >
        批量下线
      </el-button>
      <el-button
        v-permission="'lowcode:page:delete'"
        type="danger"
        data-testid="page-batch-delete"
        :disabled="!selectedRows || selectedRows.length === 0"
        :loading="batchDeleting"
        @click="onBatchDelete(selectedRows ?? [], clearSelection)"
      >
        批量删除
      </el-button>
    </template>
  </ProPage>
  <ReleaseHistoryDrawer
    v-model="historyVisible"
    type="page"
    :schema-id="historyId"
    :schema-name="historyName"
    @rolled-back="onRolledBack"
  />
  <el-dialog v-model="templateVisible" title="从模板创建页面" width="560px">
    <el-form label-width="90px">
      <el-form-item label="选择模板">
        <el-select
          v-model="selectedTemplateKey"
          data-testid="page-template-select"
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
    <el-empty v-if="!templateLoading && templates.length === 0" description="暂无可用页面模板" :image-size="50" />
    <template #footer>
      <el-button @click="templateVisible = false">取消</el-button>
      <el-button
        type="primary"
        :loading="creatingFromTemplate"
        :disabled="!selectedTemplateKey"
        data-testid="page-template-create"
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
import { ElMessage, ElMessageBox } from 'element-plus'
import ProPage from '@/components/pro/ProPage.vue'
import type { PageSchema, RenderableSchema } from '@/components/pro/schema'
import {
  clonePageSchema,
  createPageSchema,
  deletePageSchema,
  listLowcodeTemplates,
  listPageSchemas,
  publishPageSchema,
  unpublishPageSchema,
  updatePageSchema,
  type LowcodeTemplateDTO,
  type PageSchemaDTO,
  type PageSchemaRequest,
} from '@/api/lowcode'
import { showError } from '@/utils/request'
import ReleaseHistoryDrawer from '../components/ReleaseHistoryDrawer.vue'

/** 列表行 id → 乐观锁版本号（更新草稿时随请求回传 version） */
const lockVersions = new Map<string, number>()

/** 页面弹窗模型（仅包含可编辑字段） */
interface PageFormModel {
  code: string
  name: string
  routePath: string
  icon: string
  perms: string
  description: string
  registerMenu: boolean
  menuParentId: number
  menuSort: number
  menuVisible: number
  schemaJson: string
}

/** 列表页声明式 schema */
const schema: PageSchema<PageSchemaDTO, PageFormModel> = {
  key: 'lowcode-page',
  title: '页面',
  paginated: true,
  selectable: true,
  toolbar: [{ key: 'from-template', label: '从模板创建', type: 'primary', permission: 'lowcode:page:create' }],
  columns: [
    { prop: 'code', label: '页面编码', minWidth: 160 },
    { prop: 'name', label: '页面名称', minWidth: 160 },
    { prop: 'routePath', label: '路由路径', minWidth: 200, showOverflowTooltip: true },
    { prop: 'perms', label: '权限码', minWidth: 160, showOverflowTooltip: true },
    { prop: 'version', label: '版本', width: 80 },
    { prop: 'releaseVersion', label: '线上版本', width: 100, slot: 'releaseVersion' },
    { prop: 'menuId', label: '菜单ID', width: 100 },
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
    { prop: 'registerMenu', label: '登记为菜单', control: 'switch', defaultValue: false },
    { prop: 'menuParentId', label: '父菜单ID', control: 'number', placeholder: '0 表示顶级菜单', defaultValue: 0 },
    { prop: 'menuSort', label: '菜单排序', control: 'number', placeholder: '越小越靠前', defaultValue: 0 },
    {
      prop: 'menuVisible',
      label: '菜单显示',
      control: 'select',
      defaultValue: 1,
      options: [
        { value: 1, label: '显示' },
        { value: 0, label: '隐藏' },
      ],
    },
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
    { key: 'clone', label: '克隆', type: 'info', permission: 'lowcode:page:create' },
    { key: 'history', label: '版本历史', type: 'primary', permission: 'lowcode:page:read' },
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
        if (typeof item.lockVersion === 'number') lockVersions.set(String(item.id), item.lockVersion)
        else lockVersions.delete(String(item.id))
      }
      return { list, total: res.total ?? 0 }
    },
    create: (payload) => createPageSchema(payload as unknown as PageSchemaRequest),
    update: (id, payload) => {
      const version = lockVersions.get(String(id))
      const request = { ...(payload as unknown as PageSchemaRequest), ...(version === undefined ? {} : { version }) }
      return updatePageSchema(id as string | number, request)
    },
    remove: (id) => deletePageSchema(id as string | number),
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
/** 批量删除进行中 */
const batchDeleting = ref(false)
/** 批量发布进行中 */
const batchPublishing = ref(false)
/** 批量下线进行中 */
const batchUnpublishing = ref(false)

/** 页面状态：已发布 */
const PAGE_STATUS_PUBLISHED = 1

/** 解析行标识用于失败提示 */
function rowLabel(row: Record<string, unknown>): string {
  return typeof row.code === 'string' && row.code !== '' ? row.code : String(row.id)
}

/** 批量确认弹窗 */
async function confirmBatch(title: string, message: string, confirmButtonText: string): Promise<boolean> {
  try {
    await ElMessageBox.confirm(message, title, {
      type: 'warning',
      confirmButtonText,
      cancelButtonText: '取消',
    })
    return true
  } catch {
    return false
  }
}

/**
 * 批量发布选中页面：仅草稿/已下线页面（status!=1）参与，已发布行跳过；
 * 逐条调用发布接口，失败项汇总提示后刷新列表。
 * @param rows 表格勾选的行
 * @param clearSelection 清空勾选回调
 */
async function onBatchPublish(rows: Array<Record<string, unknown>>, clearSelection?: () => void): Promise<void> {
  const targets = rows.filter((row) => Number(row.status) !== PAGE_STATUS_PUBLISHED)
  if (targets.length === 0) {
    ElMessage.warning('选中的页面均已发布')
    return
  }
  const skipped = rows.length - targets.length
  const message =
    skipped > 0
      ? `确认发布选中的 ${targets.length} 个页面？另有 ${skipped} 个已发布页面将被跳过。`
      : `确认发布选中的 ${targets.length} 个页面？`
  if (!(await confirmBatch('批量发布确认', message, '发布'))) {
    return
  }
  batchPublishing.value = true
  const failed: string[] = []
  try {
    for (const row of targets) {
      const id = row.id as string | number
      try {
        await publishPageSchema(id)
      } catch {
        failed.push(rowLabel(row))
      }
    }
    if (failed.length === 0) {
      ElMessage.success(`已发布 ${targets.length} 个页面`)
    } else {
      ElMessage.warning(
        `成功发布 ${targets.length - failed.length} 个，${failed.length} 个发布失败：${failed.join('、')}`,
      )
    }
    clearSelection?.()
    await pageRef.value?.fetchList()
  } finally {
    batchPublishing.value = false
  }
}

/**
 * 批量下线选中页面：仅已发布页面（status=1）参与，未发布行跳过；
 * 逐条调用下线接口，失败项汇总提示后刷新列表。
 * @param rows 表格勾选的行
 * @param clearSelection 清空勾选回调
 */
async function onBatchUnpublish(rows: Array<Record<string, unknown>>, clearSelection?: () => void): Promise<void> {
  const targets = rows.filter((row) => Number(row.status) === PAGE_STATUS_PUBLISHED)
  if (targets.length === 0) {
    ElMessage.warning('仅已发布页面可批量下线')
    return
  }
  const skipped = rows.length - targets.length
  const message =
    skipped > 0
      ? `确认下线选中的 ${targets.length} 个已发布页面？另有 ${skipped} 个未发布页面将被跳过。`
      : `确认下线选中的 ${targets.length} 个已发布页面？`
  if (!(await confirmBatch('批量下线确认', message, '下线'))) {
    return
  }
  batchUnpublishing.value = true
  const failed: string[] = []
  try {
    for (const row of targets) {
      const id = row.id as string | number
      try {
        await unpublishPageSchema(id)
      } catch {
        failed.push(rowLabel(row))
      }
    }
    if (failed.length === 0) {
      ElMessage.success(`已下线 ${targets.length} 个页面`)
    } else {
      ElMessage.warning(
        `成功下线 ${targets.length - failed.length} 个，${failed.length} 个下线失败：${failed.join('、')}`,
      )
    }
    clearSelection?.()
    await pageRef.value?.fetchList()
  } finally {
    batchUnpublishing.value = false
  }
}

/**
 * 批量删除选中页面：草稿直接删除，已发布页面先下线再删除；
 * 下线或删除失败的行汇总提示后刷新列表。
 * @param rows 表格勾选的行
 * @param clearSelection 清空勾选回调
 */
async function onBatchDelete(rows: Array<Record<string, unknown>>, clearSelection?: () => void): Promise<void> {
  if (rows.length === 0) {
    ElMessage.warning('请先勾选要删除的页面')
    return
  }
  const published = rows.filter((row) => Number(row.status) === PAGE_STATUS_PUBLISHED).length
  const message =
    published > 0
      ? `确认删除选中的 ${rows.length} 个页面？其中 ${published} 个已发布页面将先下线再删除，此操作不可撤销。`
      : `确认删除选中的 ${rows.length} 个页面？此操作不可撤销。`
  if (!(await confirmBatch('批量删除确认', message, '删除'))) {
    return
  }
  batchDeleting.value = true
  const failed: string[] = []
  try {
    for (const row of rows) {
      const id = row.id as string | number
      try {
        if (Number(row.status) === PAGE_STATUS_PUBLISHED) {
          await unpublishPageSchema(id)
        }
        await deletePageSchema(id)
      } catch {
        failed.push(rowLabel(row))
      }
    }
    if (failed.length === 0) {
      ElMessage.success(`已删除 ${rows.length} 个页面`)
    } else {
      ElMessage.warning(`成功删除 ${rows.length - failed.length} 个，${failed.length} 个删除失败：${failed.join('、')}`)
    }
    clearSelection?.()
    await pageRef.value?.fetchList()
  } finally {
    batchDeleting.value = false
  }
}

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

/** 打开模板选择弹窗并加载页面类型模板 */
async function openTemplateDialog(): Promise<void> {
  templateVisible.value = true
  templateLoading.value = true
  try {
    const res = await listLowcodeTemplates()
    templates.value = (Array.isArray(res) ? res : []).filter((item) => (item.type ?? '').toUpperCase() === 'PAGE')
    selectedTemplateKey.value = templates.value[0]?.key ?? ''
  } catch (error) {
    templates.value = []
    selectedTemplateKey.value = ''
    showError(error, '加载页面模板失败')
  } finally {
    templateLoading.value = false
  }
}

/** 使用所选模板直接创建页面草稿并刷新列表 */
async function createFromTemplate(): Promise<void> {
  const template = templates.value.find((item) => item.key === selectedTemplateKey.value)
  if (!template) {
    ElMessage.warning('请选择页面模板')
    return
  }
  const code = buildTemplateCode(template.key)
  creatingFromTemplate.value = true
  try {
    await createPageSchema({
      code,
      name: template.name,
      routePath: `/lowcode/render/${code}`,
      icon: '',
      perms: '',
      description: template.description ?? '',
      schemaJson: template.schemaJson || '{"title":"新建页面","columns":[],"form":[]}',
    })
    ElMessage.success('已从模板创建页面草稿')
    templateVisible.value = false
    await pageRef.value?.fetchList()
  } catch (error) {
    showError(error, '从模板创建页面失败')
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
    await router.push({ path: '/lowcode/page-designer', query: { id: String(id) } })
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
      await clonePageSchema(id)
      ElMessage.success('页面已克隆为草稿')
      await pageRef.value?.fetchList()
    } catch (error) {
      showError(error, '克隆页面失败')
    }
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

/** 版本回滚成功：提示并刷新列表 */
function onRolledBack(): void {
  ElMessage.success('已回滚到指定版本')
  void pageRef.value?.fetchList()
}
</script>
