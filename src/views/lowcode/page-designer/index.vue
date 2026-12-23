<!--
  低代码页面设计器
  ------------------------------------------------------------------
  支持三种进入方式：
  - /lowcode/page-designer?id={id}：按主键加载页面元数据
  - /lowcode/page-designer?code={code}：按编码加载页面元数据
  - 无参数：从页面列表选择已有页面，或直接填写新建
  可视化编辑：列表列、搜索项、表单字段、行操作、工具栏与数据源；右侧实时预览与高级 JSON 编辑。
  schemaJson 按后端白名单实时校验（deserializePageSchema）；保存复用 updatePageSchema / createPageSchema，
  发布调用 publishPageSchema。
-->
<template>
  <div class="page-designer">
    <el-page-header title="页面设计器" @back="goBack">
      <template #content>
        <span class="page-designer__title">{{ form.name || '未命名页面' }}</span>
        <el-tag v-if="currentId" class="page-designer__tag" :type="form.status === 1 ? 'success' : 'info'">
          {{ form.status === 1 ? '已发布' : '草稿' }}
        </el-tag>
      </template>
      <template #extra>
        <div class="page-designer__actions">
          <el-select
            v-model="selectedId"
            class="page-designer__select"
            placeholder="选择已有页面"
            clearable
            @change="onSelectExisting"
          >
            <el-option v-for="item in options" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
          <el-button :loading="saving" @click="save">保存</el-button>
          <el-button type="success" :loading="publishing" :disabled="!currentId" @click="publish"> 发布 </el-button>
        </div>
      </template>
    </el-page-header>

    <el-alert
      v-if="loadError"
      data-testid="page-designer-load-error"
      class="page-designer__alert"
      type="error"
      :closable="false"
      show-icon
      title="加载页面失败"
      :description="loadError"
    />

    <el-form :model="form" label-width="100px" class="page-designer__form">
      <el-form-item label="页面编码">
        <el-input v-model="form.code" placeholder="如 customer_list" :disabled="Boolean(currentId)" />
      </el-form-item>
      <el-form-item label="页面名称">
        <el-input v-model="form.name" placeholder="如 客户列表" />
      </el-form-item>
      <el-form-item label="路由路径">
        <el-input v-model="form.routePath" placeholder="如 /lowcode/customer-list" />
      </el-form-item>
      <el-form-item label="菜单图标">
        <el-input v-model="form.icon" placeholder="如 User" />
      </el-form-item>
      <el-form-item label="权限码">
        <el-input v-model="form.perms" placeholder="如 lowcode:page:read" />
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="form.description" type="textarea" :rows="2" placeholder="页面用途说明" />
      </el-form-item>
    </el-form>

    <el-row :gutter="16" class="page-designer__workspace">
      <el-col :span="14">
        <div class="designer-panel">
          <div class="designer-section">
            <div class="designer-section__header">
              <span class="designer-section__title">表格列（{{ draft.columns.length }}）</span>
              <el-button size="small" data-testid="page-add-column" @click="onAddColumn">添加列</el-button>
            </div>
            <el-empty v-if="draft.columns.length === 0" description="暂无表格列" :image-size="50" />
            <div v-for="(column, index) in draft.columns" v-else :key="column.prop + index" class="designer-row">
              <el-input
                :model-value="column.prop"
                placeholder="字段 prop"
                @update:model-value="(value: string) => onUpdateColumn(index, { prop: value })"
              />
              <el-input
                :model-value="column.label"
                placeholder="列标题"
                @update:model-value="(value: string) => onUpdateColumn(index, { label: value })"
              />
              <el-button size="small" :disabled="index === 0" @click="onMoveColumn(index, -1)">上移</el-button>
              <el-button size="small" :disabled="index === draft.columns.length - 1" @click="onMoveColumn(index, 1)">
                下移
              </el-button>
              <el-button size="small" type="danger" @click="onRemoveColumn(index)">删除</el-button>
            </div>
          </div>

          <div class="designer-section">
            <div class="designer-section__header">
              <span class="designer-section__title">搜索项（{{ (draft.search ?? []).length }}）</span>
              <el-button size="small" data-testid="page-add-search" @click="onAddSearch">添加搜索项</el-button>
            </div>
            <el-empty v-if="(draft.search ?? []).length === 0" description="暂无搜索条件" :image-size="50" />
            <div v-for="(item, index) in draft.search ?? []" v-else :key="item.prop + index" class="designer-row">
              <el-input
                :model-value="item.prop"
                placeholder="字段 prop"
                @update:model-value="(value: string) => onUpdateSearch(index, { prop: value })"
              />
              <el-input
                :model-value="item.label"
                placeholder="搜索标签"
                @update:model-value="(value: string) => onUpdateSearch(index, { label: value })"
              />
              <el-button size="small" type="danger" @click="onRemoveSearch(index)">删除</el-button>
            </div>
          </div>

          <div class="designer-section">
            <div class="designer-section__header">
              <span class="designer-section__title">表单字段（{{ draft.form.length }}）</span>
              <FieldPalette testid-prefix="page-palette" @add="onAddFormField" />
            </div>
            <el-empty v-if="draft.form.length === 0" description="点击物料添加表单字段" :image-size="50" />
            <div v-for="(field, index) in draft.form" v-else :key="field.prop + index" class="designer-row">
              <el-input
                :model-value="field.prop"
                placeholder="字段 prop"
                @update:model-value="(value: string) => onUpdateFormField(index, { prop: value })"
              />
              <el-input
                :model-value="field.label"
                placeholder="字段标签"
                @update:model-value="(value: string) => onUpdateFormField(index, { label: value })"
              />
              <el-tag size="small">{{ field.control }}</el-tag>
              <el-button size="small" :disabled="index === 0" @click="onMoveFormField(index, -1)">上移</el-button>
              <el-button size="small" :disabled="index === draft.form.length - 1" @click="onMoveFormField(index, 1)">
                下移
              </el-button>
              <el-button size="small" type="danger" @click="onRemoveFormField(index)">删除</el-button>
            </div>
          </div>

          <div class="designer-section">
            <div class="designer-section__header">
              <span class="designer-section__title">行操作（{{ (draft.rowActions ?? []).length }}）</span>
              <el-button size="small" data-testid="page-add-row-action" @click="onAddRowAction">添加行操作</el-button>
            </div>
            <div v-for="(action, index) in draft.rowActions ?? []" :key="action.key + index" class="designer-row">
              <el-input
                :model-value="action.key"
                placeholder="操作 key"
                @update:model-value="(value: string) => onUpdateRowAction(index, { key: value })"
              />
              <el-input
                :model-value="action.label"
                placeholder="操作文案"
                @update:model-value="(value: string) => onUpdateRowAction(index, { label: value })"
              />
              <el-button size="small" type="danger" @click="onRemoveRowAction(index)">删除</el-button>
            </div>
          </div>

          <div class="designer-section">
            <div class="designer-section__header">
              <span class="designer-section__title">工具栏（{{ (draft.toolbar ?? []).length }}）</span>
              <el-button size="small" data-testid="page-add-toolbar" @click="onAddToolbar">添加工具栏按钮</el-button>
            </div>
            <div v-for="(action, index) in draft.toolbar ?? []" :key="action.key + index" class="designer-row">
              <el-input
                :model-value="action.key"
                placeholder="按钮 key"
                @update:model-value="(value: string) => onUpdateToolbar(index, { key: value })"
              />
              <el-input
                :model-value="action.label"
                placeholder="按钮文案"
                @update:model-value="(value: string) => onUpdateToolbar(index, { label: value })"
              />
              <el-button size="small" type="danger" @click="onRemoveToolbar(index)">删除</el-button>
            </div>
          </div>

          <div class="designer-section">
            <div class="designer-section__header">
              <span class="designer-section__title">运行期数据源</span>
              <el-button
                v-if="!draft.dataSource"
                size="small"
                data-testid="page-add-datasource"
                @click="onAddDataSource"
              >
                配置数据源
              </el-button>
              <el-button
                v-else
                size="small"
                type="danger"
                data-testid="page-remove-datasource"
                @click="onRemoveDataSource"
              >
                移除数据源
              </el-button>
            </div>
            <template v-if="draft.dataSource">
              <div class="designer-row">
                <span class="designer-row__label">基础地址</span>
                <el-input
                  data-testid="page-datasource-base-url"
                  :model-value="draft.dataSource.baseUrl"
                  placeholder="/admin-api/v1/customers"
                  @update:model-value="onBaseUrlChange"
                />
              </div>
              <div class="designer-row">
                <span class="designer-row__label">主键字段</span>
                <el-input
                  :model-value="draft.dataSource.idField ?? ''"
                  placeholder="id"
                  @update:model-value="(value: string) => onDataSourceParamChange({ idField: value || undefined })"
                />
                <span class="designer-row__label">页码参数</span>
                <el-input
                  :model-value="draft.dataSource.pageParam ?? ''"
                  placeholder="page"
                  @update:model-value="(value: string) => onDataSourceParamChange({ pageParam: value || undefined })"
                />
                <span class="designer-row__label">每页参数</span>
                <el-input
                  :model-value="draft.dataSource.sizeParam ?? ''"
                  placeholder="size"
                  @update:model-value="(value: string) => onDataSourceParamChange({ sizeParam: value || undefined })"
                />
              </div>
              <div v-for="op in PAGE_OPERATIONS" :key="op" class="designer-row">
                <span class="designer-row__label">{{ op }}</span>
                <el-input
                  :data-testid="`page-datasource-op-${op}`"
                  :model-value="operationUrl(op)"
                  placeholder="留空使用缺省 REST 地址"
                  @update:model-value="(value: string) => onOperationUrlChange(op, value)"
                />
                <el-select
                  :model-value="operationMethod(op)"
                  :disabled="operationUrl(op) === ''"
                  class="designer-row__select"
                  @update:model-value="(value: DataSourceOperation['method']) => onOperationMethodChange(op, value)"
                >
                  <el-option
                    v-for="method in allowedOperationMethods(op)"
                    :key="method"
                    :label="method"
                    :value="method"
                  />
                </el-select>
              </div>
            </template>
            <div v-else class="designer-section__hint">未配置数据源时页面仅用于只读预览，不会发起业务请求。</div>
          </div>
        </div>
      </el-col>

      <el-col :span="10">
        <div class="page-designer__preview">
          <div class="page-designer__preview-title">运行期预览</div>
          <el-alert
            v-if="parseError"
            data-testid="page-designer-parse-error"
            type="error"
            :closable="false"
            show-icon
            title="Schema 校验失败"
            :description="parseError"
          />
          <SchemaPage v-else :schema-json="form.schemaJson" preview />
        </div>
        <div class="page-designer__preview">
          <div class="page-designer__preview-title">高级 JSON（导入/排查）</div>
          <el-input
            v-model="form.schemaJson"
            data-testid="page-designer-schema"
            type="textarea"
            :rows="12"
            placeholder='{"title":"客户列表","columns":[],"form":[]}'
          />
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  createPageSchema,
  getPageSchema,
  getPageSchemaByCode,
  listPageSchemas,
  publishPageSchema,
  updatePageSchema,
  type PageSchemaDTO,
  type PageSchemaRequest,
} from '@/api/lowcode'
import {
  deserializePageSchema,
  type DataSourceOperation,
  type FieldControl,
  type PageDataSource,
  type PageSchemaJson,
} from '@/components/pro/schema'
import SchemaPage from '@/components/pro/SchemaPage.vue'
import {
  PAGE_OPERATIONS,
  addColumn,
  addPageFormField,
  addRowAction,
  addSearchItem,
  addToolbarAction,
  allowedOperationMethods,
  clearDataSource,
  defaultOperationMethod,
  emptyPageSchema,
  moveColumn,
  movePageFormField,
  removeColumn,
  removePageFormField,
  removeRowAction,
  removeSearchItem,
  removeToolbarAction,
  serializeSchema,
  setDataSource,
  setDataSourceOperation,
  updateColumn,
  updatePageFormField,
  updateRowAction,
  updateSearchItem,
  updateToolbarAction,
} from '../designer-model'
import FieldPalette from '../components/FieldPalette.vue'

