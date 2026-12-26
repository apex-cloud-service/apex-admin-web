<!--
  低代码表单设计器
  ------------------------------------------------------------------
  支持三种进入方式：
  - /lowcode/form-designer?id={id}：按主键加载表单元数据
  - /lowcode/form-designer?code={code}：按编码加载表单元数据
  - 无参数：从表单列表选择已有表单，或直接填写新建
  可视化编辑：左侧物料面板添加字段，中间字段列表排序/删除，右侧属性面板与实时预览；
  高级 JSON 保留用于导入/排查。schemaJson 按后端白名单实时校验（deserializeFormSchema）。
  保存复用 updateFormSchema / createFormSchema，发布调用 publishFormSchema。
-->
<template>
  <div class="form-designer">
    <el-page-header title="表单设计器" @back="goBack">
      <template #content>
        <span class="form-designer__title">{{ form.name || '未命名表单' }}</span>
        <el-tag v-if="currentId" class="form-designer__tag" :type="form.status === 1 ? 'success' : 'info'">
          {{ form.status === 1 ? '工作副本：已发布' : '工作副本：草稿' }}
        </el-tag>
        <el-tag v-if="form.releaseVersion" class="form-designer__tag" type="success">
          线上版本 v{{ form.releaseVersion }}
        </el-tag>
      </template>
      <template #extra>
        <div class="form-designer__actions">
          <el-select
            v-model="selectedId"
            class="form-designer__select"
            placeholder="选择已有表单"
            clearable
            @change="onSelectExisting"
          >
            <el-option v-for="item in options" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
          <el-button :loading="saving" @click="save">保存</el-button>
          <el-button type="success" :loading="publishing" @click="publish"> 发布 </el-button>
          <el-button :disabled="!currentId" data-testid="form-open-history" @click="historyVisible = true">
            版本历史
          </el-button>
        </div>
      </template>
    </el-page-header>

    <el-alert
      v-if="loadError"
      data-testid="form-designer-load-error"
      class="form-designer__alert"
      type="error"
      :closable="false"
      show-icon
      title="加载表单失败"
      :description="loadError"
    />

    <el-form :model="form" label-width="100px" class="form-designer__form">
      <el-form-item label="表单编码">
        <el-input v-model="form.code" placeholder="如 customer_form" :disabled="Boolean(currentId)" />
      </el-form-item>
      <el-form-item label="表单名称">
        <el-input v-model="form.name" placeholder="如 客户信息" />
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="form.description" type="textarea" :rows="2" placeholder="表单用途说明" />
      </el-form-item>
    </el-form>

    <el-row :gutter="16" class="form-designer__workspace">
      <el-col :span="5">
        <div class="designer-panel">
          <div class="designer-panel__title">物料面板</div>
          <FieldPalette testid-prefix="form-palette" @add="onAddField" />
        </div>
      </el-col>
      <el-col :span="9">
        <div class="designer-panel">
          <div class="designer-panel__header">
            <span class="designer-panel__title">字段列表（{{ draft.form.length }}）</span>
            <div class="designer-panel__tools">
              <el-button size="small" data-testid="form-undo" :disabled="!canUndo" @click="undo"> 撤销 </el-button>
              <el-button size="small" data-testid="form-redo" :disabled="!canRedo" @click="redo"> 重做 </el-button>
              <el-button
                size="small"
                data-testid="form-copy-field"
                :disabled="selectedIndex === null"
                @click="copySelectedField"
              >
                复制
              </el-button>
              <el-button size="small" data-testid="form-paste-field" :disabled="!clipboardField" @click="pasteField">
                粘贴
              </el-button>
              <el-button
                size="small"
                data-testid="form-duplicate-field"
                :disabled="selectedIndex === null"
                @click="duplicateSelectedField"
              >
                克隆
              </el-button>
            </div>
          </div>
          <el-empty v-if="draft.form.length === 0" description="点击左侧物料添加字段" :image-size="50" />
          <div
            v-for="(field, index) in draft.form"
            v-else
            :key="field.prop + index"
            class="designer-field"
            :class="{ 'is-active': selectedIndex === index }"
            :data-testid="`form-field-item-${index}`"
            draggable="true"
            @dragstart="onDragStart(index)"
            @dragover.prevent
            @drop.prevent="onDrop(index)"
            @click="selectedIndex = index"
          >
            <div class="designer-field__main">
              <span class="designer-field__label">{{ field.label }}</span>
              <el-tag size="small">{{ field.control }}</el-tag>
              <el-tag v-if="isRequired(field)" size="small" type="danger">必填</el-tag>
            </div>
            <div class="designer-field__ops">
              <el-button size="small" :disabled="index === 0" @click.stop="onMoveField(index, -1)">上移</el-button>
              <el-button size="small" :disabled="index === draft.form.length - 1" @click.stop="onMoveField(index, 1)">
                下移
              </el-button>
              <el-button size="small" type="danger" @click.stop="onRemoveField(index)">删除</el-button>
            </div>
          </div>
        </div>
      </el-col>
      <el-col :span="10">
        <div class="designer-panel">
          <div class="designer-panel__title">属性设置</div>
          <FieldPropertyPanel
            :field="selectedField"
            :sibling-props="siblingProps"
            @update="onUpdateField"
            @add-option="onAddOption"
            @update-option="onUpdateOption"
            @remove-option="onRemoveOption"
          />
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="form-designer__bottom">
      <el-col :span="12">
        <div class="form-designer__preview">
          <div class="form-designer__preview-title">实时预览</div>
          <el-alert
            v-if="parseError"
            data-testid="form-designer-parse-error"
            type="error"
            :closable="false"
            show-icon
            title="Schema 校验失败"
            :description="parseError"
          />
          <template v-else>
            <div class="form-designer__preview-name">
              {{ draft.title || '未命名表单' }}（{{ draft.form.length }} 个字段）
            </div>
            <el-empty v-if="draft.form.length === 0" description="暂无字段" :image-size="60" />
            <el-descriptions v-else :column="1" border size="small">
              <el-descriptions-item v-for="field in draft.form" :key="field.prop" :label="field.label">
                <span>{{ field.prop }}</span>
                <el-tag class="form-designer__field-tag" size="small">{{ field.control }}</el-tag>
                <el-tag v-if="isRequired(field)" class="form-designer__field-tag" size="small" type="danger">
                  必填
                </el-tag>
              </el-descriptions-item>
            </el-descriptions>
          </template>
        </div>
      </el-col>
      <el-col :span="12">
        <div class="form-designer__preview">
          <div class="form-designer__preview-title">高级 JSON（导入/排查）</div>
          <el-input
            v-model="form.schemaJson"
            data-testid="form-designer-schema"
            type="textarea"
            :rows="12"
            placeholder='{"title":"客户信息","form":[]}'
          />
        </div>
      </el-col>
    </el-row>

    <el-dialog v-model="validationVisible" title="发布前校验未通过" width="640px">
      <el-alert type="error" :closable="false" show-icon title="请修正以下问题后再发布" />
      <ul class="form-designer__validation-errors" data-testid="form-validation-errors">
        <li v-for="(item, index) in validationErrors" :key="index">
          <code>{{ item.path }}</code>
          ：{{ item.message }}
        </li>
      </ul>
    </el-dialog>

    <ReleaseHistoryDrawer
      v-model="historyVisible"
      type="form"
      :schema-id="currentId"
      :schema-name="form.name"
      @rolled-back="onRolledBack"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  createFormSchema,
  getFormSchema,
  getFormSchemaByCode,
  listFormSchemas,
  publishFormSchema,
  updateFormSchema,
  validateFormSchema,
  type FormSchemaDTO,
  type FormSchemaRequest,
  type SchemaValidationError,
} from '@/api/lowcode'
import { deserializeFormSchema, type FieldControl, type FormField, type FormSchemaJson } from '@/components/pro/schema'
import {
  addField,
  appendFieldCopy,
  duplicateField,
  emptyFormSchema,
  moveField,
  removeField,
  reorderField,
  serializeSchema,
  updateField,
  updateFieldOptions,
} from '../designer-model'
import FieldPalette from '../components/FieldPalette.vue'
import FieldPropertyPanel from '../components/FieldPropertyPanel.vue'
import ReleaseHistoryDrawer from '../components/ReleaseHistoryDrawer.vue'

