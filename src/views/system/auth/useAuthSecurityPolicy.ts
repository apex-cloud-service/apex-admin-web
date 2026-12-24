/**
 * 认证配置-安全策略与登录尝试记录 composable
 * ------------------------------------------------------------------
 * 管理安全策略加载/保存与登录尝试记录分页查询。
 */
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import type { FormInstance, FormRules } from 'element-plus'
import {
  listLoginAttempts,
  getSecurityPolicy,
  updateSecurityPolicy,
  type LoginAttempt,
  type SecurityPolicy,
} from '@/api/auth-config'
import type { PageQuery } from '@/types'
import { showError } from '@/utils/request'

/** 安全策略与登录尝试记录状态与动作 */
export function useAuthSecurityPolicy() {
  const securityLoading = ref(false)
  const securityFormRef = ref<FormInstance>()
  const securityPolicy = reactive<Partial<SecurityPolicy>>({
    loginFailureLockThreshold: 5,
    accountLockDuration: 1800,
    passwordMinLength: 8,
    passwordRequireUppercase: true,
    passwordRequireLowercase: true,
    passwordRequireDigit: true,
    passwordRequireSpecialChar: false,
    passwordExpirationDays: 90,
    passwordHistoryLimit: 5,
    enableCaptcha: true,
    captchaThreshold: 3,
    enableIpWhitelist: false,
    ipWhitelist: '',
    enableTwoFactorAuth: false,
  })

  const securityRules: FormRules = {
    passwordHistoryLimit: [
      { required: true, type: 'number', min: 0, message: '请输入密码历史数量', trigger: 'change' },
    ],
    captchaThreshold: [{ required: true, type: 'number', min: 0, message: '请输入验证码触发次数', trigger: 'change' }],
    loginFailureLockThreshold: [{ required: true, message: '请输入最大登录尝试次数', trigger: 'blur' }],
    accountLockDuration: [{ required: true, message: '请输入锁定时长', trigger: 'blur' }],
    passwordMinLength: [{ required: true, message: '请输入密码最小长度', trigger: 'blur' }],
  }

  const attemptLoading = ref(false)
  const loginAttempts = ref<LoginAttempt[]>([])
  const attemptQuery = reactive<PageQuery & { username?: string; status?: number }>({
    page: 1,
    size: 10,
  })
  const attemptTotal = ref(0)

  /** 加载安全策略配置 */
  async function loadSecurityPolicy() {
    securityLoading.value = true
    try {
      const policy = await getSecurityPolicy()
      Object.assign(securityPolicy, policy)
    } catch (error) {
      showError(error, '加载安全策略失败')
    } finally {
      securityLoading.value = false
    }
  }

  /** 校验并保存安全策略配置 */
  async function saveSecurityPolicy() {
    if (!securityFormRef.value) return
    await securityFormRef.value.validate()
    try {
      await updateSecurityPolicy(securityPolicy as SecurityPolicy)
      ElMessage.success('保存成功')
    } catch (error) {
      showError(error, '保存失败')
    }
  }

  /** 按筛选条件分页加载登录尝试记录 */
  async function loadLoginAttempts() {
    attemptLoading.value = true
    try {
      const result = await listLoginAttempts(attemptQuery)
      loginAttempts.value = result.list || []
      attemptTotal.value = result.total
    } catch (error) {
      showError(error, '加载登录记录失败')
    } finally {
      attemptLoading.value = false
    }
  }

  /** 清空账号/状态筛选并重新加载登录记录 */
  function resetAttemptQuery() {
    attemptQuery.username = undefined
    attemptQuery.status = undefined
    loadLoginAttempts()
  }

  return {
    securityLoading,
    securityFormRef,
    securityPolicy,
    securityRules,
    attemptLoading,
    loginAttempts,
    attemptQuery,
    attemptTotal,
    loadSecurityPolicy,
    saveSecurityPolicy,
    loadLoginAttempts,
    resetAttemptQuery,
  }
}
