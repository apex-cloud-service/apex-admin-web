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
      <el-form-item label="必填">
        <input
          type="checkbox"
          data-testid="form-field-required"
          :checked="required"
          @change="onRequiredChange"
        />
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

      <el-form-item label="编辑时禁用">
        <input
          type="checkbox"
          data-testid="form-field-disabled-on-edit"
          :checked="props.field.disabledOnEdit === true"
          @change="(event: Event) => emit('update', { disabledOnEdit: (event.target as HTMLInputElement).checked })"
        />
      </el-form-item>

      <template v-if="hasOptions">
        <el-form-item label="选项">
          <div class="designer-options">
            <div
              v-for="(option, optionIndex) in props.field.options ?? []"
              :key="optionIndex"
              class="designer-option"
            >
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
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { FieldControl, FieldOption, FormField } from '@/components/pro/schema'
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