const route = useRoute()
const router = useRouter()

/** 设计器可编辑状态 */
const form = reactive({
  code: '',
  name: '',
  description: '',
  schemaJson: '{"title":"新建表单","form":[]}',
  status: 0,
  releaseVersion: undefined as number | undefined,
})

/** 当前编辑中的可视化 schema（由合法 schemaJson 同步） */
const draft = ref<FormSchemaJson>(emptyFormSchema())
/** 当前选中的字段下标 */
const selectedIndex = ref<number | null>(null)

/** 当前表单主键；0 表示尚未保存的新建态 */
const currentId = ref<number | string>(0)
/** 列表选择器数据源 */
const options = ref<FormSchemaDTO[]>([])
/** 列表选中的主键 */
const selectedId = ref<number | string | undefined>(undefined)
/** 当前已保存表单的乐观锁版本号（编辑态更新时回传） */
const currentLockVersion = ref<number | undefined>(undefined)
const saving = ref(false)
const publishing = ref(false)
const loadError = ref('')
/** 版本历史抽屉可见性 */
const historyVisible = ref(false)
/** 发布前校验错误弹窗 */
const validationVisible = ref(false)
const validationErrors = ref<SchemaValidationError[]>([])

/** 解析错误（空串表示合法） */
const parseError = computed<string>(() => {
  try {
    deserializeFormSchema(form.schemaJson)
    return ''
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
})

/** 当前选中字段 */
const selectedField = computed<FormField | null>(() => {
  if (selectedIndex.value === null) return null
  return draft.value.form[selectedIndex.value] ?? null
})

/** 同表单内其他字段的 prop（属性面板唯一性校验用） */
const siblingProps = computed<string[]>(() =>
  draft.value.form.filter((_, index) => index !== selectedIndex.value).map((field) => field.prop.trim()),
)

/** 撤销/重做历史栈（存 schemaJson 字符串，上限 50 步） */
const history = ref<string[]>([])
const historyIndex = ref(-1)

/** 剪贴板中的字段副本 */
const clipboardField = ref<FormField | null>(null)

/** 拖拽起始下标 */
const dragIndex = ref<number | null>(null)

/** 重置历史栈到指定 schema */
function resetHistory(json: string): void {
  history.value = [json]
  historyIndex.value = 0
}

/** 是否可撤销 */
const canUndo = computed(() => historyIndex.value > 0)
/** 是否可重做 */
const canRedo = computed(() => historyIndex.value < history.value.length - 1)

/** schemaJson 文本变化时同步可视化草稿并记录历史（非法 JSON 保留上次合法草稿并展示错误） */
watch(
  () => form.schemaJson,
  (json) => {
    if (history.value[historyIndex.value] !== json) {
      const next = history.value.slice(0, historyIndex.value + 1)
      next.push(json)
      if (next.length > 50) next.shift()
      history.value = next
      historyIndex.value = next.length - 1
    }
    try {
      draft.value = deserializeFormSchema(json)
      if (selectedIndex.value !== null && selectedIndex.value >= draft.value.form.length) {
        selectedIndex.value = draft.value.form.length > 0 ? draft.value.form.length - 1 : null
      }
    } catch {
      // 保持上次合法草稿，错误由 parseError 展示
    }
  },
  { immediate: true },
)

/** 撤销一步 */
function undo(): void {
  if (!canUndo.value) return
  historyIndex.value -= 1
  form.schemaJson = history.value[historyIndex.value]
}

/** 重做一步 */
function redo(): void {
  if (!canRedo.value) return
  historyIndex.value += 1
  form.schemaJson = history.value[historyIndex.value]
}

/** 复制当前选中字段到剪贴板 */
function copySelectedField(): void {
  if (selectedIndex.value === null) return
  const field = draft.value.form[selectedIndex.value]
  if (!field) return
  clipboardField.value = JSON.parse(JSON.stringify(field)) as FormField
  ElMessage.success(`已复制字段「${field.label}」`)
}

/** 粘贴字段副本到末尾 */
function pasteField(): void {
  if (!clipboardField.value) return
  const next = appendFieldCopy(draft.value, clipboardField.value)
  applyDraft(next, next.form.length - 1)
}

/** 克隆当前选中字段（插入到原字段之后） */
function duplicateSelectedField(): void {
  if (selectedIndex.value === null) return
  const next = duplicateField(draft.value, selectedIndex.value)
  applyDraft(next, Math.min(selectedIndex.value + 1, next.form.length - 1))
}

/** 拖拽开始 */
function onDragStart(index: number): void {
  dragIndex.value = index
}

/** 拖拽放置：重排字段 */
function onDrop(targetIndex: number): void {
  const from = dragIndex.value
  dragIndex.value = null
  if (from === null || from === targetIndex) return
  applyDraft(reorderField(draft.value, from, targetIndex), targetIndex)
}

/** 键盘快捷键：Ctrl/Cmd+Z 撤销、Ctrl/Cmd+Y 或 Shift+Z 重做、Ctrl/Cmd+C/V 复制粘贴 */
function onKeydown(event: KeyboardEvent): void {
  const target = event.target as HTMLElement | null
  const tag = target?.tagName ?? ''
  if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) return
  const modifier = event.ctrlKey || event.metaKey
  if (!modifier) return
  const key = event.key.toLowerCase()
  if (key === 'z' && event.shiftKey) {
    event.preventDefault()
    redo()
  } else if (key === 'z') {
    event.preventDefault()
    undo()
  } else if (key === 'y') {
    event.preventDefault()
    redo()
  } else if (key === 'c') {
    event.preventDefault()
    copySelectedField()
  } else if (key === 'v') {
    event.preventDefault()
    pasteField()
  }
}

