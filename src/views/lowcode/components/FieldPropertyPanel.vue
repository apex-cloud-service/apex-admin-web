<!--
  低代码字段属性面板
  ------------------------------------------------------------------
  受控组件：只读取 field / siblingProps，所有修改通过 emit 抛给父级，
  由设计器统一写回 schemaJson。未选中字段时展示空态。
  testid 保持 form-field-* 契约（form-field-prop / form-field-label /
  form-field-required / form-add-option）。
-->
<template>
  <div class="field-property-panel">
    <el-empty v-if="!props.field" description="选择字段后编辑属性" :image-size="50" />
    <el-form v-else label-width="90px" size="small" class="designer-property">
      <el-form-item label="字段名">
        <el-input
          data-testid="form-field-prop"
          :model-value="props.field.prop"
          @update:model-value="(value: string) => emit('update', { prop: value })"
        />
        <div v-if="propError" data-testid="form-field-prop-error" class="field-property-panel__error">
          {{ propError }}
        </div>
      </el-form-item>
      <el-form-item label="标签">
        <el-input
          data-testid="form-field-label"
          :model-value="props.field.label"
          @update:model-value="(value: string) => emit('update', { label: value })"
        />
      </el-form-item>
      <el-form-item label="控件">
        <el-select
          data-testid="form-field-control"
          :model-value="props.field.control"
          @update:model-value="(value: FieldControl) => emit('update', { control: value })"
        >
          <el-option v-for="item in props.items" :key="item.control" :label="item.label" :value="item.control" />
        </el-select>
      </el-form-item>
      <el-form-item label="占位提示">
        <el-input
          data-testid="form-field-placeholder"
          :model-value="props.field.placeholder ?? ''"
          @update:model-value="(value: string) => emit('update', { placeholder: value })"
        />
      </el-form-item>
      <el-form-item label="默认值">
        <el-input
          data-testid="form-field-default-value"
          :model-value="stringValue(props.field.defaultValue)"
          placeholder="留空使用控件默认值"
          @update:model-value="(value: string) => emit('update', { defaultValue: coerceValue(value) })"
        />
      </el-form-item>
      <el-form-item label="栅格列宽">
        <el-input
          data-testid="form-field-span"
          :model-value="spanInput"
          placeholder="1-24，留空使用默认列宽"
          @update:model-value="onSpanInput"
        />
        <div v-if="spanError" data-testid="form-field-span-error" class="field-property-panel__error">
          {{ spanError }}
        </div>
      </el-form-item>
      <el-form-item label="标签键">
        <el-input
          data-testid="form-field-label-key"
          :model-value="props.field.labelKey ?? ''"
          placeholder="i18n 键，如 form.customer.name"
          @update:model-value="(value: string) => emit('update', { labelKey: value.trim() || undefined })"
        />
      </el-form-item>
      <el-form-item label="占位键">
        <el-input
          data-testid="form-field-placeholder-key"
          :model-value="props.field.placeholderKey ?? ''"
          placeholder="i18n 键，如 form.customer.name.placeholder"
          @update:model-value="(value: string) => emit('update', { placeholderKey: value.trim() || undefined })"
        />
      </el-form-item>
      <el-form-item label="必填">
        <input type="checkbox" data-testid="form-field-required" :checked="required" @change="onRequiredChange" />
      </el-form-item>

      <el-form-item v-for="item in EXPRESSION_FIELDS" :key="item.key" :label="item.label">
        <el-input
          :data-testid="item.testid"
          type="textarea"
          :rows="2"
          :model-value="exprText[item.key]"
          :placeholder="item.placeholder"
          @update:model-value="(value: string) => onExpressionInput(item.key, value)"
        />
        <div v-if="exprError[item.key]" :data-testid="`${item.testid}-error`" class="field-property-panel__error">
          {{ exprError[item.key] }}
        </div>
      </el-form-item>

      <template v-if="props.field.control === 'number' || props.field.control === 'nullable-number'">
        <el-form-item label="最小值">
          <el-input
            data-testid="form-field-min"
            :model-value="stringValue(props.field.min)"
            @update:model-value="(value: string) => emit('update', { min: numberOrUndefined(value) })"
          />
        </el-form-item>
        <el-form-item label="最大值">
          <el-input
            data-testid="form-field-max"
            :model-value="stringValue(props.field.max)"
            @update:model-value="(value: string) => emit('update', { max: numberOrUndefined(value) })"
          />
        </el-form-item>
      </template>

      <template v-if="props.field.control === 'switch'">
        <el-form-item label="开启值">
          <el-input
            data-testid="form-field-active-value"
            :model-value="stringValue(props.field.activeValue)"
            placeholder="默认 true"
            @update:model-value="(value: string) => emit('update', { activeValue: coerceValue(value) })"
          />
        </el-form-item>
        <el-form-item label="关闭值">
          <el-input
            data-testid="form-field-inactive-value"
            :model-value="stringValue(props.field.inactiveValue)"
            placeholder="默认 false"
            @update:model-value="(value: string) => emit('update', { inactiveValue: coerceValue(value) })"
          />
        </el-form-item>
      </template>

      <el-form-item v-if="props.field.control === 'tree-select'" label="可搜索">
        <input
          type="checkbox"
          data-testid="form-field-filterable"
          :checked="props.field.filterable === true"
          @change="(event: Event) => emit('update', { filterable: (event.target as HTMLInputElement).checked })"
        />
      </el-form-item>

      <el-form-item v-if="props.field.control === 'file-upload'" label="接受类型">
        <el-input
          data-testid="form-field-accept"
          :model-value="props.field.accept ?? ''"
          placeholder="如 .pdf,image/*"
          @update:model-value="(value: string) => emit('update', { accept: value || undefined })"
        />
      </el-form-item>

      <el-form-item v-if="props.field.control === 'custom'" label="自定义渲染">
        <el-input
          data-testid="form-field-custom-render"
          :model-value="props.field.customRender ?? ''"
          placeholder="customRender 注册键"
          @update:model-value="(value: string) => emit('update', { customRender: value || undefined })"
        />
        <div class="field-property-panel__hint">
          需填写已注册的自定义控件键；当前已注册：{{ registeredCustomFields }}
        </div>
        <div v-if="customRenderError" data-testid="form-field-custom-render-error" class="field-property-panel__error">
          {{ customRenderError }}
        </div>
      </el-form-item>

      <el-form-item label="编辑时禁用">
        <input
          type="checkbox"
          data-testid="form-field-disabled-on-edit"
          :checked="props.field.disabledOnEdit === true"
          @change="(event: Event) => emit('update', { disabledOnEdit: (event.target as HTMLInputElement).checked })"
        />
      </el-form-item>

      <template v-if="hasOptions">
        <el-form-item label="选项来源">
          <el-select
            data-testid="form-field-options-source"
            :model-value="props.field.optionsSource?.type ?? 'static'"
            @update:model-value="onOptionsSourceTypeChange"
          >
            <el-option label="静态选项" value="static" />
            <el-option label="系统字典" value="dict" />
            <el-option label="远程接口" value="api" />
          </el-select>
          <template v-if="props.field.optionsSource?.type === 'dict'">
            <el-input
              data-testid="form-field-dict-code"
              :model-value="props.field.optionsSource.dictCode ?? ''"
              placeholder="字典编码，如 sys_status"
              @update:model-value="onDictCodeChange"
            />
          </template>
          <template v-if="props.field.optionsSource?.type === 'api'">
            <el-input
              data-testid="form-field-options-url"
              :model-value="props.field.optionsSource.api?.url ?? ''"
              placeholder="同源 GET 地址，如 /admin-api/v1/customers/options"
              @update:model-value="onOptionsApiChange('url', $event)"
            />
            <el-input
              data-testid="form-field-options-permission"
              :model-value="props.field.optionsSource.api?.permission ?? ''"
              placeholder="权限码（可选）"
              @update:model-value="onOptionsApiChange('permission', $event)"
            />
          </template>
        </el-form-item>
        <el-form-item v-if="(props.field.optionsSource?.type ?? 'static') === 'static'" label="选项">
          <div class="designer-options">
            <div v-for="(option, optionIndex) in props.field.options ?? []" :key="optionIndex" class="designer-option">
              <el-input
                :model-value="stringValue(option.value)"
                placeholder="值"
                @update:model-value="(value: string) => emit('update-option', optionIndex, { value })"
              />
              <el-input
                :model-value="option.label"
                placeholder="文案"
                @update:model-value="(value: string) => emit('update-option', optionIndex, { label: value })"
              />
              <el-button size="small" type="danger" @click="emit('remove-option', optionIndex)">删除</el-button>
            </div>
            <el-button size="small" data-testid="form-add-option" @click="emit('add-option')">添加选项</el-button>
          </div>
        </el-form-item>
      </template>

      <el-form-item v-if="supportsPattern" label="正则校验">
        <el-input
          data-testid="form-field-pattern"
          :model-value="patternRule"
          placeholder="正则表达式，留空不校验"
          @update:model-value="onPatternChange"
        />
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { FieldControl, FieldOption, FormField, OptionsSource } from '@/components/pro/schema'
import { listCustomFields } from '@/components/pro/custom-fields'
import { FIELD_PALETTE } from '../designer-model'

