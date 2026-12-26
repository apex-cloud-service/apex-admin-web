<!--
  表单弹窗渲染器
  ------------------------------------------------------------------
  由 schema.form 驱动：输入框 / 文本域 / 数字 / 下拉 / 开关 / 日期 / 树选择。
  自定义控件通过 #field-<prop> slot 提供。
  校验规则由 useCrudPage 的 formRules 提供（已从 schema.rules 转换）。
  tree-select 用 `options.children` 表达层级，`check-strictly` 允许选中父节点
  （部门/菜单这类选择器需要选中间层级）。
-->
<template>
  <el-dialog v-model="visible" :title="displayTitle" :width="width" destroy-on-close>
    <el-form ref="formRef" :model="model" :rules="rules" label-width="100px">
      <el-row :gutter="16" class="pro-form-grid">
        <template v-for="f in visibleFields" :key="f.prop">
          <el-col :span="spanOf(f)">
            <el-form-item :label="labelOf(f)" :prop="f.prop" :required="isFieldRequired(f)" :rules="fieldRules(f)">
              <template v-if="hasFieldSlot(f.prop)">
                <slot :name="`field-${f.prop}`" />
              </template>
              <template v-else-if="f.control === 'input'">
                <el-input
                  v-model="model[f.prop]"
                  :placeholder="placeholderOf(f, '请输入')"
                  :disabled="isFieldDisabled(f)"
                  clearable
                  @change="emitFieldEvent(f, 'onChange')"
                  @blur="emitFieldEvent(f, 'onBlur')"
                />
              </template>
              <template v-else-if="f.control === 'textarea'">
                <el-input
                  v-model="model[f.prop]"
                  type="textarea"
                  :rows="3"
                  :placeholder="placeholderOf(f, '请输入')"
                  :disabled="isFieldDisabled(f)"
                  @change="emitFieldEvent(f, 'onChange')"
                  @blur="emitFieldEvent(f, 'onBlur')"
                />
              </template>
              <template v-else-if="f.control === 'number'">
                <el-input-number
                  v-model="model[f.prop]"
                  :min="f.min"
                  :max="f.max"
                  :disabled="isFieldDisabled(f)"
                  @change="emitFieldEvent(f, 'onChange')"
                  @blur="emitFieldEvent(f, 'onBlur')"
                />
              </template>
              <template v-else-if="f.control === 'nullable-number'">
                <!--
            三态数字：空 = 不限（null）、有值 = 限额、不接受 0。
            用于租户配额这类「null 表示不限制」的字段——
            普通 number 控件会把空值当作 0 提交，语义就错了。
          -->
                <el-input-number
                  v-model="model[f.prop]"
                  :min="f.min ?? 1"
                  :max="f.max"
                  :controls="false"
                  :disabled="isFieldDisabled(f)"
                  :placeholder="placeholderOf(f, '') || '留空表示不限制'"
                  style="width: 100%"
                  @change="emitFieldEvent(f, 'onChange')"
                  @blur="emitFieldEvent(f, 'onBlur')"
                />
              </template>
              <template v-else-if="f.control === 'file-upload'">
                <FileUpload
                  :accept="f.accept"
                  :disabled="isFieldDisabled(f)"
                  @success="onFileUploaded(f.prop, $event)"
                />
              </template>
              <template v-else-if="f.control === 'custom'">
                <component
                  :is="customComponentOf(f)"
                  v-if="customComponentOf(f)"
                  v-model="model[f.prop]"
                  :field="f"
                  :disabled="isFieldDisabled(f)"
                  @change="emitFieldEvent(f, 'onChange')"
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
                  :placeholder="placeholderOf(f, '请选择')"
                  :disabled="isFieldDisabled(f)"
                  clearable
                  @change="emitFieldEvent(f, 'onChange')"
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
                  :placeholder="placeholderOf(f, '请输入')"
                  :disabled="isFieldDisabled(f)"
                  clearable
                  @change="emitFieldEvent(f, 'onChange')"
                />
              </template>
              <template v-else-if="f.control === 'switch'">
                <el-switch
                  v-model="model[f.prop]"
                  :active-value="f.activeValue ?? true"
                  :inactive-value="f.inactiveValue ?? false"
                  :disabled="isFieldDisabled(f)"
                  @change="emitFieldEvent(f, 'onChange')"
                />
              </template>
              <template v-else-if="f.control === 'tree-select'">
                <el-tree-select
                  v-model="model[f.prop]"
                  :data="f.options ?? []"
                  :placeholder="placeholderOf(f, '请选择')"
                  :disabled="isFieldDisabled(f)"
                  :filterable="f.filterable ?? false"
                  :props="{ value: 'value', label: 'label', children: 'children' }"
                  check-strictly
                  clearable
                  @change="emitFieldEvent(f, 'onChange')"
                />
              </template>
              <template v-else-if="f.control === 'date'">
                <el-date-picker
                  v-model="model[f.prop]"
                  type="date"
                  value-format="YYYY-MM-DD"
                  :placeholder="placeholderOf(f, '请选择')"
                  :disabled="isFieldDisabled(f)"
                  @change="emitFieldEvent(f, 'onChange')"
                />
              </template>
              <template v-else-if="f.control === 'datetime'">
                <el-date-picker
                  v-model="model[f.prop]"
                  type="datetime"
                  value-format="YYYY-MM-DD HH:mm:ss"
                  :placeholder="placeholderOf(f, '请选择')"
                  :disabled="isFieldDisabled(f)"
                  @change="emitFieldEvent(f, 'onChange')"
                />
              </template>
              <template v-else>
                <el-input v-model="model[f.prop]" :disabled="isFieldDisabled(f)" />
              </template>
            </el-form-item>
          </el-col>
        </template>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="emit('submit')">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, useSlots, watch, type Component } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import FileUpload from '@/components/FileUpload.vue'
