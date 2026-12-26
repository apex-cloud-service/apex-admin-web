<!--
  低代码表单运行期渲染器
  ------------------------------------------------------------------
  按 formCode 加载已发布表单 schema，严格解析后以嵌入式表单渲染：
  - 通过 getFormSchemaByCode 拉取已发布表单（同 releaseVersion 复用客户端缓存）
  - 使用 schemaParser 的 deserializeFormSchema 做白名单校验，解析失败展示错误告警
  - 字段控件渲染、`field-<prop>` slot 与 customRender 未注册告警与 ProForm 保持一致
  - 与 ProForm 的差异：不含 el-dialog 外壳与保存按钮，供工作流对话框内嵌使用
  - 表单值通过 v-model（update:modelValue）与父级同步
  - 暴露 validate()：加载中/加载失败返回 false，否则调用 el-form 校验
-->
<template>
  <div class="form-runtime">
    <div v-if="loading" class="form-runtime__loading" data-testid="form-runtime-loading">表单加载中...</div>
    <el-alert
      v-else-if="error"
      data-testid="form-runtime-error"
      type="error"
      :closable="false"
      show-icon
      title="表单加载失败"
      :description="error"
    />
    <el-form v-else ref="formRef" :model="model" :rules="rules" label-width="100px">
      <el-form-item v-for="f in fields" :key="f.prop" :label="f.label" :prop="f.prop">
        <template v-if="hasFieldSlot(f.prop)">
          <slot :name="`field-${f.prop}`" />
        </template>
        <template v-else-if="f.control === 'input'">
          <el-input
            v-model="model[f.prop]"
            :placeholder="f.placeholder || `请输入${f.label}`"
            :disabled="readonly"
            clearable
          />
        </template>
        <template v-else-if="f.control === 'textarea'">
          <el-input
            v-model="model[f.prop]"
            type="textarea"
            :rows="3"
            :placeholder="f.placeholder || `请输入${f.label}`"
            :disabled="readonly"
          />
        </template>
        <template v-else-if="f.control === 'number'">
          <el-input-number v-model="model[f.prop]" :min="f.min" :max="f.max" :disabled="readonly" />
        </template>
        <template v-else-if="f.control === 'nullable-number'">
          <el-input-number
            v-model="model[f.prop]"
            :min="f.min ?? 1"
            :max="f.max"
            :controls="false"
            :disabled="readonly"
            :placeholder="f.placeholder || '留空表示不限制'"
            style="width: 100%"
          />
        </template>
        <template v-else-if="f.control === 'file-upload'">
          <FileUpload :accept="f.accept" :disabled="readonly" @success="onFileUploaded(f.prop, $event)" />
        </template>
        <template v-else-if="f.control === 'custom'">
          <component
            :is="customComponentOf(f)"
            v-if="customComponentOf(f)"
            v-model="model[f.prop]"
            :field="f"
            :disabled="readonly"
          />
          <el-alert
            v-else
            type="warning"
            :closable="false"
            show-icon
            :title="`自定义控件「${f.customRender ?? '(未指定)'}」未注册`"
            description="请在应用启动期调用 registerCustomField 注册，否则该字段无法编辑。"
          />
        </template>
        <template v-else-if="f.control === 'select'">
          <el-select
            v-model="model[f.prop]"
            :placeholder="f.placeholder || `请选择${f.label}`"
            :disabled="readonly"
            clearable
          >
            <el-option v-for="o in f.options ?? []" :key="String(o.value)" :label="o.label" :value="o.value" />
          </el-select>
        </template>
        <template v-else-if="f.control === 'tags'">
          <el-select
            v-model="model[f.prop]"
            multiple
            filterable
            allow-create
            default-first-option
            :placeholder="f.placeholder || `请输入${f.label}`"
            :disabled="readonly"
            clearable
          />
        </template>
        <template v-else-if="f.control === 'switch'">
          <el-switch
            v-model="model[f.prop]"
            :active-value="f.activeValue ?? true"
            :inactive-value="f.inactiveValue ?? false"
            :disabled="readonly"
          />
        </template>
        <template v-else-if="f.control === 'tree-select'">
          <el-tree-select
            v-model="model[f.prop]"
            :data="f.options ?? []"
            :placeholder="f.placeholder || `请选择${f.label}`"
            :disabled="readonly"
            :filterable="f.filterable ?? false"
            :props="{ value: 'value', label: 'label', children: 'children' }"
            check-strictly
            clearable
          />
        </template>
        <template v-else-if="f.control === 'date'">
          <el-date-picker
            v-model="model[f.prop]"
            type="date"
            value-format="YYYY-MM-DD"
            :placeholder="f.placeholder || `请选择${f.label}`"
            :disabled="readonly"
          />
        </template>
        <template v-else-if="f.control === 'datetime'">
          <el-date-picker
            v-model="model[f.prop]"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            :placeholder="f.placeholder || `请选择${f.label}`"
            :disabled="readonly"
          />
        </template>
        <template v-else>
          <el-input v-model="model[f.prop]" :disabled="readonly" />
        </template>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, useSlots, watch, type Component } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import FileUpload from '@/components/FileUpload.vue'
