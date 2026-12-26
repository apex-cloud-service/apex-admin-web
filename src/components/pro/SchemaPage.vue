<!--
  低代码 schema 渲染页
  ------------------------------------------------------------------
  接收后端页面元数据的 schemaJson 原文，按白名单严格反序列化为 RenderableSchema
  后交给 ProPage 渲染：
  - 反序列化失败（非法 JSON / 未知键 / 类型不符）时展示错误告警，不静默渲染半成品
  - 页面声明 formCode 且 form 为空时，加载已发布表单字段作为页面表单
  - optionsSource 为 dict/api 的字段在渲染前解析选项
  - api 适配器可由调用方注入；非预览且未注入时按 schema.dataSource 自动构建
  - 预览场景不加载业务数据，ProPage 不发起任何数据请求
  - 字段事件（onChange/onBlur）通过 runFieldEvent 注入 ProForm 执行动作编排
-->
<template>
  <div class="schema-page">
    <el-alert
      v-if="props.preview && !parseError"
      class="schema-page__hint"
      type="info"
      :closable="false"
      show-icon
      title="预览模式：仅渲染页面结构与表单校验，不加载业务数据"
    />
    <el-alert
      v-if="parseError"
      data-testid="schema-page-error"
      type="error"
      :closable="false"
      show-icon
      title="页面 schema 解析失败"
      :description="parseError"
    />
    <ProPage
      v-else-if="parsedSchema"
      :key="renderVersion"
      :schema="parsedSchema"
      :toolbar="props.toolbar"
      :t="props.t"
      @toolbar="onToolbar"
      @row-action="onRowAction"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, type PropType } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import ProPage from '@/components/pro/ProPage.vue'
import { buildLowcodeApi } from '@/components/pro/lowcodeDataSource'
import { loadFieldOptions } from '@/components/pro/lowcodeOptions'
import { executeLowcodeAction } from '@/components/pro/lowcodeAction'
import {
  deserializeFormSchema,
  deserializePageSchema,
  type RenderableSchema,
  type ToolbarAction,
} from '@/components/pro/schema'
import type { TranslateFn } from '@/components/pro/expression'
import { getFormSchemaByCode } from '@/api/lowcode'

const props = defineProps({
  /** 页面 schema JSON 原文（后端 PageSchemaDTO.schemaJson） */
  schemaJson: {
    type: String,
    required: true,
  },
  /** 数据源适配器；非预览时缺省按 schema.dataSource 自动构建 */
  api: {
    type: Object as () => RenderableSchema['api'],
    default: undefined,
  },
  /** 工具栏覆盖（透传 ProPage） */
  toolbar: {
    type: Array as () => ToolbarAction[],
    default: undefined,
  },
  /** 预览模式：展示提示条，通常与空 api 搭配 */
  preview: {
    type: Boolean,
    default: false,
  },
  /** i18n 翻译函数（透传 ProPage/ProForm 解析 *Key） */
  t: {
    type: Function as PropType<TranslateFn>,
    default: undefined,
  },
})

const emit = defineEmits<{
  /** 工具栏动作（ProPage 内置处理后再向上透传） */
  (e: 'toolbar', key: string, payload?: unknown): void
  /** 行操作（ProPage 内置处理后再向上透传） */
  (e: 'row-action', key: string, row: Record<string, unknown>): void
}>()

/**
 * 透传工具栏事件给上层。
 * @param key 动作标识
 * @param payload 附加载荷
 */
function onToolbar(key: string, payload?: unknown): void {
  emit('toolbar', key, payload)
}

/**
 * 透传行操作事件给上层。
 * @param key 动作标识
 * @param row 行数据
 */
function onRowAction(key: string, row: Record<string, unknown>): void {
  emit('row-action', key, row)
}

const router = useRouter()

/** 解析结果：成功给 schema，失败给带路径的错误信息 */
const parsedSchema = ref<RenderableSchema | null>(null)
/** 解析错误信息 */
const parseError = ref('')

/** 渲染版本号：schemaJson / api / preview 变化时递增，重建 ProPage 以刷新 useCrudPage */
const renderVersion = ref(0)