const route = useRoute()
const router = useRouter()

/** 设计器可编辑状态 */
const form = reactive({
  code: '',
  name: '',
  description: '',
  routePath: '',
  icon: '',
  perms: '',
  schemaJson: '{"title":"新建页面","columns":[],"form":[]}',
  status: 0,
})

/** 当前编辑中的可视化页面 schema（由合法 schemaJson 同步） */
const draft = ref<PageSchemaJson>(emptyPageSchema())
const currentId = ref(0)
const options = ref<PageSchemaDTO[]>([])
const selectedId = ref<number | undefined>(undefined)
const currentLockVersion = ref<number | undefined>(undefined)
const saving = ref(false)
const publishing = ref(false)
const loadError = ref('')

/** 解析/白名单校验错误（空串表示合法） */
const parseError = computed<string>(() => {
  try {
    deserializePageSchema(form.schemaJson)
    return ''
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
})

/** 解析并校验页面草稿（保留 dataSource/formCode 等原始配置） */
function parseDraft(json: string): PageSchemaJson | null {
  try {
    const validated = deserializePageSchema(json)
    const raw = JSON.parse(json) as PageSchemaJson
    return raw && typeof raw === 'object' ? raw : primaryDraftFallback(validated)
  } catch {
    return null
  }
}

/** 仅在 JSON 解析异常时使用的最小空页面兜底 */
function primaryDraftFallback(_validated: unknown): PageSchemaJson {
  return emptyPageSchema()
}

/** schemaJson 文本变化时同步可视化草稿（非法 JSON 保留上次合法草稿并展示错误） */
watch(
  () => form.schemaJson,
  (json) => {
    const parsed = parseDraft(json)
    if (parsed) {
      draft.value = parsed
    }
  },
  { immediate: true },
)

/** 把可视化变更写回 schemaJson */
function applyDraft(next: PageSchemaJson): void {
  draft.value = next
  form.schemaJson = serializeSchema(next)
}

/** 读取某操作 URL */
function operationUrl(op: keyof NonNullable<PageDataSource['operations']>): string {
  return draft.value.dataSource?.operations?.[op]?.url ?? ''
}

/** 读取某操作方法（默认按 REST 约定） */
function operationMethod(op: keyof NonNullable<PageDataSource['operations']>): DataSourceOperation['method'] {
  return draft.value.dataSource?.operations?.[op]?.method ?? defaultOperationMethod(op)
}

/** 添加列 */
function onAddColumn(): void {
  applyDraft(addColumn(draft.value))
}

/** 更新列 */
function onUpdateColumn(index: number, patch: { prop?: string; label?: string }): void {
  applyDraft(updateColumn(draft.value, index, patch))
}

/** 移动列 */
function onMoveColumn(index: number, direction: -1 | 1): void {
  applyDraft(moveColumn(draft.value, index, direction))
}

/** 删除列 */
function onRemoveColumn(index: number): void {
  applyDraft(removeColumn(draft.value, index))
}

/** 添加搜索项 */
function onAddSearch(): void {
  applyDraft(addSearchItem(draft.value))
}

/** 更新搜索项 */
function onUpdateSearch(index: number, patch: { prop?: string; label?: string }): void {
  applyDraft(updateSearchItem(draft.value, index, patch))
}

/** 删除搜索项 */
function onRemoveSearch(index: number): void {
  applyDraft(removeSearchItem(draft.value, index))
}

/** 添加表单字段 */
function onAddFormField(control: FieldControl): void {
  applyDraft(addPageFormField(draft.value, control))
}

/** 更新表单字段 */
function onUpdateFormField(index: number, patch: { prop?: string; label?: string }): void {
  applyDraft(updatePageFormField(draft.value, index, patch))
}

/** 移动表单字段 */
function onMoveFormField(index: number, direction: -1 | 1): void {
  applyDraft(movePageFormField(draft.value, index, direction))
}

/** 删除表单字段 */
function onRemoveFormField(index: number): void {
  applyDraft(removePageFormField(draft.value, index))
}

/** 添加行操作 */
function onAddRowAction(): void {
  applyDraft(addRowAction(draft.value))
}

/** 更新行操作 */
function onUpdateRowAction(index: number, patch: { key?: string; label?: string }): void {
  applyDraft(updateRowAction(draft.value, index, patch))
}

/** 删除行操作 */
function onRemoveRowAction(index: number): void {
  applyDraft(removeRowAction(draft.value, index))
}

/** 添加工具栏按钮 */
function onAddToolbar(): void {
  applyDraft(addToolbarAction(draft.value))
}

/** 更新工具栏按钮 */
function onUpdateToolbar(index: number, patch: { key?: string; label?: string }): void {
  applyDraft(updateToolbarAction(draft.value, index, patch))
}

/** 删除工具栏按钮 */
function onRemoveToolbar(index: number): void {
  applyDraft(removeToolbarAction(draft.value, index))
}

/** 启用数据源配置（默认同源 admin 路径，后续由用户填写实际接口） */
function onAddDataSource(): void {
  applyDraft(setDataSource(draft.value, { baseUrl: '/admin-api/v1/', pageParam: 'page', sizeParam: 'size' }))
}

/** 移除数据源配置 */
function onRemoveDataSource(): void {
  applyDraft(clearDataSource(draft.value))
}

/** 更新数据源基础地址 */
function onBaseUrlChange(value: string): void {
  applyDraft(setDataSource(draft.value, { baseUrl: value }))
}

/** 更新数据源参数名（空值从配置中移除） */
function onDataSourceParamChange(patch: Partial<Pick<PageDataSource, 'idField' | 'pageParam' | 'sizeParam'>>): void {
  const nextPatch: Partial<Omit<PageDataSource, 'operations'>> = {}
  for (const key of ['idField', 'pageParam', 'sizeParam'] as const) {
    if (key in patch) {
      if (patch[key] === undefined) {
        const next = setDataSource(draft.value, {})
        if (next.dataSource) delete next.dataSource[key]
        applyDraft(next)
        return
      }
      nextPatch[key] = patch[key]
    }
  }
  applyDraft(setDataSource(draft.value, nextPatch))
}

/** 更新某操作 URL（留空即删除自定义操作，回落缺省 REST 推导） */
function onOperationUrlChange(op: keyof NonNullable<PageDataSource['operations']>, value: string): void {
  const url = value.trim()
  if (url === '') {
    applyDraft(setDataSourceOperation(draft.value, op, undefined))
    return
  }
  applyDraft(setDataSourceOperation(draft.value, op, { url, method: operationMethod(op) }))
}

/** 更新某操作 HTTP 方法 */
function onOperationMethodChange(
  op: keyof NonNullable<PageDataSource['operations']>,
  method: DataSourceOperation['method'],
): void {
  const url = operationUrl(op)
  if (url === '') return
  applyDraft(setDataSourceOperation(draft.value, op, { url, method }))
}

/** 用后端 DTO 回填设计器状态 */
function fill(dto: PageSchemaDTO): void {
  currentId.value = dto.id
  selectedId.value = dto.id
  form.code = dto.code
  form.name = dto.name
  form.description = dto.description ?? ''
  form.routePath = dto.routePath ?? ''
  form.icon = dto.icon ?? ''
  form.perms = dto.perms ?? ''
  form.schemaJson = dto.schemaJson
  form.status = dto.status
  currentLockVersion.value = dto.lockVersion
}

/** 新建空白草稿（未保存） */
function resetBlank(): void {
  currentId.value = 0
  selectedId.value = undefined
  currentLockVersion.value = undefined
  form.code = ''
  form.name = ''
  form.description = ''
  form.routePath = ''
  form.icon = ''
  form.perms = ''
  form.schemaJson = '{"title":"新建页面","columns":[],"form":[]}'
  form.status = 0
}

/** 加载页面列表供选择器展示 */
async function loadOptions(): Promise<void> {
  try {
    const res = await listPageSchemas({ page: 1, size: 100 })
    options.value = res.list ?? []
  } catch {
    options.value = []
  }
}

/** 选择已有页面后加载详情 */
async function onSelectExisting(id: number | undefined): Promise<void> {
  if (id === undefined || id === null) {
    resetBlank()
    return
  }
  try {
    fill(await getPageSchema(id))
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : String(error)
  }
}

/** 初始加载：按 id / code 拉取，缺省展示列表选择器与新建态 */
async function init(): Promise<void> {
  const idParam = typeof route.query.id === 'string' ? route.query.id : ''
  const codeParam = typeof route.query.code === 'string' ? route.query.code : ''
  await loadOptions()
  if (idParam !== '') {
    try {
      fill(await getPageSchema(Number(idParam)))
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : String(error)
    }
    return
  }
  if (codeParam !== '') {
    try {
      fill(await getPageSchemaByCode(codeParam))
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : String(error)
    }
  }
}

/** 保存（新建走 create，编辑走 update），保存前校验必填项与 schemaJson */
async function save(): Promise<void> {
  if (form.code.trim() === '') {
    ElMessage.warning('请输入页面编码')
    return
  }
  if (form.name.trim() === '') {
    ElMessage.warning('请输入页面名称')
    return
  }
  if (form.routePath.trim() === '') {
    ElMessage.warning('请输入路由路径')
    return
  }
  if (parseError.value !== '') {
    ElMessage.error(parseError.value || 'schemaJson 校验失败')
    return
  }
  const payload: PageSchemaRequest = {
    code: form.code.trim(),
    name: form.name.trim(),
    description: form.description,
    routePath: form.routePath.trim(),
    icon: form.icon,
    perms: form.perms,
    schemaJson: form.schemaJson,
  }
  if (currentId.value > 0) payload.version = currentLockVersion.value
  saving.value = true
  try {
    const saved =
      currentId.value > 0 ? await updatePageSchema(currentId.value, payload) : await createPageSchema(payload)
    if (saved) fill(saved)
    ElMessage.success('页面已保存')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存页面失败')
  } finally {
    saving.value = false
  }
}

/** 发布当前已保存页面 */
async function publish(): Promise<void> {
  if (currentId.value <= 0) {
    ElMessage.warning('请先保存页面')
    return
  }
  publishing.value = true
  try {
    const published = await publishPageSchema(currentId.value)
    if (published) fill(published)
    ElMessage.success('页面已发布')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '发布页面失败')
  } finally {
    publishing.value = false
  }
}

/** 返回页面管理列表 */
function goBack(): void {
  void router.push('/lowcode/page')
}

onMounted(() => void init())
</script>

<style scoped>
.page-designer__title {
  font-weight: 600;
}
.page-designer__tag {
  margin-left: 8px;
}
.page-designer__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.page-designer__select {
  width: 200px;
}
.page-designer__alert {
  margin: 12px 0;
}
.page-designer__form {
  margin-top: 12px;
}
.page-designer__workspace {
  margin-top: 12px;
}
.designer-panel {
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
}
.designer-section {
  margin-bottom: 16px;
}
.designer-section__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}
.designer-section__title {
  font-weight: 600;
}
.designer-section__hint {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.designer-palette {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.designer-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}
.designer-row__label {
  min-width: 64px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.designer-row__select {
  width: 110px;
}
.page-designer__preview {
  margin-bottom: 12px;
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
}
.page-designer__preview-title {
  margin-bottom: 8px;
  font-weight: 600;
}
</style>