import { getFormSchemaByCode } from '@/api/lowcode'
import { logger } from '@/utils/logger'
import { getCustomField } from './custom-fields'
import { loadFieldOptions } from './lowcodeOptions'
import { deserializeFormSchema, type FieldRule, type FormField } from './schema'
import type { FileUploadResult } from '@/types'

const props = withDefaults(
  defineProps<{
    /** 已发布低代码表单编码 */
    formCode: string
    /** 表单值（v-model），null/缺省时按字段默认值初始化 */
    modelValue?: Record<string, unknown> | null
    /** 只读模式：禁用全部控件 */
    readonly?: boolean
  }>(),
  {
    modelValue: null,
    readonly: false,
  },
)

const emit = defineEmits<{
  /** 表单值变更 */
  (e: 'update:modelValue', value: Record<string, unknown>): void
}>()

/** 判断值是否为普通 JSON 对象 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 深拷贝 JSON 值（数组/普通对象），避免父子共享可变引用 */
function cloneValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cloneValue)
  if (isPlainObject(value)) {
    const copy: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value)) copy[key] = cloneValue(item)
    return copy
  }
  return value
}

/** 深比较两个 JSON 值 */
function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => deepEqual(item, b[index]))
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keysA = Object.keys(a)
    const keysB = Object.keys(b)
    if (keysA.length !== keysB.length) return false
    return keysA.every((key) => Object.prototype.hasOwnProperty.call(b, key) && deepEqual(a[key], b[key]))
  }
  return false
}

/**
 * 内置语义校验器（与 useCrudPage 的 VALIDATORS 保持一致）。
 * 空值统一放行，是否必填由 required 规则负责。
 */
const VALIDATORS: Record<string, (value: unknown) => boolean> = {
  json: (value) => {
    const text = typeof value === 'string' ? value.trim() : ''
    if (!text) return true
    try {
      JSON.parse(text)
      return true
    } catch {
      return false
    }
  },
}

/** 当前组件收到的 slot 集合（与 ProForm 一致，判断字段是否有自定义渲染） */
const slots = useSlots()

/**
 * 判断某字段是否提供了自定义 slot。
 * @param prop 字段名
 */
function hasFieldSlot(prop: string): boolean {
  return typeof slots[`field-${prop}`] === 'function'
}

/** 解析自定义控件组件（未注册返回 undefined，走未注册告警分支） */
function customComponentOf(field: FormField): Component | undefined {
  return field.customRender ? getCustomField(field.customRender) : undefined
}

/** 上传成功回调：把返回的访问地址写回对应字段（与 ProForm 一致） */
function onFileUploaded(prop: string, result: FileUploadResult): void {
  model[prop] = result.url
}

/**
 * 由字段规则构建 Element Plus FormRules（与 useCrudPage 口径一致）。
 * @param formFields 表单字段
 */
function buildRules(formFields: FormField[]): FormRules {
  const result: Record<string, unknown[]> = {}
  for (const field of formFields) {
    if (!field.rules?.length) continue
    result[field.prop] = field.rules.map((rule: FieldRule) => {
      const base: Record<string, unknown> = { trigger: rule.trigger ?? 'blur' }
      if (rule.required) base.required = true
      if (rule.message) base.message = rule.message
      if (rule.min !== undefined) base.min = rule.min
      if (rule.max !== undefined) base.max = rule.max
      if (rule.pattern) base.pattern = new RegExp(rule.pattern)
      if (rule.validator) {
        const check = VALIDATORS[rule.validator]
        if (!check) {
          logger.warn(`[FormRuntime] 未知校验器「${rule.validator}」，字段 ${field.prop} 该校验已被跳过`)
        } else {
          base.validator = (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
            if (check(value)) {
              callback()
            } else {
              callback(new Error(rule.message ?? '格式不正确'))
            }
          }
        }
      }
      return base
    })
  }
  return result as FormRules
}

/**
 * 字段默认值（与 useCrudPage 的 blankForm 口径一致）。
 * @param field 字段定义
 */
function defaultForField(field: FormField): unknown {
  if (field.defaultValue !== undefined) return cloneValue(field.defaultValue)
  switch (field.control) {
    case 'number':
      return field.min ?? 0
    case 'nullable-number':
      return undefined
    case 'tags':
      return []
    case 'switch':
      return field.inactiveValue ?? false
    case 'select':
    case 'tree-select':
      return field.options?.[0]?.value ?? ''
    default:
      return ''
  }
}

