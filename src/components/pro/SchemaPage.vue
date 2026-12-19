<!--
  低代码 schema 渲染页
  ------------------------------------------------------------------
  接收后端页面元数据的 schemaJson 原文，按白名单严格反序列化为 RenderableSchema
  后交给 ProPage 渲染：
  - 反序列化失败（非法 JSON / 未知键 / 类型不符）时展示错误告警，不静默渲染半成品
  - api 适配器可由调用方注入；非预览且未注入时按 schema.dataSource 自动构建
  - 预览场景不加载业务数据，ProPage 不发起任何数据请求
  - schemaJson / api / dataSource 变化时重建 ProPage，保证表单/列随最新元数据刷新
-->
<template>
  <div class="schema-page">
    <el-alert
      v-if="props.preview && !parsed.error"
      class="schema-page__hint"
      type="info"
      :closable="false"
      show-icon
      title="预览模式：仅渲染页面结构与表单校验，不加载业务数据"
    />
    <el-alert
      v-if="parsed.error"
      data-testid="schema-page-error"
      type="error"
      :closable="false"
      show-icon
      title="页面 schema 解析失败"
      :description="parsed.error"
    />
    <ProPage
      v-else-if="parsed.schema"
      :key="renderVersion"
      :schema="parsed.schema"
      :toolbar="props.toolbar"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ProPage from '@/components/pro/ProPage.vue'
import { buildLowcodeApi } from '@/components/pro/lowcodeDataSource'
import {
  deserializePageSchema,
  type RenderableSchema,
  type ToolbarAction,
} from '@/components/pro/schema'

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
})

/** 解析结果：成功给 schema，失败给带路径的错误信息 */
const parsed = computed<{ schema: RenderableSchema | null; error: string }>(() => {
  try {
    const schema = deserializePageSchema(props.schemaJson)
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
    return { schema, error: '' }
  } catch (err) {
    return { schema: null, error: err instanceof Error ? err.message : String(err) }
  }
})

/** 渲染版本号：schemaJson / api / preview 变化时递增，重建 ProPage 以刷新 useCrudPage */
const renderVersion = ref(0)
watch(
  [() => props.schemaJson, () => props.api, () => props.preview],
  () => {
    renderVersion.value += 1
  },
)
</script>

<style scoped>
.schema-page__hint {
  margin-bottom: 12px;
}
</style>
