/**
 * 组织架构-部门管理 composable
 * ------------------------------------------------------------------
 * 维护部门分页列表、下拉选项与部门新增/编辑/删除对话框状态。
 */
import { computed, reactive, ref } from 'vue'
import { ElMessageBox } from 'element-plus/es/components/message-box/index.mjs'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import type { FormInstance, FormRules } from 'element-plus'
import { showError } from '@/utils/request'
import {
  createOrgDepartment,
  deleteOrgDepartment,
  listOrgDepartments,
  updateOrgDepartment,
  type OrgDepartmentPayload,
} from '@/api/office-platform'
import type { OrgDepartment } from '@/types'

/** 部门列表与部门表单状态及动作 */
export function useOrgDepartments() {
  // ==================== 部门 ====================
  const deptLoading = ref(false)
  const departments = ref<OrgDepartment[]>([])
  const deptPage = ref(1)
  const deptSize = ref(10)
  const deptTotal = ref(0)
  const deptStatusFilter = ref<string>()
  const deptOptions = ref<OrgDepartment[]>([])

  // ==================== 部门管理 ====================
  const deptFormRef = ref<FormInstance>()
  const deptSaving = ref(false)
  const deptDialog = reactive<{ visible: boolean; id?: number; form: OrgDepartmentPayload }>({
    visible: false,
    id: undefined,
    form: {
      deptCode: '',
      deptName: '',
      parentId: 0,
      sortOrder: 0,
      leaderName: undefined,
      phone: undefined,
      email: undefined,
      status: 'ACTIVE',
    },
  })
  /** 部门必填校验（后端 DTO 无校验注解，编码在租户内唯一） */
  const deptRules: FormRules = {
    deptCode: [{ required: true, message: '请输入部门编码', trigger: 'blur' }],
    deptName: [{ required: true, message: '请输入部门名称', trigger: 'blur' }],
  }

  /** 上级部门可选项（编辑时排除自身，避免自引用） */
  const parentOptions = computed(() => deptOptions.value.filter((dept) => dept.id !== deptDialog.id))

  /**
   * 按父部门推导 deptLevel/deptPath（后端照抄存储，不计算）。
   */
  function deriveDeptFields(): { deptLevel: number; deptPath: string } {
    const parent = deptOptions.value.find((dept) => dept.id === deptDialog.form.parentId)
    const code = deptDialog.form.deptCode
    if (parent) {
      const level = (parent.deptLevel ?? 1) + 1
      const path = parent.deptPath ? `${parent.deptPath}/${code}` : `${parent.deptCode}/${code}`
      return { deptLevel: level, deptPath: path }
    }
    return { deptLevel: 1, deptPath: code }
  }

  /** 打开部门对话框（无参为新增） */
  function openDeptDialog(row?: OrgDepartment): void {
    Object.assign(deptDialog.form, {
      deptCode: row?.deptCode ?? '',
      deptName: row?.deptName ?? '',
      parentId: row?.parentId ?? 0,
      sortOrder: row?.sortOrder ?? 0,
      leaderName: row?.leaderName,
      phone: row?.phone,
      email: row?.email,
      status: row?.status ?? 'ACTIVE',
    })
    deptDialog.id = row?.id
    deptDialog.visible = true
  }

  /** 提交部门新增/编辑 */
  async function submitDept(): Promise<void> {
    if (!deptFormRef.value) return
    await deptFormRef.value.validate()
    deptSaving.value = true
    try {
      const payload: OrgDepartmentPayload = {
        ...deptDialog.form,
        ...deriveDeptFields(),
      }
      if (deptDialog.id) {
        await updateOrgDepartment(deptDialog.id, payload)
        ElMessage.success('部门已更新')
      } else {
        await createOrgDepartment(payload)
        ElMessage.success('部门已创建')
      }
      deptDialog.visible = false
      await Promise.all([loadDepartments(), loadDeptOptions()])
    } catch (error) {
      showError(error, '保存部门失败')
    } finally {
      deptSaving.value = false
    }
  }

  /** 删除部门（后端无级联检查，提示用户关注子部门与员工） */
  async function handleDeleteDept(row: OrgDepartment): Promise<void> {
    try {
      await ElMessageBox.confirm(
        `确认删除部门「${row.deptName}」？删除不影响其子部门与员工，请自行处理归属。`,
        '提示',
        {
          type: 'warning',
        },
      )
    } catch {
      return
    }
    try {
      await deleteOrgDepartment(row.id)
      ElMessage.success('部门已删除')
      await Promise.all([loadDepartments(), loadDeptOptions()])
    } catch (error) {
      showError(error, '删除部门失败')
    }
  }

  /** 加载部门当前页 */
  async function loadDepartments(): Promise<void> {
    deptLoading.value = true
    try {
      const result = await listOrgDepartments({
        pageNum: deptPage.value,
        pageSize: deptSize.value,
        status: deptStatusFilter.value,
      })
      departments.value = result.list || []
      deptTotal.value = result.total
    } catch (error) {
      showError(error, '加载部门列表失败')
    } finally {
      deptLoading.value = false
    }
  }

  /** 加载部门下拉选项（员工过滤用，一次取 200 条） */
  async function loadDeptOptions(): Promise<void> {
    try {
      const result = await listOrgDepartments({ pageNum: 1, pageSize: 200 })
      deptOptions.value = result.list || []
    } catch {
      deptOptions.value = []
    }
  }

  /** 部门过滤变化（重置页码） */
  function onDeptFilterChange(): void {
    deptPage.value = 1
    loadDepartments()
  }

  /** 部门分页变化 */
  function onDeptPageChange(page: number, size: number): void {
    deptPage.value = page
    deptSize.value = size
    loadDepartments()
  }

  return {
    deptLoading,
    departments,
    deptPage,
    deptSize,
    deptTotal,
    deptStatusFilter,
    deptOptions,
    deptFormRef,
    deptSaving,
    deptDialog,
    deptRules,
    parentOptions,
    deriveDeptFields,
    openDeptDialog,
    submitDept,
    handleDeleteDept,
    loadDepartments,
    loadDeptOptions,
    onDeptFilterChange,
    onDeptPageChange,
  }
}
