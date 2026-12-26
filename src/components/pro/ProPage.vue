<!--
  标准列表页组装器
  ------------------------------------------------------------------
  把「工具栏 + 搜索 + 表格 + 分页 + 表单弹窗」装配成一个完整页面。
  页面只需提供 schema（列/搜索/表单/API）与需要自定义的 slot。

  不覆盖的场景（继续手写）：向导式流程、多标签面板、图表大盘、
  多列表联动（如站内信收件箱/已发送双列表）。
-->
<template>
  <el-card shadow="never">
    <div class="pro-toolbar">
      <el-button
        v-for="btn in toolbar"
        :key="btn.key"
        :type="btn.type ?? 'primary'"
        :icon="iconOf(btn.icon)"
        v-permission="btn.permission"
        @click="onToolbar(btn.key)"
      >
        {{ btn.label }}
      </el-button>
      <slot name="toolbar-extra" :selected-rows="selectedRows" :clear-selection="clearSelection" />
    </div>

    <ProSearch
      v-if="(schema.search?.length ?? 0) > 0"
      :fields="schema.search ?? []"
      :model="searchForm"
      @search="handleSearch"
      @reset="handleReset"
    >
      <template v-for="name in searchSlotNames" #[name]="scope">
        <slot :name="name" v-bind="scope ?? {}" />
      </template>
    </ProSearch>

    <ProTable
      ref="proTableRef"
      :columns="schema.columns"
      :row-actions="schema.rowActions"
      :status-map="schema.statusMap"
      :status-prop="statusProp"
      :status-on-value="statusOn"
      :rows="list"
      :loading="loading"
      :selectable="isSelectable"
      @action="onRowAction"
      @selection-change="onSelectionChange"
    >
      <template v-for="name in colSlotNames" #[name]="scope">
        <slot :name="name" v-bind="scope ?? {}" />
      </template>
      <template #empty>
        <EmptyState description="暂无数据" />
      </template>
    </ProTable>

    <!-- Pagination 自持页码状态，只接收 total；变化时回调 (page, size) -->
    <Pagination v-if="isPaginated" :total="total" :initial-page-size="pageSize" @change="handlePageChange" />

    <ProForm
      v-model:visible="dialog.visible"
      ref="proFormRef"
      :title="dialogTitle"
      :fields="schema.form"
      :model="form"
      :rules="formRules"
      :is-edit="dialog.isEdit"
      :saving="saving"
      :field-events="schema.runFieldEvent"
      :layout="schema.layout"
      :t="t"
      @submit="submitWithValidation"
    >
      <template v-for="name in fieldSlotNames" #[name]="scope">
        <slot :name="name" v-bind="scope ?? {}" />
      </template>
    </ProForm>
  </el-card>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, useSlots, watch, type Component, type PropType } from 'vue'
import { Delete, Download, Edit, Plus, Refresh, Search, Setting, Upload } from '@element-plus/icons-vue'
import EmptyState from '@/components/EmptyState.vue'
import Pagination from '@/components/Pagination.vue'
import ProForm from './ProForm.vue'
import ProSearch from './ProSearch.vue'
import ProTable from './ProTable.vue'
import type { PageSchema, RenderableSchema } from './schema'
import { resolveSchemaText, type TranslateFn } from './expression'
import { useCrudPage } from '@/composables/useCrudPage'

const props = defineProps({
  /**
   * 页面 schema。
   * 调用方传入强类型 schema（如 PageSchema<SysConfig, ConfigForm>）；
   * 组件内按渲染契约使用，故以对象类型接收后统一视为 RenderableSchema。
   */
  schema: {
    type: Object as PropType<RenderableSchema>,
    required: true,
  },
  /** 工具栏按钮定义（默认含「新增」与「刷新」） */
  toolbar: {
    type: Array as PropType<
      {
        key: string
        label: string
        type?: 'primary' | 'success' | 'warning' | 'danger' | 'info'
        permission?: string
        icon?: string
      }[]
    >,
    default: undefined,
  },
  /** 是否开启表格多选（首列 checkbox；schema.selectable 亦可开启） */
  selectable: {
    type: Boolean,
    default: false,
  },
  /** i18n 翻译函数（用于 titleKey/labelKey/placeholderKey/messagesKey 解析） */
  t: {
    type: Function as PropType<TranslateFn>,
    default: undefined,
  },
})

const emit = defineEmits<{
  (e: 'toolbar', key: string, payload?: unknown): void
  (e: 'row-action', key: string, row: Record<string, unknown>): void
  (e: 'selection-change', rows: Record<string, unknown>[]): void
}>()

const {
  list,
  loading,
  saving,
  total,
  searchForm,
  form,
  dialog,
  formRules,
  pageSize,
  isPaginated,
  statusProp,
  statusOn,
  fetchList,
  handleSearch,
  handleReset,
  handlePageChange,
  openCreate,
  openEdit,
  submit,
  remove,
  toggleStatus,
} = useCrudPage(props.schema as unknown as PageSchema<Record<string, unknown>, Record<string, unknown>>)