/** 关联表单字段缓存（按 formCode 缓存，避免重复请求） */
const linkedFormFields = new Map<string, Promise<RenderableSchema['form']>>()

/**
 * 加载关联表单字段（仅页面 form 为空且声明 formCode 时使用）。
 * @param formCode 表单编码
 * @returns 表单字段数组
 */
function loadLinkedFormFields(formCode: string): Promise<RenderableSchema['form']> {
  let pending = linkedFormFields.get(formCode)
  if (!pending) {
    pending = getFormSchemaByCode(formCode).then((dto) => deserializeFormSchema(dto.schemaJson).form)
    linkedFormFields.set(formCode, pending)
  }
  return pending
}

/**
 * 解析字段的远程选项来源（dict/api），失败时告警并回退为空选项。
 * @param schema 已解析页面 schema
 */
async function resolveRemoteOptions(schema: RenderableSchema): Promise<void> {
  await Promise.all(
    schema.form.map(async (field) => {
      if (!field.optionsSource || field.optionsSource.type === 'static') return
      try {
        field.options = await loadFieldOptions(field)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        ElMessage.warning(`字段「${field.label}」选项加载失败：${message}`)
      }
    }),
  )
}

/** 注入数据源适配器、错误文案与字段事件执行器 */
function decorateSchema(schema: RenderableSchema): void {
  if (props.api) {
    // 显式注入的 api 优先（预览调用方通常不传，或传空实现）
    schema.api = props.api
  } else if (props.preview) {
    // 预览模式不按 dataSource 自动构建适配器，避免发起业务数据请求
    schema.api = {}
  } else if (schema.dataSource) {
    schema.api = buildLowcodeApi(schema.dataSource)
    schema.errorMessages = schema.errorMessages ?? {
      load: '加载失败',
      create: '新增失败',
      update: '更新失败',
      remove: '删除失败',
      toggle: '操作失败',
    }
  } else {
    schema.api = {}
  }
  schema.runFieldEvent = async (field, eventName, model) => {
    const actions = field.events?.[eventName]
    if (!actions || actions.length === 0) return
    for (const action of actions) {
      const ok = await executeLowcodeAction(action, model, {
        router,
        dataSource: schema.dataSource,
        refresh: () => {
          renderVersion.value += 1
        },
      })
      if (!ok) break
    }
  }
}

/** 判断 schema 是否需要异步加载（关联表单字段或远程选项） */
function needsAsyncLoad(schema: RenderableSchema): boolean {
  if (schema.form.length === 0 && schema.formCode) return true
  return schema.form.some((field) => field.optionsSource && field.optionsSource.type !== 'static')
}

/** 同步解析与渲染（无异步依赖时立即出图，避免测试与首屏闪烁） */
function trySyncBuild(): boolean {
  let schema: RenderableSchema
  try {
    schema = deserializePageSchema(props.schemaJson)
  } catch (err) {
    parsedSchema.value = null
    parseError.value = err instanceof Error ? err.message : String(err)
    return true
  }
  if (needsAsyncLoad(schema)) return false
  decorateSchema(schema)
  parseError.value = ''
  parsedSchema.value = schema
  return true
}

/** 解析并准备页面 schema（必要时加载关联表单与远程选项） */
async function rebuildAsync(): Promise<void> {
  let schema: RenderableSchema
  try {
    schema = deserializePageSchema(props.schemaJson)
  } catch (err) {
    parsedSchema.value = null
    parseError.value = err instanceof Error ? err.message : String(err)
    return
  }
  try {
    if (schema.form.length === 0 && schema.formCode) {
      schema.form = await loadLinkedFormFields(schema.formCode)
    }
    await resolveRemoteOptions(schema)
  } catch (err) {
    parsedSchema.value = null
    parseError.value = err instanceof Error ? err.message : String(err)
    return
  }
  decorateSchema(schema)
  parseError.value = ''
  parsedSchema.value = schema
}

watch(
  [() => props.schemaJson, () => props.api, () => props.preview],
  () => {
    renderVersion.value += 1
    if (!trySyncBuild()) {
      void rebuildAsync()
    }
  },
  { immediate: true },
)
</script>

<style scoped>
.schema-page__hint {
  margin-bottom: 12px;
}
</style>
