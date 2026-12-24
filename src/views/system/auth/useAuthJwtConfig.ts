/**
 * 认证配置-JWT 配置 composable
 * ------------------------------------------------------------------
 * 管理 JWT 配置加载/保存与测试 Token 弹窗状态。
 */
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import type { FormInstance, FormRules } from 'element-plus'
import { getJwtConfig, updateJwtConfig, testJwtConfig, type JwtConfig, type JwtTestResult } from '@/api/auth-config'
import { showError } from '@/utils/request'

/** JWT 配置状态与动作 */
export function useAuthJwtConfig() {
  // ==================== JWT配置 ====================
  // JWT配置加载状态
  const jwtLoading = ref(false)
  const jwtFormRef = ref<FormInstance>()
  // JWT配置数据
  const jwtConfig = reactive<Partial<JwtConfig>>({
    secret: '',
    accessTokenExpiration: 3600,
    refreshTokenExpiration: 604800,
    issuer: '',
    audience: '',
    refreshWindowSeconds: 300,
    enableRefreshTokenRotation: true,
    validateIssuer: false,
    validateAudience: false,
  })

  // JWT配置表单验证规则
  const jwtRules: FormRules = {
    secret: [
      { required: true, pattern: /^(?!\*+$).*\S.*$/, message: '请输入新的JWT密钥，不能使用脱敏值', trigger: 'blur' },
    ],
    accessTokenExpiration: [{ required: true, message: '请输入访问令牌过期时间', trigger: 'blur' }],
    refreshTokenExpiration: [{ required: true, message: '请输入刷新令牌过期时间', trigger: 'blur' }],
    refreshWindowSeconds: [{ required: true, message: '请输入刷新窗口', trigger: 'blur' }],
  }

  /**
   * 加载JWT配置
   */
  async function loadJwtConfig() {
    jwtLoading.value = true
    try {
      const config = await getJwtConfig()
      Object.assign(jwtConfig, config, { secret: '' })
    } catch (error) {
      showError(error, '加载JWT配置失败')
    } finally {
      jwtLoading.value = false
    }
  }

  /**
   * 保存JWT配置
   */
  async function saveJwtConfig() {
    if (!jwtFormRef.value) return
    await jwtFormRef.value.validate()
    try {
      await updateJwtConfig(jwtConfig as JwtConfig)
      jwtConfig.secret = ''
      ElMessage.success('保存成功')
    } catch (error) {
      showError(error, '保存失败')
    }
  }

  /** JWT 配置测试弹窗可见性 */
  const jwtTestVisible = ref(false)
  /** JWT 配置测试进行中 */
  const jwtTestLoading = ref(false)
  /** 测试 Token 有效期（秒） */
  const jwtTestExpiresIn = ref(300)
  /** 测试结果 */
  const jwtTestResult = ref<JwtTestResult | null>(null)

  /**
   * 测试 JWT 配置：按当前已保存配置生成并验证测试 Token
   */
  async function handleJwtTest() {
    jwtTestLoading.value = true
    try {
      jwtTestResult.value = await testJwtConfig({ expiresIn: jwtTestExpiresIn.value })
      ElMessage.success('JWT 配置测试完成')
    } catch (error) {
      showError(error, 'JWT 配置测试失败')
    } finally {
      jwtTestLoading.value = false
    }
  }

  return {
    jwtLoading,
    jwtFormRef,
    jwtConfig,
    jwtRules,
    loadJwtConfig,
    saveJwtConfig,
    jwtTestVisible,
    jwtTestLoading,
    jwtTestExpiresIn,
    jwtTestResult,
    handleJwtTest,
  }
}