import { getCustomField } from './custom-fields'
import type { FileUploadResult } from '@/types'
import { evaluateExpression, resolveSchemaText, type TranslateFn } from './expression'
import type { FormField, SchemaLayout } from './schema'

const props = defineProps<{
  /** 弹窗标题 */
  title: string
  /** 弹窗宽度 */
  width?: string
  /** 字段定义 */
  fields: FormField[]
  /** 表单数据 */
  model: Record<string, unknown>
  /** 校验规则 */
  rules: FormRules
  /** 是否编辑中（控制 disabledOnEdit） */
  isEdit: boolean
  /** 保存中 */
  saving: boolean
  /** 字段事件执行器（onChange/onBlur） */
  fieldEvents?: (
    field: FormField,
    eventName: 'onChange' | 'onBlur',
    model: Record<string, unknown>,
  ) => void | Promise<void>
  /** 标题 i18n 键（有 key 时优先翻译，缺失回退 title） */
  titleKey?: string
  /** 根级栅格布局（columns 决定缺省列宽） */
  layout?: SchemaLayout
  /** i18n 翻译函数（缺省尝试全局 __APEX_I18N__，缺失回退原文） */
  t?: TranslateFn
}>()

/** 弹窗显示状态（双向绑定） */
const visible = defineModel<boolean>('visible', { required: true })

/** 当前组件收到的 slot 集合（用于判断某字段是否有自定义渲染） */
const slots = useSlots()

/**
 * 判断某字段是否提供了自定义 slot。
 * 说明：模板内联写 `$slots[`field-${prop}`]` 在 v-if/v-else-if 分支链中
 * 会导致后续分支被跳过（实测 el-form-item 内容为空），故改为显式函数。
 * @param prop 字段名
 */
function hasFieldSlot(prop: string): boolean {
  return typeof slots[`field-${prop}`] === 'function'
}

/** 内部 el-form 实例（父级通过 form-ready 事件获得，用于触发 validate） */
const formRef = ref<FormInstance>()

/** 弹窗标题（支持 titleKey i18n 解析） */
const displayTitle = computed(() => resolveSchemaText(props.title, props.titleKey, props.t))

/**
 * 解析字段标签（支持 labelKey）。
 * @param field 字段定义
 * @returns 展示标签
 */
function labelOf(field: FormField): string {
  return resolveSchemaText(field.label, field.labelKey, props.t)
}

/**
 * 解析字段占位提示（支持 placeholderKey）。
 * @param field 字段定义
 * @param prefix 缺省占位前缀（请输入/请选择；空串表示无前缀）
 * @returns 展示占位文本
 */
function placeholderOf(field: FormField, prefix: string): string {
  const raw = field.placeholder || (prefix === '' ? '' : `${prefix}${labelOf(field)}`)
  return resolveSchemaText(raw, field.placeholderKey, props.t)
}

/**
 * 判断字段当前是否可见（visibleWhen 求值为真时显示）。
 * @param field 字段定义
 * @returns 是否显示
 */
function isFieldVisible(field: FormField): boolean {
  if (!field.visibleWhen) return true
  return Boolean(evaluateExpression(field.visibleWhen, props.model))
}

/** 当前可见字段列表（visibleWhen 为假时隐藏） */
const visibleFields = computed(() => props.fields.filter((field) => isFieldVisible(field)))

/**
 * 判断字段当前是否禁用（disabledOnEdit 或 disabledWhen）。
 * @param field 字段定义
 * @returns 是否禁用
 */
function isFieldDisabled(field: FormField): boolean {
  if (props.isEdit && field.disabledOnEdit) return true
  if (!field.disabledWhen) return false
  return Boolean(evaluateExpression(field.disabledWhen, props.model))
}

/**
 * 字段当前是否必填（静态 rules.required 或 requiredWhen 动态判定）。
 * @param field 字段定义
 * @returns 是否必填
 */
function isFieldRequired(field: FormField): boolean {
  const staticRequired = (props.rules?.[field.prop] as Array<{ required?: boolean }> | undefined)?.some(
    (rule) => rule.required === true,
  )
  if (staticRequired) return true
  if (!field.requiredWhen) return false
  return Boolean(evaluateExpression(field.requiredWhen, props.model))
}

/**
 * 计算字段生效校验规则：翻译规则消息，并在 requiredWhen 为真时补齐必填规则。
 * @param field 字段定义
 * @returns 规则数组；无规则返回 undefined
 */
