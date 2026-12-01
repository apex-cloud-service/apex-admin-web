<!--
  表单弹窗渲染器
  ------------------------------------------------------------------
  由 schema.form 驱动：输入框 / 文本域 / 数字 / 下拉 / 开关 / 日期。
  自定义控件通过 #field-<prop> slot 提供。
  校验规则由 useCrudPage 的 formRules 提供（已从 schema.rules 转换）。
-->
<template>
  <el-dialog v-model="visible" :title="title" :width="width" destroy-on-close>
    <el-form ref="formRef" :model="model" :rules="rules" label-width="100px">
      <el-form-item v-for="f in fields" :key="f.prop" :label="f.label" :prop="f.prop">
        <template v-if="hasFieldSlot(f.prop)">
          <slot :name="`field-${f.prop}`" />
        </template>
        <template v-else-if="f.control === 'input'">
          <el-input
            v-model="model[f.prop]"
            :placeholder="f.placeholder || `请输入${f.label}`"
            :disabled="isEdit && f.disabledOnEdit"
            clearable
          />
        </template>
        <template v-else-if="f.control === 'textarea'">
          <el-input
            v-model="model[f.prop]"
            type="textarea"
            :rows="3"
            :placeholder="f.placeholder || `请输入${f.label}`"
            :disabled="isEdit && f.disabledOnEdit"
          />
        </template>
        <template v-else-if="f.control === 'number'">
          <el-input-number
            v-model="model[f.prop]"
            :min="f.min"
            :max="f.max"
            :disabled="isEdit && f.disabledOnEdit"
          />
        </template>
        <template v-else-if="f.control === 'select'">
          <el-select
            v-model="model[f.prop]"
            :placeholder="f.placeholder || `请选择${f.label}`"
            :disabled="isEdit && f.disabledOnEdit"
            clearable
          >
            <el-option v-for="o in f.options ?? []" :key="String(o.value)" :label="o.label" :value="o.value" />
          </el-select>
        </template>
        <template v-else-if="f.control === 'switch'">
          <el-switch
            v-model="model[f.prop]"
            :active-value="f.activeValue ?? true"
            :inactive-value="f.inactiveValue ?? false"
            :disabled="isEdit && f.disabledOnEdit"
          />
        </template>
        <template v-else-if="f.control === 'date'">
          <el-date-picker
            v-model="model[f.prop]"
            type="date"
            value-format="YYYY-MM-DD"
            :placeholder="f.placeholder || `请选择${f.label}`"
            :disabled="isEdit && f.disabledOnEdit"
          />
        </template>
        <template v-else-if="f.control === 'datetime'">
          <el-date-picker
            v-model="model[f.prop]"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            :placeholder="f.placeholder || `请选择${f.label}`"
            :disabled="isEdit && f.disabledOnEdit"
          />
        </template>
        <template v-else>
          <el-input v-model="model[f.prop]" :disabled="isEdit && f.disabledOnEdit" />
        </template>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="emit('submit')">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, useSlots } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import type { FormField } from './schema'

defineProps<{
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