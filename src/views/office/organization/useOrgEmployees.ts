/**
 * 组织架构-员工列表与详情 composable
 * ------------------------------------------------------------------
 * 维护员工分页列表、部门过滤与员工详情抽屉状态。
 */
import { ref, type Ref } from 'vue'
import { showError } from '@/utils/request'
import { getOrgEmployee, listOrgEmployees } from '@/api/office-platform'
import type { OrgDepartment, OrgEmployee } from '@/types'

/** 员工分页与详情状态及动作 */
export function useOrgEmployees(deptOptions: Ref<OrgDepartment[]>) {
  // ==================== 员工 ====================
  const employeeLoading = ref(false)
  const employees = ref<OrgEmployee[]>([])
  const employeePage = ref(1)
  const employeeSize = ref(10)
  const employeeTotal = ref(0)
  const employeeDeptId = ref<number>()
  const employeeDeptName = ref('')

  // ==================== 员工详情 ====================
  const employeeDetailVisible = ref(false)
  const employeeDetail = ref<OrgEmployee | null>(null)

  /** 打开员工详情抽屉（拉取详情接口，取全量字段） */
  async function showEmployeeDetail(row: OrgEmployee): Promise<void> {
    try {
      employeeDetail.value = await getOrgEmployee(row.id)
      employeeDetailVisible.value = true
    } catch (error) {
      showError(error, '加载员工详情失败')
    }
  }

  /** 加载员工当前页 */
  async function loadEmployees(): Promise<void> {
    employeeLoading.value = true
    try {
      const result = await listOrgEmployees({
        pageNum: employeePage.value,
        pageSize: employeeSize.value,
        deptId: employeeDeptId.value,
      })
      employees.value = result.list || []
      employeeTotal.value = result.total
    } catch (error) {
      showError(error, '加载员工列表失败')
    } finally {
      employeeLoading.value = false
    }
  }

  /** 员工过滤变化（重置页码） */
  function onEmployeeFilterChange(): void {
    employeeDeptName.value = deptOptions.value.find((dept) => dept.id === employeeDeptId.value)?.deptName || ''
    employeePage.value = 1
    loadEmployees()
  }

  /** 员工分页变化 */
  function onEmployeePageChange(page: number, size: number): void {
    employeePage.value = page
    employeeSize.value = size
    loadEmployees()
  }

  return {
    employeeLoading,
    employees,
    employeePage,
    employeeSize,
    employeeTotal,
    employeeDeptId,
    employeeDeptName,
    employeeDetailVisible,
    employeeDetail,
    showEmployeeDetail,
    loadEmployees,
    onEmployeeFilterChange,
    onEmployeePageChange,
  }
}