const props = withDefaults(
  defineProps<{
    /** 当前选中字段；null 表示未选中 */
    field: FormField | null
    /** 同表单其他字段的 prop（用于唯一性校验） */
    siblingProps?: string[]
    /** 控件下拉选项 */
    items?: Array<{ control: FieldControl; label: string }>
  }>(),
  {
    siblingProps: () => [],
    items: () => FIELD_PALETTE,
  },
)

const emit = defineEmits<{
  /** 字段属性变更 */
  update: [patch: Partial<FormField>]
  /** 选项新增 */
  'add-option': []
  /** 选项变更 */
  'update-option': [index: number, patch: Partial<FieldOption>]
  /** 选项删除 */
  'remove-option': [index: number]
}>()

/** 是否必填（rules 中存在 required） */
const required = computed<boolean>(() => (props.field?.rules ?? []).some((rule) => rule.required === true))

/** 条件/计算表达式配置项 */
const EXPRESSION_FIELDS = [
  {
    key: 'visibleWhen',
    label: '显示条件',
    testid: 'form-field-visible-when',
    placeholder: '如 {"op":"eq","left":{"field":"status"},"right":{"value":1}}',
  },
  {
    key: 'disabledWhen',
    label: '禁用条件',
    testid: 'form-field-disabled-when',
    placeholder: '如 {"op":"eq","left":{"field":"status"},"right":{"value":0}}',
  },
  {
    key: 'requiredWhen',
    label: '必填条件',
    testid: 'form-field-required-when',
    placeholder: '如 {"op":"ne","left":{"field":"type"},"right":{"value":"draft"}}',
  },
  {
    key: 'compute',
    label: '计算表达式',
    testid: 'form-field-compute',
    placeholder: '如 {"fn":"concat","args":[{"field":"firstName"},{"field":"lastName"}]}',
  },
] as const