function fieldRules(field: FormField): unknown[] | undefined {
  const baseRules = (props.rules?.[field.prop] as unknown[] | undefined) ?? []
  const rules = baseRules.map((rule) => {
    if (!rule || typeof rule !== 'object') return rule
    const item = rule as Record<string, unknown>
    if (typeof item.message === 'string' && field.messagesKey) {
      return { ...item, message: resolveSchemaText(item.message, field.messagesKey, props.t) }
    }
    return item
  })
  if (field.requiredWhen && Boolean(evaluateExpression(field.requiredWhen, props.model))) {
    const hasRequired = rules.some(
      (rule) => !!rule && typeof rule === 'object' && (rule as { required?: boolean }).required === true,
    )
    if (!hasRequired) {
      const fallback = `请输入${labelOf(field)}`
      rules.unshift({
        required: true,
        message: resolveSchemaText(fallback, field.messagesKey, props.t),
        trigger: 'blur',
      })
    }
  }
  return rules.length > 0 ? rules : undefined
}

/** 根级布局推导的缺省列宽（columns 1..4，缺省 24 单列） */
const defaultSpan = computed(() => {
  const columns = props.layout?.columns
  if (typeof columns === 'number' && Number.isInteger(columns) && columns >= 1 && columns <= 4) {
    return Math.floor(24 / columns)
  }
  return 24
})

/**
 * 字段栅格列宽（span 1..24，缺省按 layout.columns 推导）。
 * @param field 字段定义
 * @returns el-col span
 */
function spanOf(field: FormField): number {
  const raw = typeof field.span === 'number' && Number.isFinite(field.span) ? Math.trunc(field.span) : defaultSpan.value
  return Math.min(24, Math.max(1, raw))
}

/** 计算表达式是否正在写回（避免无限循环） */
let computing = false

/** 计算表达式写回：模型变化时求值并写回字段值，值未变化时不写入 */
function applyComputed(): void {
  if (computing) return
  computing = true
  try {
    for (const field of props.fields) {
      if (!field.compute) continue
      const result = evaluateExpression(field.compute, props.model)
      if (result === undefined) continue
      const current = props.model[field.prop]
      if (current === result) continue
      if (current !== null && typeof current === 'object') {
        try {
          if (JSON.stringify(current) === JSON.stringify(result)) continue
        } catch {
          // 忽略序列化失败，按不相等处理
        }
      }
      props.model[field.prop] = result
    }
  } finally {
    computing = false
  }
}

// 模型变化时重新计算 compute 字段（值相同时不写入，天然收敛）
watch(
  () => props.model,
  () => applyComputed(),
  { deep: true, immediate: true },
)

// 字段定义变化（如切换 schema）时重新计算
watch(
  () => props.fields,
  () => applyComputed(),
  { deep: false },
)

// 弹窗打开时立即计算一次
watch(visible, (open) => {
  if (open) applyComputed()
})

/**
 * 解析自定义控件组件。
 *
 * 结果在渲染期返回同一 `Component` 引用，模板里两次调用不会产生新实例；
 * 未注册时返回 `undefined`，模板走「未注册」告警分支（不静默回落成文本框）。
 *
 * @param field 字段定义
 * @returns 组件或 undefined
 */
function customComponentOf(field: FormField): Component | undefined {
  return field.customRender ? getCustomField(field.customRender) : undefined
}

/**
 * 上传成功回调：把返回的访问地址写回对应字段。
 *
 * 只写 URL 而不写整个 result 对象——字段类型由 schema 声明为字符串时
 * 才与后端 DTO 一致；需要文件名等额外信息时用 `field-<prop>` slot 自行处理。
 *
 * @param prop 字段名
 * @param result 上传结果
 */
function onFileUploaded(prop: string, result: FileUploadResult): void {
  props.model[prop] = result.url
}

/**
 * 触发字段事件（onChange/onBlur）。
 * @param field 字段定义
 * @param eventName 事件名
 */
function emitFieldEvent(field: FormField, eventName: 'onChange' | 'onBlur'): void {
  if (!props.fieldEvents) return
  if (!field.events?.[eventName]?.length) return
  void props.fieldEvents(field, eventName, props.model)
}

const emit = defineEmits<{
  (e: 'submit'): void
}>()

/**
 * 对外暴露 validate()，由父级在提交前调用。
 * 用「暴露方法」而非「回传实例」：弹窗 destroy-on-close 会重建 el-form，
 * 早期用事件回传实例拿到的是旧引用，validate() 会静默失效（E2E 实测发现）。
 * 方法每次调用时读取当前 formRef，天然跟随重建。
 */
async function validate(): Promise<boolean> {
  if (!formRef.value) return false
  try {
    await formRef.value.validate()
    return true
  } catch {
    return false
  }
}

defineExpose({ validate })
</script>

<style scoped>
.pro-form-grid :deep(.el-col) {
  margin-bottom: 0;
}
/* 窄屏（<768px）强制单列 */
@media (max-width: 767px) {
  .pro-form-grid :deep(.el-col) {
    flex: 0 0 100% !important;
    max-width: 100% !important;
  }
}
</style>
