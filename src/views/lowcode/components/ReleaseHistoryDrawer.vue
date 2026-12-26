<!--
  低代码版本历史抽屉
  ------------------------------------------------------------------
  展示表单/页面的发布快照历史：
  - 列表：版本号、状态、发布人、发布时间
  - 查看快照：只读展示指定版本 schemaJson
  - 差异对比：选择 from/to 版本，按 JSON path 列出变更
  - 回滚：二次确认后调用 rollback 接口（生成新版本，不覆盖历史）
-->
<template>
  <el-drawer
    :model-value="props.modelValue"
    :title="drawerTitle"
    size="720px"
    data-testid="release-history-drawer"
    @update:model-value="onVisibleChange"
  >
    <div class="release-history">
      <div class="release-history__toolbar">
        <el-button size="small" :loading="loading" @click="loadReleases">刷新</el-button>
      </div>

      <el-empty v-if="!loading && releases.length === 0" description="暂无发布记录" :image-size="50" />
      <div
        v-for="item in releases"
        :key="item.releaseVersion"
        class="release-item"
        :data-testid="`release-item-${item.releaseVersion}`"
      >
        <div class="release-item__main">
          <el-tag size="small" type="success">v{{ item.releaseVersion }}</el-tag>
          <el-tag size="small" :type="statusTagType(item.status)">{{ statusLabel(item.status) }}</el-tag>
          <span class="release-item__meta">发布人：{{ item.publishedBy || '-' }}</span>
          <span class="release-item__meta">发布时间：{{ item.publishedTime || item.createTime || '-' }}</span>
        </div>
        <div class="release-item__actions">
          <el-button
            size="small"
            :data-testid="`release-snapshot-btn-${item.releaseVersion}`"
            @click="openSnapshot(item)"
          >
            查看快照
          </el-button>
          <el-button
            size="small"
            type="warning"
            :loading="rollingBackVersion === item.releaseVersion"
            :data-testid="`release-rollback-btn-${item.releaseVersion}`"
            @click="handleRollback(item)"
          >
            回滚
          </el-button>
        </div>
      </div>

      <el-divider content-position="left">版本差异对比</el-divider>
      <div class="release-diff">
        <el-select v-model="diffFrom" clearable placeholder="起始版本" class="release-diff__select">
          <el-option
            v-for="item in releases"
            :key="`from-${item.releaseVersion}`"
            :label="`v${item.releaseVersion}`"
            :value="item.releaseVersion"
          />
        </el-select>
        <el-select v-model="diffTo" clearable placeholder="目标版本" class="release-diff__select">
          <el-option
            v-for="item in releases"
            :key="`to-${item.releaseVersion}`"
            :label="`v${item.releaseVersion}`"
            :value="item.releaseVersion"
          />
        </el-select>
        <el-button
          type="primary"
          :loading="diffLoading"
          :disabled="!canCompare"
          data-testid="release-diff-btn"
          @click="compare"
        >
          对比
        </el-button>
      </div>
      <div v-if="diff" data-testid="release-diff-result" class="release-diff__result">
        <div v-if="diff.changes.length === 0" class="release-history__hint">两个版本无差异</div>
        <div v-for="(change, index) in diff.changes" :key="index" class="release-diff__row">
          <code class="release-diff__path">{{ change.path }}</code>
          <el-tag size="small" type="info">{{ change.changeType }}</el-tag>
          <span class="release-diff__value">from: {{ formatValue(change.from) }}</span>
          <span class="release-diff__value">to: {{ formatValue(change.to) }}</span>
        </div>
      </div>

      <el-dialog v-model="snapshotVisible" :title="`版本快照 v${snapshotVersion}`" width="640px" append-to-body>
        <el-input data-testid="release-snapshot-text" type="textarea" readonly :rows="16" :model-value="snapshotText" />
      </el-dialog>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  diffFormReleases,
  diffPageReleases,
  getFormRelease,
  getPageRelease,
  listFormReleases,
  listPageReleases,
  rollbackFormSchema,
  rollbackPageSchema,
  type FormSchemaDTO,
  type PageSchemaDTO,
  type ReleaseDiffDTO,
  type ReleaseVersionDTO,
} from '@/api/lowcode'

const props = withDefaults(
  defineProps<{
    /** 抽屉可见性（v-model） */
    modelValue: boolean
    /** schema 类型 */
    type: 'form' | 'page'
    /** 表单/页面主键 */
    schemaId: number | string
    /** 名称（标题展示） */
    schemaName?: string
  }>(),
  {
    schemaName: '',
  },
)

const emit = defineEmits<{
  /** 可见性变更 */
  'update:modelValue': [value: boolean]
  /** 回滚成功（携带回滚后的 DTO） */
  'rolled-back': [dto: FormSchemaDTO | PageSchemaDTO]
}>()

