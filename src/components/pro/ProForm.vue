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
            :disabled="isEdit && f.disabledOnEdit"
            :placeholder="f.placeholder || '留空表示不限制'"
            style="width: 100%"
          />
        </template>
        <template v-else-if="f.control === 'file-upload'">
          <FileUpload
            :accept="f.accept"
            :disabled="isEdit && f.disabledOnEdit"
            @success="onFileUploaded(f.prop, $event)"
          />
        </template>
        <template v-else-if="f.control === 'custom'">
          <component
            :is="customComponentOf(f)"
            v-if="customComponentOf(f)"
            v-model="model[f.prop]"
            :field="f"
            :disabled="isEdit && f.disabledOnEdit"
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
            :disabled="isEdit && f.disabledOnEdit"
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
            :disabled="isEdit && f.disabledOnEdit"
            clearable
          />
        </template>
        <template v-else-if="f.control === 'switch'">
          <el-switch
            v-model="model[f.prop]"
            :active-value="f.activeValue ?? true"
            :inactive-value="f.inactiveValue ?? false"
            :disabled="isEdit && f.disabledOnEdit"
          />
        </template>
        <template v-else-if="f.control === 'tree-select'">
          <el-tree-select
            v-model="model[f.prop]"
            :data="f.options ?? []"
            :placeholder="f.placeholder || `请选择${f.label}`"
            :disabled="isEdit && f.disabledOnEdit"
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
import { ref, useSlots, type Component } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import FileUpload from '@/components/FileUpload.vue'
import { getCustomField } from './custom-fields'
import type { FileUploadResult } from '@/types'
import type { FormField } from './schema'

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