/** 把可视化变更写回 schemaJson 并保留选中态 */
function applyDraft(next: FormSchemaJson, select?: number | null): void {
  draft.value = next
  form.schemaJson = serializeSchema(next)
  if (select !== undefined) {
    selectedIndex.value = select
  }
}

/** 添加字段并选中 */
function onAddField(control: FieldControl): void {
  const next = addField(draft.value, control)
  applyDraft(next, next.form.length - 1)
}

/** 移动字段 */
function onMoveField(index: number, direction: -1 | 1): void {
  const next = moveField(draft.value, index, direction)
  const target = index + direction
  applyDraft(next, target)
}

/** 删除字段并调整选中态 */
function onRemoveField(index: number): void {
  const next = removeField(draft.value, index)
  const selected = selectedIndex.value
  let nextSelected: number | null = selected
  if (selected === index) {
    nextSelected = next.form.length === 0 ? null : Math.min(index, next.form.length - 1)
  } else if (selected !== null && selected > index) {
    nextSelected = selected - 1
  }
  applyDraft(next, nextSelected)
}

/** 更新当前字段属性 */
function onUpdateField(patch: Partial<FormField>): void {
  if (selectedIndex.value === null) return
  applyDraft(updateField(draft.value, selectedIndex.value, patch))
}