/**
 * 工具栏按钮来源优先级：
 *   1. props.toolbar —— 显式传入时以调用方为准（兼容既有页面的旧写法）
 *   2. schema.toolbar —— 声明式来源（新写法，配置即页面）
 *   3. 内置默认 —— 新增 + 刷新
 *
 * 修复说明：早期实现只读 props.toolbar，导致 schema.toolbar 声明了却完全不生效
 * （按钮不渲染，也无任何报错），属「声明存在但未被消费」的静默缺陷。
 */
const toolbar = computed(() => {
  if (props.toolbar) return props.toolbar
  if (props.schema.toolbar?.length) return props.schema.toolbar
  return [
    { key: 'create', label: '新增', type: 'success' as const, icon: 'Plus' },
    { key: 'refresh', label: '刷新', type: 'primary' as const, icon: 'Refresh' },
  ]
})

/** 页面标题（支持 titleKey i18n 解析） */
const resolvedTitle = computed(() => resolveSchemaText(props.schema.title, props.schema.titleKey, props.t))

/** 弹窗标题 */
const dialogTitle = computed(() => (dialog.isEdit ? `编辑${resolvedTitle.value}` : `新增${resolvedTitle.value}`))

/** 是否开启多选：显式 prop 或 schema.selectable 任一为 true 即启用 */
const isSelectable = computed(() => props.selectable || props.schema.selectable === true)

/** 当前勾选的行 */
const selectedRows = ref<Record<string, unknown>[]>([])

/** ProTable 实例引用（用于清空勾选） */
const proTableRef = ref<{ clearSelection?: () => void } | null>(null)

/**
 * 表格勾选变化：记录选中行并向上透传。
 * @param rows 当前选中行
 */
function onSelectionChange(rows: Record<string, unknown>[]): void {
  selectedRows.value = rows
  emit('selection-change', rows)
}

/** 清空勾选状态（列表刷新后或批量操作完成后调用） */
function clearSelection(): void {
  proTableRef.value?.clearSelection?.()
  selectedRows.value = []
}

// 列表数据刷新后勾选失效，同步清空选中行（避免批量操作作用到已不在列表中的行）
watch(
  () => list.value,
  () => {
    selectedRows.value = []
  },
)

/** 搜索区的自定义 slot 名（同样只转交真实提供的） */
const searchSlotNames = computed(() =>
  (props.schema.search ?? []).map((f) => `search-${f.prop}`).filter((name) => typeof parentSlots[name] === 'function'),
)

/** 表格列的自定义 slot 名（同样只转交真实提供的） */
const colSlotNames = computed(() =>
  props.schema.columns
    .filter((c) => c.slot)
    .map((c) => `col-${c.slot as string}`)
    .filter((name) => typeof parentSlots[name] === 'function'),
)

/**
 * 表单字段的自定义 slot 名 —— **只包含父级真正提供了内容的字段**。
 * 若像早期实现那样无条件列举全部字段名，会给 ProForm 造出「所有字段都有 slot」
 * 的假象（slot 函数存在但返回空），导致 ProForm 的 v-if 走 slot 分支、
 * 内置控件全不渲染（E2E 实测：el-form-item__content 为空）。
 */
const parentSlots = useSlots()
const fieldSlotNames = computed(() =>
  props.schema.form.map((f) => `field-${f.prop}`).filter((name) => typeof parentSlots[name] === 'function'),
)

/** ProForm 实例引用（用于调用其 validate） */
const proFormRef = ref()

/**
 * 提交前先让 ProForm 校验；通过后再走 useCrudPage 的提交流程。
 * 说明：useCrudPage 内部也持有 formRef，但那份来自旧式「传实例」路径，
 * 在 destroy-on-close 重建后会失效；这里以组件暴露的方法为准。
 */
async function submitWithValidation(): Promise<void> {
  const inst = proFormRef.value as { validate?: () => Promise<boolean> } | null
  if (inst?.validate && !(await inst.validate())) return
  await submit()
}

/** 图标名 → 组件（限制在已注册的安全集合内） */
const ICONS: Record<string, Component> = { Plus, Refresh, Search, Edit, Delete, Download, Upload, Setting }
function iconOf(name?: string): Component | undefined {
  return name ? ICONS[name] : undefined
}

/**
 * 工具栏动作分发。
 * @param key 动作标识
 */
async function onToolbar(key: string): Promise<void> {
  if (key === 'create') {
    openCreate()
  } else if (key === 'refresh') {
    await fetchList()
  }
  emit('toolbar', key)
}

/**
 * 行操作分发：内置 edit/delete/toggle，其余交给父级。
 * @param key 动作标识
 * @param row 行数据
 */
async function onRowAction(key: string, row: Record<string, unknown>): Promise<void> {
  if (key === 'edit') {
    openEdit(row)
  } else if (key === 'delete') {
    await remove(row)
  } else if (key === 'toggle') {
    await toggleStatus(row)
  }
  emit('row-action', key, row)
}

onMounted(fetchList)

defineExpose({ fetchList, openCreate, openEdit, selectedRows, clearSelection })
</script>

<style scoped>
.pro-toolbar {
  margin-bottom: 12px;
}
</style>
