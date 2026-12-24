/**
 * 认证配置-权限码管理 composable
 * ------------------------------------------------------------------
 * 管理权限码分页查询、权限扫描同步与 CRUD 弹窗状态。
 */
import { ref, reactive } from 'vue'
import { ElMessageBox } from 'element-plus/es/components/message-box/index.mjs'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import type { FormInstance, FormRules } from 'element-plus'
import {
  listPermissions,
  createPermission,
  updatePermission,
  deletePermission,
  syncPermissions,
  type Permission,
} from '@/api/auth-config'
import type { PageQuery } from '@/types'
import { showError } from '@/utils/request'

/** 权限码状态与动作 */
export function useAuthPermissions() {
  // ==================== 权限码管理 ====================
  // 权限列表加载状态
  const permissionLoading = ref(false)
  const permissions = ref<Permission[]>([])
  // 权限查询条件
  const permissionQuery = reactive<PageQuery & { type?: number }>({
    page: 1,
    size: 10,
  })
  const permissionTotal = ref(0)
  const permissionDialogVisible = ref(false)
  const permissionFormRef = ref<FormInstance>()
  // 权限表单数据
  const permissionForm = reactive<Partial<Permission>>({
    code: '',
    name: '',
    description: '',

    type: 2,
    status: 1,
  })

  const permissionRules: FormRules = {
    code: [{ required: true, message: '请输入权限码', trigger: 'blur' }],
    name: [{ required: true, message: '请输入权限名称', trigger: 'blur' }],

    type: [{ required: true, message: '请选择类型', trigger: 'change' }],
  }

  /** 按筛选条件分页加载权限码列表 */
  async function loadPermissions() {
    permissionLoading.value = true
    try {
      const result = await listPermissions(permissionQuery)
      permissions.value = result.list || []
      permissionTotal.value = result.total
    } catch (error) {
      showError(error, '加载权限失败')
    } finally {
      permissionLoading.value = false
    }
  }

  /** 清空类型筛选并重新加载权限列表 */
  function resetPermissionQuery() {
    permissionQuery.type = undefined
    loadPermissions()
  }

  /** 触发后端权限扫描，提示新增/废弃权限数量（后端不执行增删）并刷新列表 */
  async function handleSyncPermissions() {
    try {
      const result = await syncPermissions()
      ElMessage.success(
        `扫描完成：发现 ${result.addedPermissions.length} 个新增权限、${result.removedPermissions.length} 个废弃权限（未执行增删）`,
      )
      await loadPermissions()
    } catch (error) {
      showError(error, '同步失败')
    }
  }

  /** 重置表单（默认按钮类型 type=2）并打开权限新增弹窗 */
  function handleAddPermission() {
    Object.assign(permissionForm, {
      id: undefined,
      code: '',
      name: '',
      description: '',

      type: 2,
      status: 1,
    })
    permissionDialogVisible.value = true
  }

  /** 回填所选权限并打开编辑弹窗 */
  function handleEditPermission(row: Permission) {
    Object.assign(permissionForm, row)
    permissionDialogVisible.value = true
  }

  /** 校验并提交权限表单（按有无 id 区分创建/更新），成功后刷新列表 */
  async function submitPermission() {
    if (!permissionFormRef.value) return
    await permissionFormRef.value.validate()
    try {
      if (permissionForm.id) {
        await updatePermission(permissionForm.id, permissionForm as Permission)
        ElMessage.success('更新成功')
      } else {
        await createPermission(permissionForm as Permission)
        ElMessage.success('创建成功')
      }
      permissionDialogVisible.value = false
      await loadPermissions()
    } catch (error) {
      showError(error, '操作失败')
    }
  }

  /** 确认后删除权限并刷新列表 */
  async function handleDeletePermission(row: Permission) {
    if (!row.id) return
    await ElMessageBox.confirm('确认删除该权限?', '提示', { type: 'warning' })
    try {
      await deletePermission(row.id)
      ElMessage.success('删除成功')
      await loadPermissions()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  return {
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
  }
}