/** 更新当前字段的某个选项 */
function onUpdateOption(optionIndex: number, patch: { value?: string | number | boolean; label?: string }): void {
  const field = selectedField.value
  if (!field || selectedIndex.value === null) return
  const optionsNext = (field.options ?? []).map((option, i) => {
    if (i !== optionIndex) return option
    return {
      ...option,
      ...(patch.value !== undefined ? { value: patch.value } : {}),
      ...(patch.label !== undefined ? { label: patch.label } : {}),
    }
  })
  applyDraft(updateFieldOptions(draft.value, selectedIndex.value, optionsNext))
}

/** 添加选项 */
function onAddOption(): void {
  const field = selectedField.value
  if (!field || selectedIndex.value === null) return
  const nextIndex = (field.options ?? []).length + 1
  applyDraft(
    updateFieldOptions(draft.value, selectedIndex.value, [
      ...(field.options ?? []),
      { value: `option${nextIndex}`, label: `选项 ${nextIndex}` },
    ]),
  )
}

/** 删除选项 */
function onRemoveOption(optionIndex: number): void {
  const field = selectedField.value
  if (!field || selectedIndex.value === null) return
  applyDraft(
    updateFieldOptions(
      draft.value,
      selectedIndex.value,
      (field.options ?? []).filter((_, i) => i !== optionIndex),
    ),
  )
}

/** 字段是否必填（rules 中存在 required） */
function isRequired(field: { rules?: Array<{ required?: boolean }> }): boolean {
  return (field.rules ?? []).some((rule) => rule.required === true)
}

/** 用后端 DTO 回填设计器状态 */
function fill(dto: FormSchemaDTO): void {
  currentId.value = dto.id
  selectedId.value = dto.id
  form.code = dto.code
  form.name = dto.name
  form.description = dto.description ?? ''
  form.schemaJson = dto.schemaJson
  form.status = dto.status
  form.releaseVersion = dto.releaseVersion
  currentLockVersion.value = dto.lockVersion
  selectedIndex.value = null
  resetHistory(dto.schemaJson)
}

/** 新建空白草稿（未保存） */
function resetBlank(): void {
  currentId.value = 0
  selectedId.value = undefined
  currentLockVersion.value = undefined
  form.code = ''
  form.name = ''
  form.description = ''
  form.schemaJson = '{"title":"新建表单","form":[]}'
  form.status = 0
  form.releaseVersion = undefined
  selectedIndex.value = null
  clipboardField.value = null
  resetHistory(form.schemaJson)
}