/** 发布历史列表 */
const releases = ref<ReleaseVersionDTO[]>([])
/** 列表加载中 */
const loading = ref(false)
/** 快照弹窗可见性 */
const snapshotVisible = ref(false)
/** 快照版本号 */
const snapshotVersion = ref<number | null>(null)
/** 快照 JSON 文本（格式化只读） */
const snapshotText = ref('')
/** 差异对比起始版本 */
const diffFrom = ref<number | undefined>(undefined)
/** 差异对比目标版本 */
const diffTo = ref<number | undefined>(undefined)
/** 差异结果 */
const diff = ref<ReleaseDiffDTO | null>(null)
/** 差异加载中 */
const diffLoading = ref(false)
/** 正在回滚的版本号 */
const rollingBackVersion = ref<number | null>(null)

/** 抽屉标题 */
const drawerTitle = computed<string>(() => {
  const base = props.type === 'form' ? '表单版本历史' : '页面版本历史'
  return props.schemaName ? `${base} - ${props.schemaName}` : base
})

/** 是否可执行差异对比 */
const canCompare = computed<boolean>(
  () => typeof diffFrom.value === 'number' && typeof diffTo.value === 'number' && diffFrom.value !== diffTo.value,
)

/** 可见性变更透传 */
function onVisibleChange(value: boolean): void {
  emit('update:modelValue', value)
}

/** 状态中文展示 */
function statusLabel(status: string): string {
  if (status === 'ACTIVE') return '线上生效'
  if (status === 'INACTIVE') return '已下线'
  if (status === 'ROLLED_BACK') return '已回滚'
  return status || '-'
}

/** 状态标签类型 */
function statusTagType(status: string): 'success' | 'info' | 'warning' {
  if (status === 'ACTIVE') return 'success'
  if (status === 'ROLLED_BACK') return 'warning'
  return 'info'
}

/** 加载发布历史列表 */
async function loadReleases(): Promise<void> {
  if (Number(props.schemaId) <= 0) {
    releases.value = []
    return
  }
  loading.value = true
  try {
    releases.value =
      props.type === 'form' ? await listFormReleases(props.schemaId) : await listPageReleases(props.schemaId)
  } catch (error) {
    releases.value = []
    ElMessage.error(error instanceof Error ? error.message : '加载版本历史失败')
  } finally {
    loading.value = false
  }
}

/** 格式化 JSON 文本（非法 JSON 原样返回） */
function formatJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

/** 查看指定版本快照（只读） */
async function openSnapshot(item: ReleaseVersionDTO): Promise<void> {
  try {
    const snapshot =
      props.type === 'form'
        ? await getFormRelease(props.schemaId, item.releaseVersion)
        : await getPageRelease(props.schemaId, item.releaseVersion)
    snapshotVersion.value = item.releaseVersion
    snapshotText.value = formatJson(snapshot.schemaJson ?? '')
    snapshotVisible.value = true
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '加载版本快照失败')
  }
}

/** 对比两个版本差异 */
async function compare(): Promise<void> {
  const from = diffFrom.value
  const to = diffTo.value
  if (typeof from !== 'number' || typeof to !== 'number' || from === to) return
  diffLoading.value = true
  try {
    diff.value =
      props.type === 'form'
        ? await diffFormReleases(props.schemaId, from, to)
        : await diffPageReleases(props.schemaId, from, to)
  } catch (error) {
    diff.value = null
    ElMessage.error(error instanceof Error ? error.message : '版本差异对比失败')
  } finally {
    diffLoading.value = false
  }
}

/** 回滚到指定版本（二次确认后生成新版本） */
async function handleRollback(item: ReleaseVersionDTO): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认回滚到版本 v${item.releaseVersion}？将生成一个新的发布版本。`, '回滚确认', {
      type: 'warning',
    })
  } catch {
    return
  }
  rollingBackVersion.value = item.releaseVersion
  try {
    const result =
      props.type === 'form'
        ? await rollbackFormSchema(props.schemaId, item.releaseVersion)
        : await rollbackPageSchema(props.schemaId, item.releaseVersion)
    ElMessage.success(`已回滚到版本 v${item.releaseVersion}`)
    emit('rolled-back', result)
    await loadReleases()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '回滚失败')
  } finally {
    rollingBackVersion.value = null
  }
}

/** 差异值展示 */
function formatValue(value: unknown): string {
  if (value === undefined) return '—'
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

watch(
  () => [props.modelValue, props.schemaId, props.type] as const,
  ([visible]) => {
    if (visible) {
      diff.value = null
      diffFrom.value = undefined
      diffTo.value = undefined
      void loadReleases()
    }
  },
  { immediate: true },
)
</script>

<style scoped>
.release-history__toolbar {
  margin-bottom: 8px;
}
.release-history__hint {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.release-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.release-item__main {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.release-item__meta {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.release-item__actions {
  display: flex;
  gap: 6px;
}
.release-diff {
  display: flex;
  align-items: center;
  gap: 8px;
}
.release-diff__select {
  width: 140px;
}
.release-diff__result {
  margin-top: 10px;
}
.release-diff__row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 4px 0;
  font-size: 12px;
}
.release-diff__path {
  font-weight: 600;
}
.release-diff__value {
  color: var(--el-text-color-secondary);
}
</style>
