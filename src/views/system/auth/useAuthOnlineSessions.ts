/**
 * 认证配置-在线用户与会话配置 composable
 * ------------------------------------------------------------------
 * 管理在线用户列表/强制下线/批量下线，以及会话配置加载与保存。
 */
import { ref, reactive } from 'vue'
import { ElMessageBox } from 'element-plus/es/components/message-box/index.mjs'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import type { FormInstance, FormRules } from 'element-plus'
import {
  listOnlineUsers,
  forceLogout,
  batchForceLogout,
  getSessionConfig,
  updateSessionConfig,
  type AuthConfigSessionUser,
  type SessionConfig,
} from '@/api/auth-config'
import type { PageQuery } from '@/types'
import { showError } from '@/utils/request'

/** 在线用户与会话配置状态与动作 */
export function useAuthOnlineSessions() {
  const onlineLoading = ref(false)
  const onlineUsers = ref<AuthConfigSessionUser[]>([])
  const onlineQuery = reactive<PageQuery>({ page: 1, size: 10 })
  const onlineTotal = ref(0)
  const selectedSessions = ref<string[]>([])

  const sessionLoading = ref(false)
  const sessionFormRef = ref<FormInstance>()
  const sessionConfig = reactive<Partial<SessionConfig>>({
    maxConcurrentSessions: 5,
    sessionTimeout: 1800,
    preventLogin: false,
    enableSessionFixationProtection: true,
    enableRememberMe: false,
    rememberMeDuration: 86400,
    enableActivityTracking: true,
    cleanupInterval: 300,
  })

  const sessionRules: FormRules = {
    rememberMeDuration: [
      { required: true, type: 'number', min: 86400, message: '记住我时长至少86400秒', trigger: 'change' },
    ],
    cleanupInterval: [{ required: true, type: 'number', min: 60, message: '清理间隔至少60秒', trigger: 'change' }],
    maxConcurrentSessions: [{ required: true, message: '请输入最大并发会话数', trigger: 'blur' }],
    sessionTimeout: [{ required: true, message: '请输入会话超时时间', trigger: 'blur' }],
  }

  /** 按筛选条件分页加载在线用户列表 */
  async function loadOnlineUsers() {
    onlineLoading.value = true
    try {
      const result = await listOnlineUsers(onlineQuery)
      onlineUsers.value = result.list || []
      onlineTotal.value = result.total
    } catch (error) {
      showError(error, '加载在线用户失败')
    } finally {
      onlineLoading.value = false
    }
  }

  /** 记录勾选行的用户 ID，供按用户强退会话；不是 sessionId 会话唯一标识。 */
  function handleSelectionChange(val: AuthConfigSessionUser[]) {
    selectedSessions.value = val.map((v) => v.id)
  }

  /** 确认后强制单个用户下线并刷新列表 */
  async function handleForceLogout(row: AuthConfigSessionUser) {
    await ElMessageBox.confirm('确认强制该用户下线?', '提示', { type: 'warning' })
    try {
      await forceLogout(row.id)
      ElMessage.success('强制下线成功')
      await loadOnlineUsers()
    } catch (error) {
      showError(error, '强制下线失败')
    }
  }

  /** 确认后批量强制勾选用户下线并刷新列表 */
  async function handleBatchLogout() {
    await ElMessageBox.confirm(`确认强制选中的${selectedSessions.value.length}个用户下线?`, '提示', { type: 'warning' })
    try {
      await batchForceLogout(selectedSessions.value)
      ElMessage.success('批量强制下线成功')
      await loadOnlineUsers()
    } catch (error) {
      showError(error, '批量强制下线失败')
    }
  }

  /** 加载会话配置 */
  async function loadSessionConfig() {
    sessionLoading.value = true
    try {
      const config = await getSessionConfig()
      Object.assign(sessionConfig, config)
    } catch (error) {
      showError(error, '加载会话配置失败')
    } finally {
      sessionLoading.value = false
    }
  }

  /** 校验并保存会话配置 */
  async function saveSessionConfig() {
    if (!sessionFormRef.value) return
    await sessionFormRef.value.validate()
    try {
      await updateSessionConfig(sessionConfig as SessionConfig)
      ElMessage.success('保存成功')
    } catch (error) {
      showError(error, '保存失败')
    }
  }

  return {
    onlineLoading,
    onlineUsers,
    onlineQuery,
    onlineTotal,
    selectedSessions,
    sessionLoading,
    sessionFormRef,
    sessionConfig,
    sessionRules,
    loadOnlineUsers,
    handleSelectionChange,
    handleForceLogout,
    handleBatchLogout,
    loadSessionConfig,
    saveSessionConfig,
  }
}
