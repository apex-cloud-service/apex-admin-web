<!--
  低代码页面渲染入口
  ------------------------------------------------------------------
  由动态路由按已发布页面的 routePath 注册而来：
  - 页面编码取自 route.meta.pageCode（缺省回退 query.code）
  - 通过 getPageSchemaByCode 拉取已发布页面元数据
  - 交给 SchemaPage 按白名单反序列化渲染，并按 schema.dataSource 加载真实业务数据
  - 工具栏/行操作配置了 `action` 时由动作执行器统一执行（含 openForm 表单弹窗）
-->
<template>
  <div class="lowcode-render">
    <el-alert
      v-if="!pageCode"
      data-testid="lowcode-render-missing"
      type="error"
      :closable="false"
      show-icon
      title="缺少页面编码"
      description="未在路由元数据或查询参数中找到页面编码（pageCode / code）。"
    />
    <el-alert
      v-else-if="loading"
      data-testid="lowcode-render-loading"
      type="info"
      :closable="false"
      show-icon
      title="正在加载页面元数据..."
    />
    <el-alert
      v-else-if="errorMessage"
      data-testid="lowcode-render-error"
      type="error"
      :closable="false"
      show-icon
      title="页面加载失败"
      :description="errorMessage"
    />
    <SchemaPage
      v-else-if="schemaJson"
      :key="`${pageCode}-${reloadSeq}`"
      :schema-json="schemaJson"
      @toolbar="onToolbar"
      @row-action="onRowAction"
    />

    <el-dialog v-model="openFormState.visible" :title="openFormTitle" width="640px" destroy-on-close>
      <FormRuntime
        v-if="openFormState.visible"
        ref="formRuntimeRef"
        v-model="openFormState.model"
        :form-code="openFormState.formCode"
        :readonly="openFormState.mode === 'view'"
      />
      <template #footer>
        <el-button @click="cancelOpenForm">{{ openFormState.mode === 'view' ? '关闭' : '取消' }}</el-button>
        <el-button v-if="openFormState.mode !== 'view'" type="primary" @click="confirmOpenForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import SchemaPage from '@/components/pro/SchemaPage.vue'
import FormRuntime from '@/components/pro/FormRuntime.vue'
import { executeLowcodeAction } from '@/components/pro/lowcodeAction'
import { deserializePageSchema } from '@/components/pro/schema'
import type { ActionDef } from '@/components/pro/schema'
import { getPageSchemaByCode, type PageSchemaDTO } from '@/api/lowcode'

const route = useRoute()
const router = useRouter()

/** ProPage 内置已处理的动作 key（未配置 action 时不重复提示） */
const BUILTIN_ACTION_KEYS = new Set(['create', 'refresh', 'edit', 'delete', 'toggle'])

/** 页面编码：优先路由元数据（动态注册时写入），其次查询参数 */
const pageCode = computed<string>(() => {
  const metaCode = route.meta?.pageCode
  const queryCode = route.query?.code
  if (typeof metaCode === 'string' && metaCode !== '') return metaCode
  if (typeof queryCode === 'string' && queryCode !== '') return queryCode
  return ''
})

/** 加载中标记 */
const loading = ref(false)
/** 错误信息 */
const errorMessage = ref('')
/** 已发布页面元数据 */
const detail = ref<PageSchemaDTO | null>(null)
/** 刷新序号（动作成功后递增，重建 SchemaPage 以刷新数据） */
const reloadSeq = ref(0)

/** schemaJson 原文 */
const schemaJson = computed(() => detail.value?.schemaJson ?? '')

/** 解析后的页面定义（用于查找工具栏/行操作动作配置与数据源） */
const schemaDef = computed(() => {
  if (!schemaJson.value) return null
  try {
    return deserializePageSchema(schemaJson.value)
  } catch {
    return null
  }
})

/** 查找工具栏或行操作上配置的动作 */
function findAction(key: string): ActionDef | undefined {
  const schema = schemaDef.value
  if (!schema) return undefined
  return (
    schema.toolbar?.find((item) => item.key === key)?.action ??
    schema.rowActions?.find((item) => item.key === key)?.action
  )
}

/** 打开表单弹窗状态 */
const openFormState = reactive({
  visible: false,
  mode: 'create' as 'create' | 'edit' | 'view',
  formCode: '',
  model: {} as Record<string, unknown>,
})
const formRuntimeRef = ref<InstanceType<typeof FormRuntime> | null>(null)
let openFormResolver: ((value: Record<string, unknown> | null) => void) | null = null

/** 弹窗标题 */
const openFormTitle = computed(() => {
  const prefix = openFormState.mode === 'view' ? '查看' : openFormState.mode === 'edit' ? '编辑' : '新增'
  return `${prefix}表单（${openFormState.formCode}）`
})

/** 打开表单并等待用户提交/取消 */
function openForm(action: ActionDef, initial?: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  openFormState.mode = action.mode ?? 'create'
  openFormState.formCode = action.formCode ?? ''
  openFormState.model = { ...(initial ?? {}) }
  openFormState.visible = true
  return new Promise((resolve) => {
    openFormResolver = resolve
  })
}

/** 关闭弹窗并回传结果 */
function settleOpenForm(value: Record<string, unknown> | null): void {
  openFormState.visible = false
  const resolver = openFormResolver
  openFormResolver = null
  resolver?.(value)
}

/** 取消/关闭表单弹窗 */
function cancelOpenForm(): void {
  settleOpenForm(null)
}

/** 确认表单弹窗（校验通过后回传数据） */
async function confirmOpenForm(): Promise<void> {
  const valid = await formRuntimeRef.value?.validate()
  if (!valid) return
  settleOpenForm({ ...openFormState.model })
}

/** 构建动作执行上下文 */
function actionContext() {
  return {
    router,
    dataSource: schemaDef.value?.dataSource,
    openForm,
    refresh: () => {
      reloadSeq.value += 1
    },
  }
}

/**
 * 工具栏动作：配置了 action 时由执行器处理，其余未配置执行器的非内置动作给出提示。
 * @param key 动作标识
 */
function onToolbar(key: string): void {
  const action = findAction(key)
  if (action) {
    void executeLowcodeAction(action, undefined, actionContext())
    return
  }
  if (!BUILTIN_ACTION_KEYS.has(key)) {
    ElMessage.warning(`动作「${key}」尚未配置执行器`)
  }
}

/**
 * 行操作：配置了 action 时由执行器处理，其余未配置执行器的非内置动作给出提示。
 * @param key 动作标识
 * @param row 行数据
 */
function onRowAction(key: string, row: Record<string, unknown>): void {
  const action = findAction(key)
  if (action) {
    void executeLowcodeAction(action, row, actionContext())
    return
  }
  if (!BUILTIN_ACTION_KEYS.has(key)) {
    ElMessage.warning(`动作「${key}」尚未配置执行器`)
  }
}

/**
 * 按页面编码加载已发布页面。
 * @param code 页面编码
 */
async function load(code: string): Promise<void> {
  if (code === '') {
    detail.value = null
    errorMessage.value = ''
    return
  }
  loading.value = true
  errorMessage.value = ''
  detail.value = null
  try {
    detail.value = await getPageSchemaByCode(code)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : String(error)
  } finally {
    loading.value = false
  }
}

watch(pageCode, (code) => void load(code), { immediate: true })
</script>