/** 表达式字段名 */
type ExpressionKey = (typeof EXPRESSION_FIELDS)[number]['key']

/** 表达式 JSON 编辑文本（本地草稿，避免输入中途被格式化打断） */
const exprText = reactive<Record<ExpressionKey, string>>({
  visibleWhen: '',
  disabledWhen: '',
  requiredWhen: '',
  compute: '',
})

/** 表达式 JSON 解析错误信息 */
const exprError = reactive<Record<ExpressionKey, string>>({
  visibleWhen: '',
  disabledWhen: '',
  requiredWhen: '',
  compute: '',
})

/** 栅格列宽输入文本 */
const spanInput = ref('')
/** 栅格列宽校验错误 */
const spanError = ref('')

/**
 * 判断本地 JSON 文本是否与字段值等价（等价时不覆盖，避免打断输入）。
 * @param text 本地文本
 * @param value 字段表达式值
 */
function sameJson(text: string, value: unknown): boolean {
  if (value === undefined || value === null) return text.trim() === ''
  try {
    return JSON.stringify(JSON.parse(text)) === JSON.stringify(value)
  } catch {
    return false
  }
}

// 切换选中字段（或外部改写表达式）时同步本地文本
watch(
  () => props.field,
  (field) => {
    for (const item of EXPRESSION_FIELDS) {
      const value = field?.[item.key]
      if (!sameJson(exprText[item.key], value)) {
        exprText[item.key] = value === undefined || value === null ? '' : JSON.stringify(value, null, 2)
      }
      exprError[item.key] = ''
    }
    const spanText = field?.span === undefined || field?.span === null ? '' : String(field.span)
    if (spanInput.value.trim() === '' || Number(spanInput.value) !== field?.span) {
      spanInput.value = spanText
    }
    spanError.value = ''
  },
  { immediate: true, deep: false },
)

/**
 * 栅格列宽输入：空串清除；非法（非 1-24 整数）提示错误且不回写。
 * @param value 输入文本
 */
function onSpanInput(value: string): void {
  spanInput.value = value
  const trimmed = value.trim()
  if (trimmed === '') {
    spanError.value = ''
    emit('update', { span: undefined })
    return
  }
  const parsed = Number(trimmed)
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 24) {
    spanError.value = '列宽需为 1-24 的整数'
    return
  }
  spanError.value = ''
  emit('update', { span: parsed })
}

/**
 * 表达式 JSON 输入：合法对象回写 AST，非法时展示解析错误且不回写。
 * @param key 表达式字段名
 * @param value JSON 文本
 */
function onExpressionInput(key: ExpressionKey, value: string): void {
  exprText[key] = value
  if (value.trim() === '') {
    exprError[key] = ''
    emit('update', { [key]: undefined } as Partial<FormField>)
    return
  }
  try {
    const parsed: unknown = JSON.parse(value)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      exprError[key] = '表达式必须为 JSON 对象'
      return
    }
    exprError[key] = ''
    emit('update', { [key]: parsed } as Partial<FormField>)
  } catch (error) {
    exprError[key] = `JSON 解析失败：${error instanceof Error ? error.message : String(error)}`
  }
}

