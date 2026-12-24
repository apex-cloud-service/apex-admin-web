<!--
  认证配置页面
  ------------------------------------------------------------------
  功能：JWT 配置（密钥轮换与连接测试）、OAuth2 客户端迁移提示、权限码管理与
  同步、在线用户/会话管理（强制与批量下线）、会话配置、安全策略、
  登录尝试记录查询（无解锁账号能力）

  权限要求（与 v-permission 实际值一致）：
    - system:auth:config:jwt:edit - 更新/测试 JWT 配置
    - system:auth:config:permission:sync - 权限码同步
    - system:auth:permission:create / :edit / :delete - 权限码管理
    - staff:session:revoke - 强制/批量下线
    - system:auth:config:session:edit - 更新会话配置
    - system:auth:config:security:edit - 更新安全策略
-->
<template>
  <div class="auth-config-container">
    <el-tabs v-model="activeTab" type="card">
      <el-tab-pane label="JWT配置" name="jwt">
        <el-card>
          <template #header>
            <span>JWT Token 配置</span>
          </template>
          <el-form :model="jwtConfig" :rules="jwtRules" ref="jwtFormRef" label-width="180px" v-loading="jwtLoading">
            <el-alert
              title="保存 JWT 配置需要填写新密钥，会影响现有令牌。当前密钥不会回显。"
              type="warning"
              :closable="false"
            />
            <el-form-item label="密钥" prop="secret">
              <el-input v-model="jwtConfig.secret" type="password" show-password placeholder="保存时必须填写新密钥" />
            </el-form-item>
            <el-form-item label="访问令牌过期时间(秒)" prop="accessTokenExpiration">
              <el-input-number v-model="jwtConfig.accessTokenExpiration" :min="60" :max="86400" />
              <span class="form-tip">{{ formatDuration(jwtConfig.accessTokenExpiration) }}</span>
            </el-form-item>
            <el-form-item label="刷新令牌过期时间(秒)" prop="refreshTokenExpiration">
              <el-input-number v-model="jwtConfig.refreshTokenExpiration" :min="3600" :max="2592000" />
              <span class="form-tip">{{ formatDuration(jwtConfig.refreshTokenExpiration) }}</span>
            </el-form-item>
            <el-form-item label="发行者" prop="issuer">
              <el-input v-model="jwtConfig.issuer" placeholder="请输入发行者" />
            </el-form-item>
            <el-form-item label="受众" prop="audience">
              <el-input v-model="jwtConfig.audience" placeholder="请输入受众" />
            </el-form-item>
            <el-form-item label="刷新窗口(秒)" prop="refreshWindowSeconds">
              <el-input-number v-model="jwtConfig.refreshWindowSeconds" :min="0" />
            </el-form-item>
            <el-form-item label="刷新令牌轮换">
              <el-switch v-model="jwtConfig.enableRefreshTokenRotation" />
            </el-form-item>
            <el-form-item label="校验发行者">
              <el-switch v-model="jwtConfig.validateIssuer" />
            </el-form-item>
            <el-form-item label="校验受众">
              <el-switch v-model="jwtConfig.validateAudience" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveJwtConfig" v-permission="PERMISSIONS.system.auth_config_jwt_edit">
                保存配置
              </el-button>
              <el-button
                type="success"
                @click="jwtTestVisible = true"
                v-permission="PERMISSIONS.system.auth_config_jwt_edit"
              >
                测试配置
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="OAuth2配置" name="oauth2">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>OAuth2 客户端配置（已迁移）</span>
            </div>
          </template>
          <el-alert
            type="info"
            :closable="false"
            title="OAuth2 客户端已统一由认证中心管理"
            description="system 库的 oauth2_* 历史表已退役（V92），本页签不再读写。请前往「平台治理 - 开放应用」维护第三方应用；授权服务器端点由认证中心 /oauth2/** 提供。"
          />
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="权限码管理" name="permissions">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>权限码管理</span>
              <div>
                <el-button
                  type="success"
                  @click="handleSyncPermissions"
                  v-permission="PERMISSIONS.system.auth_config_permission_sync"
                >
                  <el-icon><Refresh /></el-icon>
                  同步权限
                </el-button>
                <el-button
                  type="primary"
                  @click="handleAddPermission"
                  v-permission="PERMISSIONS.system.auth_permission_create"
                >
                  <el-icon><Plus /></el-icon>
                  新增权限
                </el-button>
              </div>
            </div>
          </template>
          <div class="filter-toolbar">
            <el-form :inline="true">
              <el-form-item label="类型">
                <el-select v-model="permissionQuery.type" placeholder="请选择类型" clearable>
                  <el-option label="菜单" :value="1" />
                  <el-option label="按钮" :value="2" />
                  <el-option label="API" :value="3" />
                </el-select>
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="loadPermissions">查询</el-button>
                <el-button @click="resetPermissionQuery">重置</el-button>
              </el-form-item>
            </el-form>
          </div>
          <el-table :data="permissions" border stripe v-loading="permissionLoading">
            <el-table-column prop="code" label="权限码" min-width="200" />
            <el-table-column prop="name" label="权限名称" width="150" />
            <el-table-column prop="type" label="类型" width="100">
              <template #default="{ row }">
                <el-tag v-if="row.type === 1" type="primary">菜单</el-tag>
                <el-tag v-else-if="row.type === 2">按钮</el-tag>
                <el-tag v-else-if="row.type === 3" type="success">API</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 1 ? 'success' : 'info'">
                  {{ row.status === 1 ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="250" fixed="right">
              <template #default="{ row }">
                <el-button
                  link
                  type="primary"
                  @click="handleEditPermission(row)"
                  v-permission="PERMISSIONS.system.auth_permission_edit"
                >
                  编辑
                </el-button>
                <el-button
                  link
                  type="danger"
                  @click="handleDeletePermission(row)"
                  v-permission="PERMISSIONS.system.auth_permission_delete"
                >
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-pagination
            v-model:current-page="permissionQuery.page"
            v-model:page-size="permissionQuery.size"
            :total="permissionTotal"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="loadPermissions"
            @current-change="loadPermissions"
          />
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="在线用户" name="online">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>在线用户列表</span>
              <el-button
                type="danger"
                @click="handleBatchLogout"
                :disabled="selectedSessions.length === 0"
                v-permission="PERMISSIONS.staff.session_revoke"
              >
                <el-icon><SwitchButton /></el-icon>
                批量强制下线
              </el-button>
            </div>
          </template>
          <el-table
            :data="onlineUsers"
            border
            stripe
            v-loading="onlineLoading"
            @selection-change="handleSelectionChange"
          >
            <el-table-column type="selection" width="55" />
            <el-table-column prop="username" label="用户名" width="120" />
            <el-table-column prop="nickName" label="昵称" width="120" />
            <el-table-column prop="lastLoginIp" label="IP地址" width="140" />
            <el-table-column prop="lastHeartbeatTime" label="最后访问" width="180" />
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <el-button
                  link
                  type="danger"
                  @click="handleForceLogout(row)"
                  v-permission="PERMISSIONS.staff.session_revoke"
                >
                  强制下线
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-pagination
            v-model:current-page="onlineQuery.page"
            v-model:page-size="onlineQuery.size"
            :total="onlineTotal"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="loadOnlineUsers"
            @current-change="loadOnlineUsers"
          />
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="会话配置" name="session">
        <el-card>
          <template #header>
            <span>会话管理配置</span>
          </template>
          <el-form
            :model="sessionConfig"
            :rules="sessionRules"
            ref="sessionFormRef"
            label-width="180px"
            v-loading="sessionLoading"
          >
            <el-form-item label="最大并发会话数" prop="maxConcurrentSessions">
              <el-input-number v-model="sessionConfig.maxConcurrentSessions" :min="1" :max="10" />
              <span class="form-tip">单个用户允许同时在线的最大会话数</span>
            </el-form-item>
            <el-form-item label="会话超时时间(秒)" prop="sessionTimeout">
              <el-input-number v-model="sessionConfig.sessionTimeout" :min="300" :max="86400" />
              <span class="form-tip">{{ formatDuration(sessionConfig.sessionTimeout) }}</span>
            </el-form-item>
            <el-form-item label="达到会话上限时拒绝新登录">
              <el-switch v-model="sessionConfig.preventLogin" />
              <span class="form-tip">关闭时踢出旧会话</span>
            </el-form-item>
            <el-form-item label="会话固定攻击防护">
              <el-switch v-model="sessionConfig.enableSessionFixationProtection" />
            </el-form-item>
            <el-form-item label="启用记住我">
              <el-switch v-model="sessionConfig.enableRememberMe" />
            </el-form-item>
            <el-form-item label="记住我时长(秒)" prop="rememberMeDuration">
              <el-input-number v-model="sessionConfig.rememberMeDuration" :min="86400" />
            </el-form-item>
            <el-form-item label="会话活动跟踪">
              <el-switch v-model="sessionConfig.enableActivityTracking" />
            </el-form-item>
            <el-form-item label="清理间隔(秒)" prop="cleanupInterval">
              <el-input-number v-model="sessionConfig.cleanupInterval" :min="60" />
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                @click="saveSessionConfig"
                v-permission="PERMISSIONS.system.auth_config_session_edit"
              >
                保存配置
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="安全策略" name="security">
        <el-card>
          <template #header>
            <span>安全策略配置</span>
          </template>
          <el-form
            :model="securityPolicy"
            :rules="securityRules"
            ref="securityFormRef"
            label-width="200px"
            v-loading="securityLoading"
          >
            <el-divider content-position="left">登录安全</el-divider>
            <el-form-item label="最大登录尝试次数" prop="loginFailureLockThreshold">
              <el-input-number v-model="securityPolicy.loginFailureLockThreshold" :min="3" :max="10" />
            </el-form-item>
            <el-form-item label="锁定时长(秒)" prop="accountLockDuration">
              <el-input-number v-model="securityPolicy.accountLockDuration" :min="60" />
            </el-form-item>

            <el-divider content-position="left">密码策略</el-divider>
            <el-form-item label="密码最小长度" prop="passwordMinLength">
              <el-input-number v-model="securityPolicy.passwordMinLength" :min="6" :max="32" />
            </el-form-item>
            <el-form-item label="要求大写字母" prop="passwordRequireUppercase">
              <el-switch v-model="securityPolicy.passwordRequireUppercase" />
            </el-form-item>
            <el-form-item label="要求小写字母" prop="passwordRequireLowercase">
              <el-switch v-model="securityPolicy.passwordRequireLowercase" />
            </el-form-item>
            <el-form-item label="要求数字" prop="passwordRequireDigit">
              <el-switch v-model="securityPolicy.passwordRequireDigit" />
            </el-form-item>
            <el-form-item label="要求特殊字符" prop="passwordRequireSpecialChar">
              <el-switch v-model="securityPolicy.passwordRequireSpecialChar" />
            </el-form-item>
            <el-form-item label="密码过期天数" prop="passwordExpirationDays">
              <el-input-number v-model="securityPolicy.passwordExpirationDays" :min="0" :max="365" />
              <span class="form-tip">设为0表示永不过期</span>
            </el-form-item>

            <el-form-item label="密码历史数量" prop="passwordHistoryLimit">
              <el-input-number v-model="securityPolicy.passwordHistoryLimit" :min="0" />
            </el-form-item>
            <el-form-item label="启用验证码">
              <el-switch v-model="securityPolicy.enableCaptcha" />
            </el-form-item>
            <el-form-item label="验证码触发次数" prop="captchaThreshold">
              <el-input-number v-model="securityPolicy.captchaThreshold" :min="0" />
            </el-form-item>
            <el-divider content-position="left">访问控制</el-divider>
            <el-form-item label="启用IP白名单" prop="enableIpWhitelist">
              <el-switch v-model="securityPolicy.enableIpWhitelist" />
            </el-form-item>
            <el-form-item label="IP白名单" prop="ipWhitelist" v-if="securityPolicy.enableIpWhitelist">
              <el-input v-model="securityPolicy.ipWhitelist" placeholder="请输入IP地址或CIDR，使用英文逗号分隔" />
              <span class="form-tip">多个IP地址或CIDR段以英文逗号分隔</span>
            </el-form-item>

            <el-divider content-position="left">多因素认证</el-divider>
            <el-form-item label="启用双因素认证" prop="enableTwoFactorAuth">
              <el-switch v-model="securityPolicy.enableTwoFactorAuth" />
            </el-form-item>

            <el-form-item>
              <el-button
                type="primary"
                @click="saveSecurityPolicy"
                v-permission="PERMISSIONS.system.auth_config_security_edit"
              >
                保存配置
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="登录日志" name="login-attempts">
        <el-card>
          <template #header>
            <span>登录尝试记录</span>
          </template>
          <div class="filter-toolbar">
            <el-form :inline="true">
              <el-form-item label="用户名">
                <el-input v-model="attemptQuery.username" placeholder="请输入用户名" clearable />
              </el-form-item>
              <el-form-item label="状态">
                <el-select v-model="attemptQuery.status" placeholder="请选择" clearable>
                  <el-option label="成功" :value="0" />
                  <el-option label="失败" :value="1" />
                </el-select>
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="loadLoginAttempts">查询</el-button>
                <el-button @click="resetAttemptQuery">重置</el-button>
              </el-form-item>
            </el-form>
          </div>
          <el-table :data="loginAttempts" border stripe v-loading="attemptLoading">
            <el-table-column prop="username" label="用户名" width="150" />
            <el-table-column prop="ip" label="IP地址" width="150" />
            <el-table-column prop="loginTime" label="尝试时间" width="180" />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 0 ? 'success' : 'danger'">
                  {{ row.status === 0 ? '成功' : '失败' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="message" label="失败原因" min-width="200" show-overflow-tooltip />
          </el-table>
          <el-pagination
            v-model:current-page="attemptQuery.page"
            v-model:page-size="attemptQuery.size"
            :total="attemptTotal"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="loadLoginAttempts"
            @current-change="loadLoginAttempts"
          />
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="permissionDialogVisible" :title="permissionForm.id ? '编辑权限' : '新增权限'" width="600px">
      <el-form :model="permissionForm" :rules="permissionRules" ref="permissionFormRef" label-width="100px">
        <el-form-item label="权限码" prop="code">
          <el-input v-model="permissionForm.code" placeholder="如: system:user:create" />
        </el-form-item>
        <el-form-item label="权限名称" prop="name">
          <el-input v-model="permissionForm.name" placeholder="请输入权限名称" />
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-select v-model="permissionForm.type" placeholder="请选择类型">
            <el-option label="菜单" :value="1" />
            <el-option label="按钮" :value="2" />
            <el-option label="API" :value="3" />
          </el-select>
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="permissionForm.description" type="textarea" :rows="3" placeholder="请输入描述" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="permissionForm.status">
            <el-radio :label="1">启用</el-radio>
            <el-radio :label="0">停用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="permissionDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitPermission">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="jwtTestVisible" title="测试 JWT 配置" width="760px">
      <el-alert
        title="按当前已保存的 JWT 配置生成测试令牌并验证，用于确认配置正确性"
        type="info"
        :closable="false"
        style="margin-bottom: 16px"
      />
      <el-form inline>
        <el-form-item label="测试令牌有效期(秒)">
          <el-input-number v-model="jwtTestExpiresIn" :min="60" :max="3600" />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            :loading="jwtTestLoading"
            @click="handleJwtTest"
            v-permission="PERMISSIONS.system.auth_config_jwt_edit"
          >
            执行测试
          </el-button>
        </el-form-item>
      </el-form>
      <template v-if="jwtTestResult">
        <el-descriptions title="测试结果" :column="2" border size="small">
          <el-descriptions-item label="校验通过">
            <el-tag :type="jwtTestResult.isValid ? 'success' : 'danger'">
              {{ jwtTestResult.isValid ? '通过' : '未通过' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="发行者">{{ jwtTestResult.issuer || '-' }}</el-descriptions-item>
          <el-descriptions-item label="签发时间">{{ jwtTestResult.issuedAt || '-' }}</el-descriptions-item>
          <el-descriptions-item label="过期时间">{{ jwtTestResult.expiresAt || '-' }}</el-descriptions-item>
        </el-descriptions>
        <el-form-item label="测试令牌" style="margin-top: 16px">
          <el-input :model-value="jwtTestResult.token" type="textarea" :rows="4" readonly />
        </el-form-item>
        <el-form-item label="解码载荷">
          <el-input
            :model-value="jwtTestResult.decoded ? JSON.stringify(jwtTestResult.decoded, null, 2) : ''"
            type="textarea"
            :rows="4"
            readonly
          />
        </el-form-item>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { PERMISSIONS } from '@/constants/permissions'
import { ref, onMounted } from 'vue'
import { Plus, Refresh, SwitchButton } from '@element-plus/icons-vue'
import { useAuthJwtConfig } from './useAuthJwtConfig'
import { useAuthPermissions } from './useAuthPermissions'
import { useAuthOnlineSessions } from './useAuthOnlineSessions'
import { useAuthSecurityPolicy } from './useAuthSecurityPolicy'

// 当前激活的标签页
const activeTab = ref('jwt')

const {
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
} = useAuthJwtConfig()

const {
  permissionLoading,
  permissions,
  permissionQuery,
  permissionTotal,
  permissionDialogVisible,
  permissionFormRef,
  permissionForm,
  permissionRules,
  loadPermissions,
  resetPermissionQuery,
  handleSyncPermissions,
  handleAddPermission,
  handleEditPermission,
  submitPermission,
  handleDeletePermission,
} = useAuthPermissions()

const {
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
} = useAuthOnlineSessions()

const {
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
} = useAuthSecurityPolicy()

/**
 * 格式化时长显示
 * @param seconds 秒数
 * @returns 格式化后的时长字符串
 */
function formatDuration(seconds: number | undefined): string {
  if (!seconds) return '0秒'
  if (seconds < 60) return `${seconds}秒`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}分钟`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}小时`
  return `${Math.floor(seconds / 86400)}天`
}

onMounted(() => {
  loadJwtConfig()
  loadPermissions()
  loadOnlineUsers()
  loadSessionConfig()
  loadSecurityPolicy()
  loadLoginAttempts()
})
</script>

<style scoped lang="scss">
.auth-config-container {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-toolbar {
  margin-bottom: 16px;
}

.form-tip {
  margin-left: 10px;
  color: #999;
  font-size: 12px;
}
</style>
