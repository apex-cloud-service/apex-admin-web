/**
 * 组织架构-同步历史/任务/平台映射与同步向导 composable
 * ------------------------------------------------------------------
 * 维护同步历史与任务分页、平台映射列表，以及触发同步和
 * 预检/预览/执行/重试的向导动作。
 */
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import { showError } from '@/utils/request'
import { listOrgMappings, listOrgSyncHistory, listOrgSyncTasks, triggerOrgSync } from '@/api/office-platform'
import {
  executeOrgSync,
  preflightOrgSync,
  previewOrgSync,
  retryWizardSyncTask,
  type SyncPreviewResult,
} from '@/api/office-sync-wizard'
import type { OrgSyncRequest, OrganizationMapping, OrgSyncHistory, OrgSyncTask } from '@/types'

/** 同步历史/任务/映射与同步向导状态及动作 */
export function useOrgSync() {
  // ==================== 同步历史 ====================
  const historyLoading = ref(false)
  const syncHistories = ref<OrgSyncHistory[]>([])
  const historyPage = ref(1)
  const historySize = ref(10)
  const historyTotal = ref(0)
  const historySourceFilter = ref<string>()
  const historyStatusFilter = ref<string>()

  // ==================== 同步操作 ====================
  const syncing = ref(false)
  const syncForm = reactive<OrgSyncRequest>({
    platform: 'FEISHU',
    syncType: 'DEPARTMENT',
    fullSync: false,
  })

  // ==================== 同步向导（预检/预览/执行） ====================
  const wizardLoading = ref(false)
  const wizardForm = reactive<{ platform: string; syncType: 'DEPARTMENT' | 'MEMBER' }>({
    platform: 'FEISHU',
    syncType: 'DEPARTMENT',
  })
  const wizardReady = ref(false)
  const wizardMessage = ref('')
  const wizardPreview = ref<SyncPreviewResult | null>(null)
  const taskLoading = ref(false)
  const syncTasks = ref<OrgSyncTask[]>([])
  const taskPage = ref(1)
  const taskSize = ref(10)
  const taskTotal = ref(0)
  const taskPlatformFilter = ref<string>()
  const mappingLoading = ref(false)
  const mappings = ref<OrganizationMapping[]>([])
  const mappingPlatformFilter = ref<string>()

  /** 加载同步历史当前页 */
  async function loadHistories(): Promise<void> {
    historyLoading.value = true
    try {
      const result = await listOrgSyncHistory({
        pageNum: historyPage.value,
        pageSize: historySize.value,
        syncSource: historySourceFilter.value,
        syncStatus: historyStatusFilter.value,
      })
      syncHistories.value = result.list || []
      historyTotal.value = result.total
    } catch (error) {
      showError(error, '加载同步历史失败')
    } finally {
      historyLoading.value = false
    }
  }

  /** 加载同步任务当前页（后端为 page/size 口径，返回数组无总数） */
  async function loadTasks(): Promise<void> {
    taskLoading.value = true
    try {
      const list = await listOrgSyncTasks({
        platform: taskPlatformFilter.value,
        page: taskPage.value,
        size: taskSize.value,
      })
      syncTasks.value = list
      taskTotal.value = list.length
    } catch (error) {
      showError(error, '加载同步任务失败')
    } finally {
      taskLoading.value = false
    }
  }

  /** 加载平台映射列表 */
  async function loadMappings(): Promise<void> {
    mappingLoading.value = true
    try {
      mappings.value = await listOrgMappings(mappingPlatformFilter.value)
    } catch (error) {
      showError(error, '加载平台映射失败')
    } finally {
      mappingLoading.value = false
    }
  }

  /** 历史过滤变化（重置页码） */
  function onHistoryFilterChange(): void {
    historyPage.value = 1
    loadHistories()
  }

  /** 历史分页变化 */
  function onHistoryPageChange(page: number, size: number): void {
    historyPage.value = page
    historySize.value = size
    loadHistories()
  }

  /** 任务过滤变化（重置页码） */
  function onTaskFilterChange(): void {
    taskPage.value = 1
    loadTasks()
  }

  /** 任务分页变化 */
  function onTaskPageChange(page: number, size: number): void {
    taskPage.value = page
    taskSize.value = size
    loadTasks()
  }

  /** 触发组织同步 */
  async function handleTriggerSync(): Promise<void> {
    syncing.value = true
    try {
      const result = await triggerOrgSync({ ...syncForm })
      if (result.success) {
        ElMessage.success(result.message || `同步任务已提交（任务ID ${result.taskId ?? '-'}）`)
      } else {
        ElMessage.warning(result.message || '同步任务提交未成功')
      }
      taskPage.value = 1
      await Promise.all([loadTasks(), loadHistories()])
    } catch (error) {
      showError(error, '触发同步失败')
    } finally {
      syncing.value = false
    }
  }

  /** 同步向导：预检（确认必要配置是否就绪） */
  async function handleWizardPreflight(): Promise<void> {
    wizardLoading.value = true
    wizardPreview.value = null
    try {
      const result = await preflightOrgSync(wizardForm.platform)
      wizardReady.value = result.ready
      wizardMessage.value = result.ready
        ? '预检通过，可以执行同步'
        : `预检未通过，缺少：${result.missingItems.join('、') || '未知项'}`
    } catch (error) {
      wizardReady.value = false
      showError(error, '预检失败')
    } finally {
      wizardLoading.value = false
    }
  }

  /** 同步向导：预览（估算变更规模，不落库） */
  async function handleWizardPreview(): Promise<void> {
    wizardLoading.value = true
    try {
      wizardPreview.value = await previewOrgSync(wizardForm.platform, wizardForm.syncType)
    } catch (error) {
      showError(error, '预览失败')
    } finally {
      wizardLoading.value = false
    }
  }

  /** 同步向导：执行（创建同步任务） */
  async function handleWizardExecute(): Promise<void> {
    wizardLoading.value = true
    try {
      const result = await executeOrgSync({ ...wizardForm, fullSync: false })
      if (result.success) {
        ElMessage.success(result.message || `同步任务已提交（任务ID ${result.taskId ?? '-'}）`)
      } else {
        ElMessage.warning(result.message || '同步任务提交未成功')
      }
      taskPage.value = 1
      await Promise.all([loadTasks(), loadHistories()])
    } catch (error) {
      showError(error, '执行同步失败')
    } finally {
      wizardLoading.value = false
    }
  }

  /** 重试失败的同步任务（向导创建的任务） */
  async function handleWizardRetry(row: OrgSyncTask): Promise<void> {
    try {
      const result = await retryWizardSyncTask(row.id)
      if (result.success) {
        ElMessage.success('重试已提交')
      } else {
        ElMessage.warning(result.message || '重试提交未成功')
      }
      await loadTasks()
    } catch (error) {
      showError(error, '重试失败')
    }
  }

  /** Tab 切换时按需加载 */
  function handleTabChange(tab: string | number): void {
    if (tab === 'history' && syncHistories.value.length === 0) loadHistories()
    if (tab === 'sync' && syncTasks.value.length === 0) {
      loadTasks()
      loadMappings()
    }
  }

  return {
    historyLoading,
    syncHistories,
    historyPage,
    historySize,
    historyTotal,
    historySourceFilter,
    historyStatusFilter,
    syncing,
    syncForm,
    wizardLoading,
    wizardForm,
    wizardReady,
    wizardMessage,
    wizardPreview,
    taskLoading,
    syncTasks,
    taskPage,
    taskSize,
    taskTotal,
    taskPlatformFilter,
    mappingLoading,
    mappings,
    mappingPlatformFilter,
    loadHistories,
    loadTasks,
    loadMappings,
    onHistoryFilterChange,
    onHistoryPageChange,
    onTaskFilterChange,
    onTaskPageChange,
    handleTriggerSync,
    handleWizardPreflight,
    handleWizardPreview,
    handleWizardExecute,
    handleWizardRetry,
    handleTabChange,
  }
}