/** 当前控件是否需要选项配置 */
const hasOptions = computed<boolean>(() => {
  const control = props.field?.control
  return control === 'select' || control === 'tree-select' || control === 'tags'
})

/** 字段名非空且不与同表单其他字段重复 */
const propError = computed<string>(() => {
  if (!props.field) return ''
  const value = props.field.prop.trim()
  if (value === '') return '字段名不能为空'
  if (props.siblingProps.includes(value)) return '字段名不能与已有字段重复'
  return ''
})

/** 已注册的自定义控件键（用于 customRender 输入提示） */
const registeredCustomFields = computed<string>(() => listCustomFields().join('、') || '暂无')

/** custom 控件必须填写非空 customRender */
const customRenderError = computed<string>(() => {
  if (!props.field || props.field.control !== 'custom') return ''
  return (props.field.customRender ?? '').trim() === '' ? '自定义渲染键不能为空' : ''
})

/** 任意值转输入框文本 */
function stringValue(value: unknown): string {
  if (value === undefined || value === null) return ''
  return String(value)
}

/** 文本转数字（空或非法返回 undefined） */
function numberOrUndefined(value: string): number | undefined {
  const trimmed = value.trim()
  if (trimmed === '') return undefined
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : undefined
}

/** 文本转配置值：空→undefined，布尔/数字字面量按字面量类型还原 */
function coerceValue(value: string): string | number | boolean | undefined {
  const trimmed = value.trim()
  if (trimmed === '') return undefined
  if (trimmed === 'true') return true
  if (trimmed === 'false') return false
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : trimmed
}

/** 当前控件是否支持正则校验（文本类控件） */
const supportsPattern = computed<boolean>(() => {
  const control = props.field?.control
  return control === 'input' || control === 'textarea'
})

/** 当前字段的正则表达式规则 */
const patternRule = computed<string>(() => {
  const rule = (props.field?.rules ?? []).find((item) => typeof item.pattern === 'string')
  return rule?.pattern ?? ''
})

/**
 * 更新正则校验规则（空串移除 pattern 规则，保留其他规则）。
 * @param value 正则表达式
 */
function onPatternChange(value: string): void {
  if (!props.field) return
  const rules = (props.field.rules ?? []).filter((rule) => typeof rule.pattern !== 'string')
  if (value.trim() !== '') {
    rules.push({ pattern: value.trim(), message: `请输入正确的${props.field.label}格式`, trigger: 'blur' })
  }
  emit('update', { rules: rules.length > 0 ? rules : undefined })
}

/**
 * 切换选项来源类型。
 * @param type 选项来源类型
 */
function onOptionsSourceTypeChange(type: string): void {
  let next: OptionsSource | undefined
  if (type === 'dict') {
    next = { type: 'dict', dictCode: '' }
  } else if (type === 'api') {
    next = { type: 'api', api: { url: '', method: 'GET' } }
  }
  emit('update', { optionsSource: next })
}

/**
 * 更新字典编码。
 * @param value 字典编码
 */
function onDictCodeChange(value: string): void {
  emit('update', { optionsSource: { type: 'dict', dictCode: value.trim() } })
}

/**
 * 更新远程选项接口字段。
 * @param field 接口字段名
 * @param value 字段值
 */
function onOptionsApiChange(field: 'url' | 'permission', value: string): void {
  const current = props.field?.optionsSource?.api ?? { url: '', method: 'GET' as const }
  const nextApi = { ...current, [field]: value.trim() }
  if (field === 'permission' && value.trim() === '') {
    delete nextApi.permission
  }
  emit('update', { optionsSource: { type: 'api', api: nextApi } })
}

/** 必填切换：保留其他 rules，仅增删 required 规则 */
function onRequiredChange(event: Event): void {
  if (!props.field) return
  const checked = (event.target as HTMLInputElement).checked
  const rules = (props.field.rules ?? []).filter((rule) => rule.required !== true)
  if (checked) {
    rules.unshift({ required: true, message: `请输入${props.field.label}`, trigger: 'blur' })
  }
  emit('update', { rules: rules.length > 0 ? rules : undefined })
}
</script>

<style scoped>
.field-property-panel__error {
  width: 100%;
  color: var(--el-color-danger);
  font-size: 12px;
  line-height: 18px;
}
.field-property-panel__hint {
  width: 100%;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 18px;
}
.designer-options {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}
.designer-option {
  display: flex;
  align-items: center;
  gap: 6px;
}
</style>