/** 加载表单列表供选择器展示 */
async function loadOptions(): Promise<void> {
  try {
    const res = await listFormSchemas({ page: 1, size: 100 })
    options.value = res.list ?? []
  } catch {
    options.value = []
  }
}

/** 选择已有表单后加载详情 */
async function onSelectExisting(id: string | number | undefined): Promise<void> {
  if (id === undefined || id === null) {
    resetBlank()
    return
  }
  try {
    fill(await getFormSchema(id))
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
      fill(await getFormSchema(idParam))
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : String(error)
    }
    return
  }
  if (codeParam !== '') {
    try {
      fill(await getFormSchemaByCode(codeParam))
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : String(error)
    }
  }
}

/**
 * 保存（新建走 create，编辑走 update），保存前校验字段与 schemaJson。
 * @returns 是否保存成功
 */
async function save(): Promise<boolean> {
  if (form.code.trim() === '') {
    ElMessage.warning('请输入表单编码')
    return false
  }
  if (form.name.trim() === '') {
    ElMessage.warning('请输入表单名称')
    return false
  }
  if (parseError.value !== '') {
    ElMessage.error(parseError.value || 'schemaJson 校验失败')
    return false
  }
  const payload: FormSchemaRequest = {
    code: form.code.trim(),
    name: form.name.trim(),
    description: form.description,
    schemaJson: form.schemaJson,
  }
  if (Number(currentId.value) > 0) payload.version = currentLockVersion.value
  saving.value = true
  try {
    const saved =
      Number(currentId.value) > 0 ? await updateFormSchema(currentId.value, payload) : await createFormSchema(payload)
    if (saved) fill(saved)
    ElMessage.success('表单已保存')
    return true
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存表单失败')
    return false
  } finally {
    saving.value = false
  }
}

/** 发布前校验并展示错误列表，返回是否允许发布 */
async function runPublishValidation(): Promise<boolean> {
  try {
    const result = await validateFormSchema(currentId.value)
    if (result.valid) return true
    validationErrors.value = result.errors ?? []
    validationVisible.value = true
    ElMessage.error('发布前校验未通过，请修正后重试')
    return false
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '发布前校验失败')
    return false
  }
}

/** 发布当前表单（未保存时先保存，再执行发布前校验） */
async function publish(): Promise<void> {
  if (Number(currentId.value) <= 0) {
    const saved = await save()
    if (!saved || Number(currentId.value) <= 0) return
  }
  publishing.value = true
  try {
    if (!(await runPublishValidation())) return
    const published = await publishFormSchema(currentId.value)
    if (published) fill(published)
    ElMessage.success('表单已发布')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '发布表单失败')
  } finally {
    publishing.value = false
  }
}

/** 版本回滚成功：用返回的 DTO 刷新设计器 */
function onRolledBack(dto: FormSchemaDTO | unknown): void {
  if (dto && typeof dto === 'object' && 'id' in dto) {
    fill(dto as FormSchemaDTO)
  }
}

/** 返回表单管理列表 */
function goBack(): void {
  void router.push('/lowcode/form')
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  void init()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<style scoped>
.form-designer__title {
  font-weight: 600;
}
.form-designer__tag {
  margin-left: 8px;
}
.form-designer__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.form-designer__select {
  width: 200px;
}
.form-designer__validation-errors {
  margin: 12px 0 0;
  padding-left: 18px;
  line-height: 24px;
}
.form-designer__alert {
  margin: 12px 0;
}
.form-designer__form {
  margin-top: 12px;
}
.form-designer__workspace {
  margin-top: 12px;
}
.form-designer__bottom {
  margin-top: 12px;
}
.designer-panel {
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
  min-height: 280px;
}
.designer-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}
.designer-panel__title {
  margin-bottom: 8px;
  font-weight: 600;
}
.designer-panel__header .designer-panel__title {
  margin-bottom: 0;
}
.designer-panel__tools {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.designer-field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 8px;
  margin-bottom: 6px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
  cursor: pointer;
}
.designer-field.is-active {
  border-color: var(--el-color-primary);
}
.designer-field__label {
  margin-right: 6px;
  font-weight: 500;
}
.form-designer__preview {
  margin-top: 12px;
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
}
.form-designer__preview-title {
  margin-bottom: 8px;
  font-weight: 600;
}
.form-designer__preview-name {
  margin-bottom: 8px;
  color: var(--el-text-color-secondary);
}
.form-designer__field-tag {
  margin-left: 6px;
}
</style>