/**
 * 以字段默认值 + 外部传入值构建完整表单模型。
 * 保留外部值中不属于当前 schema 的键，避免回填数据被静默丢弃。
 */
function buildInitialModel(formFields: FormField[], source: Record<string, unknown> | null | undefined) {
  const result: Record<string, unknown> = {}
  if (isPlainObject(source)) {
    for (const [key, value] of Object.entries(source)) result[key] = cloneValue(value)
  }
  for (const field of formFields) {
    if (Object.prototype.hasOwnProperty.call(result, field.prop) && result[field.prop] !== undefined) continue
    result[field.prop] = defaultForField(field)
  }
  return result
}

/** 当前表单值（el-form 直接绑定） */
const model = reactive<Record<string, unknown>>({})
/** 解析后的字段列表 */
const fields = ref<FormField[]>([])
/** 字段校验规则 */
const rules = ref<FormRules>({})
/** 加载中 */
const loading = ref(false)
/** 加载/解析错误信息 */
const error = ref('')
/** el-form 实例 */
const formRef = ref<FormInstance>()

/** 正在批量同步模型（抑制中间态 emit） */
let syncing = false
/** 加载序号：仅最后一次请求生效，避免编码快速变化时旧响应覆盖新表单 */
let loadSeq = 0

/** 生成模型快照（深拷贝） */
function snapshotModel(): Record<string, unknown> {
  return cloneValue(model) as Record<string, unknown>
}

/**
 * 用新对象整体替换模型并触发一次 update:modelValue。
 * @param next 完整表单值
 */
function replaceModel(next: Record<string, unknown>): void {
  syncing = true
  for (const key of Object.keys(model)) delete model[key]
  Object.assign(model, next)
  syncing = false
  emit('update:modelValue', snapshotModel())
}

// 用户编辑时同步回父级（同步 flush 保证 syncing 标志对中间态生效）
watch(
  model,
  () => {
    if (syncing) return
    emit('update:modelValue', snapshotModel())
  },
  { deep: true, flush: 'sync' },
)

/**
 * 加载并解析已发布表单 schema，随后按 props.modelValue 初始化模型。
 */
async function loadSchema(): Promise<void> {
  const code = typeof props.formCode === 'string' ? props.formCode.trim() : ''
  const seq = ++loadSeq
  if (!code) {
    fields.value = []
    rules.value = {}
    error.value = '表单编码不能为空'
    loading.value = false
    replaceModel({})
    return
  }
  loading.value = true
  error.value = ''
  try {
    const dto = await getFormSchemaByCode(code)
    if (seq !== loadSeq) return
    const parsed = deserializeFormSchema(dto?.schemaJson ?? '')
    if (seq !== loadSeq) return
    await Promise.all(
      parsed.form.map(async (field) => {
        if (!field.optionsSource || field.optionsSource.type === 'static') return
        try {
          field.options = await loadFieldOptions(field)
        } catch (optionError) {
          logger.warn(
            `[FormRuntime] 字段 ${field.prop} 远程选项加载失败：${
              optionError instanceof Error ? optionError.message : String(optionError)
            }`,
          )
        }
      }),
    )
    if (seq !== loadSeq) return
    fields.value = parsed.form
    rules.value = buildRules(parsed.form)
    replaceModel(buildInitialModel(parsed.form, props.modelValue))
  } catch (err) {
    if (seq !== loadSeq) return
    fields.value = []
    rules.value = {}
    error.value = err instanceof Error ? err.message : String(err)
    replaceModel({})
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

// formCode 变化时重新加载（首次立即加载）
watch(() => props.formCode, loadSchema, { immediate: true })

// 外部 modelValue 变化时回填（例如切换办理任务）；与当前模型一致则跳过，避免打断输入
watch(
  () => props.modelValue,
  (value) => {
    if (loading.value || error.value || fields.value.length === 0) return
    const next = buildInitialModel(fields.value, value)
    if (!deepEqual(next, snapshotModel())) {
      replaceModel(next)
    }
  },
  { deep: true },
)

/**
 * 校验表单。
 * 加载中或加载/解析失败时返回 false；否则委托 el-form 校验。
 * @returns 是否通过校验
 */
async function validate(): Promise<boolean> {
  if (loading.value || error.value) return false
  if (!formRef.value) return false
  try {
    await formRef.value.validate()
    return true
  } catch {
    return false
  }
}

defineExpose({ validate, reload: loadSchema })
</script>

<style scoped>
.form-runtime__loading {
  padding: 16px 0;
  color: var(--el-text-color-secondary);
  text-align: center;
}
</style>
