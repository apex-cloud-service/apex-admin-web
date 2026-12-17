/**
 * 领域类型：办公组织同步（/admin-api/v1/org、/api/v1/office/organization）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 办公组织同步（/admin-api/v1/org、/api/v1/office/organization） ==================== */

/** 同步部门（后端 DepartmentDTO） */
export interface OrgDepartment {
  id: number
  deptCode: string
  deptName: string
  parentId?: number
  deptPath?: string
  deptLevel?: number
  sortOrder?: number
  leaderId?: number
  leaderName?: string
  phone?: string
  email?: string
  status?: string
  syncSource?: string
  externalId?: string
}

/** 同步员工（后端 EmployeeDTO，userId 为关联的系统用户 ID） */
export interface OrgEmployee {
  id: number
  employeeCode: string
  employeeName: string
  deptId?: number
  deptName?: string
  position?: string
  jobTitle?: string
  mobile?: string
  email?: string
  gender?: string
  birthday?: string
  hireDate?: string
  status?: string
  userId?: number
  syncSource?: string
  externalId?: string
}

/** 组织同步历史（后端 SyncHistoryDTO，duration 单位秒） */
export interface OrgSyncHistory {
  id: number
  syncType: string
  syncSource: string
  syncStatus: string
  startTime?: string
  endTime?: string
  duration?: number
  deptCount?: number
  employeeCount?: number
  errorMessage?: string
}

/** 组织同步任务（后端 OfficeSyncTask 领域对象） */
export interface OrgSyncTask {
  id: number
  platform: string
  state: string
  cursor?: string
  failureMessage?: string
  version?: number
}

/** 平台组织映射（后端 OrganizationMappingResponse，apex 侧 ID 为字符串） */
export interface OrganizationMapping {
  id: number
  platform: string
  externalOrgId?: string
  externalUserId?: string
  apexDeptId?: string
  apexUserId?: string
  createdAt?: string
  updatedAt?: string
}

/** 触发组织同步请求体（后端 SyncOrganizationRequest） */
export interface OrgSyncRequest {
  /** 平台类型（FEISHU/DINGTALK/WECOM） */
  platform: string
  /** 同步对象（DEPARTMENT=部门 / MEMBER=成员） */
  syncType: 'DEPARTMENT' | 'MEMBER'
  /** 是否全量同步 */
  fullSync: boolean
}

/** 触发组织同步响应（后端 SyncOrganizationResponse） */
export interface OrgSyncResult {
  taskId?: number
  syncedCount?: number
  message?: string
  success: boolean
}
