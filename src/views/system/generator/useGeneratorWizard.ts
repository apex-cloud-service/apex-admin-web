/**
 * 代码生成器-生成向导与异步任务 composable
 * ------------------------------------------------------------------
 * 负责模板目录加载、预检/预览/提交异步任务，以及任务进度轮询、
 * 取消与产物下载；页面卸载时停止轮询定时器。
 */
import { ref, watch, onBeforeUnmount, type Ref } from 'vue'
import { ElMessageBox } from 'element-plus/es/components/message-box/index.mjs'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import {
  listGenTemplates,
  preflightGenerate,
  previewGenerate,
  submitGenTask,
  getGenTaskProgress,
  cancelGenTask,
  listGenTaskArtifacts,
  downloadGenArtifact,
  type GenTemplateCatalogItem,
  type GenPreflightResult,
  type GenPreviewResult,
  type GenTaskProgress,
  type GenArtifact,
} from '@/api/generator'
import { showError } from '@/utils/request'

/**
 * 创建生成向导与异步任务状态及动作。
 *
 * @param activeTab 当前激活页签的响应式引用，切到 wizard 时按需加载模板目录
 * @returns 向导与任务进度相关的响应式状态与动作方法
 */
export function useGeneratorWizard(activeTab: Ref<string>) {
  // ------------------------------------------------------------------ 生成向导与异步任务

  /** 向导选中的生成配置 */
  const wizardConfigId = ref<number>()
  /** 预检结果 */
  const wizardPreflight = ref<GenPreflightResult | null>(null)
  /** 预检加载中 */
  const wizardPreflightLoading = ref(false)
  /** 预览结果（携带预览令牌） */
  const wizardPreview = ref<GenPreviewResult | null>(null)
  /** 预览加载中 */
  const wizardPreviewLoading = ref(false)
  /** 是否覆盖同任务目录内已有产物 */
  const wizardOverwrite = ref(false)
  /** 提交任务加载中 */
  const wizardSubmitting = ref(false)
  /** 模板目录 */
  const templates = ref<GenTemplateCatalogItem[]>([])
  /** 向导折叠面板展开项 */
  const wizardCollapse = ref<string[]>([])

  /** 任务进度对话框可见性 */
  const taskDialogVisible = ref(false)
  /** 当前查看的任务进度 */
  const taskProgress = ref<GenTaskProgress | null>(null)
  /** 是否正在轮询进度 */
  const taskPolling = ref(false)
  /** 取消任务加载中 */
  const taskCancelLoading = ref(false)
  /** 任务产物列表 */
  const taskArtifacts = ref<GenArtifact[]>([])
  /** 进度轮询定时器 */
  let pollTimer: ReturnType<typeof setInterval> | undefined

  /** 任务状态 → 标签样式 */
  const taskStatusTagMap: Record<string, string> = {
    PENDING: 'info',
    RUNNING: 'primary',
    COMPLETED: 'success',
    FAILED: 'danger',
    CANCELED: 'warning',
  }

  // 切到向导页签时按需加载模板目录
  watch(activeTab, (tab) => {
    if (tab === 'wizard' && templates.value.length === 0) {
      loadTemplates()
    }
  })

  /**
   * 加载模板目录（内置模板只读共享）
   */
  async function loadTemplates() {
    try {
      templates.value = await listGenTemplates()
    } catch (error) {
      showError(error, '加载模板目录失败')
    }
  }

  /**
   * 执行结构预检：校验配置、数据源、模板与表可达性
   */
  async function handleWizardPreflight() {
    if (!wizardConfigId.value) {
      ElMessage.warning('请先选择生成配置')
      return
    }
    wizardPreflightLoading.value = true
    try {
      wizardPreflight.value = await preflightGenerate(wizardConfigId.value)
    } catch (error) {
      showError(error, '预检失败')
    } finally {
      wizardPreflightLoading.value = false
    }
  }

  /**
   * 执行纯渲染预览：不写盘，返回绑定输入摘要的预览令牌
   */
  async function handleWizardPreview() {
    if (!wizardConfigId.value) {
      ElMessage.warning('请先选择生成配置')
      return
    }
    wizardPreviewLoading.value = true
    try {
      wizardPreview.value = await previewGenerate(wizardConfigId.value)
      if (!wizardCollapse.value.includes('preview')) {
        wizardCollapse.value.push('preview')
      }
    } catch (error) {
      showError(error, '预览失败')
    } finally {
      wizardPreviewLoading.value = false
    }
  }

  /**
   * 提交异步生成任务：须先预览取得令牌，任务受理后打开进度对话框
   */
  async function handleWizardSubmit() {
    if (!wizardConfigId.value || !wizardPreview.value?.previewToken) {
      ElMessage.warning('请先预览取得预览令牌')
      return
    }
    wizardSubmitting.value = true
    try {
      const result = await submitGenTask({
        configId: wizardConfigId.value,
        previewToken: wizardPreview.value.previewToken,
        overwrite: wizardOverwrite.value,
      })
      ElMessage.success(`任务已受理：${result.taskId}`)
      openTaskDialog(result.taskId)
    } catch (error) {
      showError(error, '提交任务失败')
    } finally {
      wizardSubmitting.value = false
    }
  }

  /**
   * 打开任务进度对话框并开始轮询
   * @param taskId 任务 ID
   */
  function openTaskDialog(taskId: number) {
    taskDialogVisible.value = true
    taskArtifacts.value = []
    taskProgress.value = null
    startPolling(taskId)
  }

  /**
   * 立即查询并每 2 秒轮询任务进度；非 PENDING/RUNNING 时停止并加载产物，
   * 查询失败时停止并提示，不自动重试。关闭任务弹窗不会停止轮询；
   * 页面卸载清除定时器，不取消已发出的请求。
   * @param taskId 任务 ID
   */
  function startPolling(taskId: number) {
    stopPolling()
    taskPolling.value = true
    const poll = async () => {
      try {
        const progress = await getGenTaskProgress(taskId)
        taskProgress.value = progress
        if (!['PENDING', 'RUNNING'].includes(progress.status)) {
          stopPolling()
          await loadTaskArtifacts(taskId)
        }
      } catch (error) {
        stopPolling()
        showError(error, '查询任务进度失败')
      }
    }
    void poll()
    pollTimer = setInterval(poll, 2000)
  }

  /**
   * 停止进度轮询
   */
  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = undefined
    }
    taskPolling.value = false
  }

  /**
   * 加载任务产物清单（用于按产物 ID 下载）
   * @param taskId 任务 ID
   */
  async function loadTaskArtifacts(taskId: number) {
    try {
      taskArtifacts.value = await listGenTaskArtifacts(taskId)
    } catch (error) {
      showError(error, '加载任务产物失败')
    }
  }

  /**
   * 取消当前任务（PENDING 直接取消，RUNNING 在下一项推进时停止）
   */
  async function handleTaskCancel() {
    if (!taskProgress.value) return
    await ElMessageBox.confirm('确认取消该任务?', '提示', { type: 'warning' })
    taskCancelLoading.value = true
    try {
      await cancelGenTask(taskProgress.value.id)
      ElMessage.success('取消请求已提交')
    } catch (error) {
      showError(error, '取消失败')
    } finally {
      taskCancelLoading.value = false
    }
  }

  /**
   * 下载产物文件（触发浏览器保存）
   * @param row 目标产物行
   */
  async function handleDownloadArtifact(row: GenArtifact) {
    try {
      const blob = await downloadGenArtifact(row.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = row.fileName || `artifact-${row.id}`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      showError(error, '下载产物失败')
    }
  }

  // 离开页面前停止轮询，避免定时器泄漏
  onBeforeUnmount(() => {
    stopPolling()
  })

  return {
    wizardConfigId,
    wizardPreflight,
    wizardPreflightLoading,
    wizardPreview,
    wizardPreviewLoading,
    wizardOverwrite,
    wizardSubmitting,
    templates,
    wizardCollapse,
    taskDialogVisible,
    taskProgress,
    taskPolling,
    taskCancelLoading,
    taskArtifacts,
    taskStatusTagMap,
    loadTemplates,
    handleWizardPreflight,
    handleWizardPreview,
    handleWizardSubmit,
    openTaskDialog,
    startPolling,
    stopPolling,
    loadTaskArtifacts,
    handleTaskCancel,
    handleDownloadArtifact,
  }
}
