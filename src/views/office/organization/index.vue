<!--
  组织架构同步页面
  ------------------------------------------------------------------
  管理办公平台（飞书/钉钉/企业微信）同步到本系统的组织数据：
  - 组织数据：同步部门与员工列表（员工可按部门过滤）
  - 同步历史：每次同步的执行记录（来源/状态/耗时/数量）
  - 同步操作：按平台触发部门或成员同步，跟踪同步任务与平台映射

  权限要求：
  - office:organization:dept - 部门新增/编辑/删除
  - office:organization:user - 查看员工详情
  - office:organization:sync - 触发组织同步
  - office:sync:read - 同步向导预检与预览
  - office:sync:execute - 执行同步与重试失败任务
-->
<template>
  <div class="organization-container">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>组织架构同步</span>
        </div>
      </template>

      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <!-- 组织数据 -->
        <el-tab-pane label="组织数据" name="org">
          <el-divider content-position="left">部门</el-divider>
          <div class="filter-toolbar">
            <el-select
              v-model="deptStatusFilter"
              placeholder="状态过滤"
              clearable
              style="width: 160px"
              @change="onDeptFilterChange"
            >
              <el-option label="正常" value="ACTIVE" />
              <el-option label="停用" value="INACTIVE" />
            </el-select>
            <el-button type="primary" @click="openDeptDialog()" v-permission="PERMISSIONS.office.organization_dept"
              >新增部门</el-button
            >
          </div>
          <el-table
            v-loading="deptLoading"
            :data="departments"
            border
            stripe
            highlight-current-row
            @row-click="handleDeptRowClick"
          >
            <el-table-column prop="deptCode" label="部门编码" width="160" />
            <el-table-column prop="deptName" label="部门名称" min-width="180" />
            <el-table-column prop="deptLevel" label="层级" width="80" />
            <el-table-column prop="leaderName" label="负责人" width="120" />
            <el-table-column prop="syncSource" label="同步来源" width="110">
              <template #default="{ row }">{{ platformName(row.syncSource) }}</template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100" />
            <el-table-column prop="externalId" label="平台侧ID" min-width="140" show-overflow-tooltip />
            <el-table-column label="操作" width="140" fixed="right">
              <template #default="{ row }">
                <el-button
                  link
                  type="primary"
                  @click.stop="openDeptDialog(row)"
                  v-permission="PERMISSIONS.office.organization_dept"
                  >编辑</el-button
                >
                <el-button
                  link
                  type="danger"
                  @click.stop="handleDeleteDept(row)"
                  v-permission="PERMISSIONS.office.organization_dept"
                  >删除</el-button
                >
              </template>
            </el-table-column>
          </el-table>
          <Pagination class="pager" :total="deptTotal" @change="onDeptPageChange" />

          <el-divider content-position="left">员工{{ employeeDeptName ? `（${employeeDeptName}）` : '' }}</el-divider>
          <div class="filter-toolbar">
            <el-select
              v-model="employeeDeptId"
              placeholder="按部门过滤"
              clearable
              filterable
              style="width: 220px"
              @change="onEmployeeFilterChange"
            >
              <el-option v-for="dept in deptOptions" :key="dept.id" :label="dept.deptName" :value="dept.id" />
            </el-select>
          </div>
          <el-table v-loading="employeeLoading" :data="employees" border stripe>
            <el-table-column prop="employeeCode" label="工号" width="140" />
            <el-table-column prop="employeeName" label="姓名" width="120" />
            <el-table-column prop="deptName" label="部门" min-width="140" />
            <el-table-column prop="position" label="职位" width="120" />
            <el-table-column prop="mobile" label="手机号" width="140" />
            <el-table-column prop="email" label="邮箱" min-width="160" show-overflow-tooltip />
            <el-table-column label="绑定用户ID" width="110">
              <template #default="{ row }">{{ row.userId ?? '-' }}</template>
            </el-table-column>
            <el-table-column prop="syncSource" label="同步来源" width="110">
              <template #default="{ row }">{{ platformName(row.syncSource) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="90" fixed="right">
              <template #default="{ row }">
                <el-button
                  link
                  type="primary"
                  @click="showEmployeeDetail(row)"
                  v-permission="PERMISSIONS.office.organization_user"
                  >详情</el-button
                >
              </template>
            </el-table-column>
          </el-table>
          <Pagination class="pager" :total="employeeTotal" @change="onEmployeePageChange" />
        </el-tab-pane>

        <!-- 同步历史 -->
        <el-tab-pane label="同步历史" name="history">
          <div class="filter-toolbar">
            <el-select
              v-model="historySourceFilter"
              placeholder="同步来源"
              clearable
              style="width: 160px"
              @change="onHistoryFilterChange"
            >
              <el-option v-for="(name, key) in PLATFORM_NAMES" :key="key" :label="name" :value="key" />
            </el-select>
            <el-select
              v-model="historyStatusFilter"
              placeholder="同步状态"
              clearable
              style="width: 160px"
              @change="onHistoryFilterChange"
            >
              <el-option label="成功" value="SUCCESS" />
              <el-option label="失败" value="FAILED" />
              <el-option label="进行中" value="RUNNING" />
            </el-select>
          </div>
          <el-table v-loading="historyLoading" :data="syncHistories" border stripe>
            <el-table-column prop="syncType" label="同步对象" width="120" />
            <el-table-column label="来源" width="110">
              <template #default="{ row }">{{ platformName(row.syncSource) }}</template>
            </el-table-column>
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <el-tag :type="syncStatusTagType(row.syncStatus)" size="small">
                  {{ row.syncStatus }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="开始时间" width="180">
              <template #default="{ row }">{{ formatTime(row.startTime) }}</template>
            </el-table-column>
            <el-table-column label="耗时" width="100">
              <template #default="{ row }">{{ row.duration != null ? `${row.duration}s` : '-' }}</template>
            </el-table-column>
            <el-table-column prop="deptCount" label="部门数" width="90" />
            <el-table-column prop="employeeCount" label="员工数" width="90" />
            <el-table-column prop="errorMessage" label="错误信息" min-width="200" show-overflow-tooltip />
          </el-table>
          <Pagination class="pager" :total="historyTotal" @change="onHistoryPageChange" />
        </el-tab-pane>

        <!-- 同步操作 -->
        <el-tab-pane label="同步操作" name="sync">
          <el-divider content-position="left">触发同步</el-divider>
          <el-form :inline="true" class="sync-form">
            <el-form-item label="平台">
              <el-select v-model="syncForm.platform" style="width: 160px">
                <el-option v-for="(name, key) in PLATFORM_NAMES" :key="key" :label="name" :value="key" />
              </el-select>
            </el-form-item>
            <el-form-item label="同步对象">
              <el-radio-group v-model="syncForm.syncType">
                <el-radio-button value="DEPARTMENT">部门</el-radio-button>
                <el-radio-button value="MEMBER">成员</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="全量同步">
              <el-switch v-model="syncForm.fullSync" />
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                :loading="syncing"
                v-permission="PERMISSIONS.office.organization_sync"
                @click="handleTriggerSync"
              >
                触发同步
              </el-button>
            </el-form-item>
          </el-form>

          <el-divider content-position="left">同步向导（推荐）</el-divider>
          <el-form :inline="true" class="sync-form">
            <el-form-item label="平台">
              <el-select v-model="wizardForm.platform" style="width: 160px">
                <el-option v-for="(name, key) in PLATFORM_NAMES" :key="key" :label="name" :value="key" />
              </el-select>
            </el-form-item>
            <el-form-item label="同步对象">
              <el-radio-group v-model="wizardForm.syncType">
                <el-radio-button value="DEPARTMENT">部门</el-radio-button>
                <el-radio-button value="MEMBER">成员</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item>
              <el-button
                :loading="wizardLoading"
                v-permission="PERMISSIONS.office.sync_read"
                @click="handleWizardPreflight"
                >预检</el-button
              >
              <el-button
                type="primary"
                :loading="wizardLoading"
                v-permission="PERMISSIONS.office.sync_read"
                @click="handleWizardPreview"
                >预览</el-button
              >
              <el-button
                type="success"
                :loading="wizardLoading"
                :disabled="!wizardReady"
                v-permission="PERMISSIONS.office.sync_execute"
                @click="handleWizardExecute"
                >执行同步</el-button
              >
            </el-form-item>
          </el-form>
          <el-alert
            v-if="wizardMessage"
            :title="wizardMessage"
            :type="wizardReady ? 'success' : 'warning'"
            :closable="false"
            style="margin-bottom: 12px"
          />
          <el-descriptions v-if="wizardPreview" :column="4" border style="margin-bottom: 12px">
            <el-descriptions-item label="样本数">{{ wizardPreview.sampleCount }}</el-descriptions-item>
            <el-descriptions-item label="已映射">{{ wizardPreview.mappedCount }}</el-descriptions-item>
            <el-descriptions-item label="新增">{{ wizardPreview.newCount }}</el-descriptions-item>
            <el-descriptions-item label="还有更多">{{ wizardPreview.hasMore ? '是' : '否' }}</el-descriptions-item>
          </el-descriptions>

          <el-divider content-position="left">同步任务</el-divider>
          <div class="filter-toolbar">
            <el-select
              v-model="taskPlatformFilter"
              placeholder="平台过滤"
              clearable
              style="width: 160px"
              @change="onTaskFilterChange"
            >
              <el-option v-for="(name, key) in PLATFORM_NAMES" :key="key" :label="name" :value="key" />
            </el-select>
          </div>
          <el-table v-loading="taskLoading" :data="syncTasks" border stripe>
            <el-table-column prop="id" label="任务ID" width="100" />
            <el-table-column label="平台" width="120">
              <template #default="{ row }">{{ platformName(row.platform) }}</template>
            </el-table-column>
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <el-tag :type="syncStatusTagType(row.state)" size="small">{{ row.state }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="cursor" label="游标" min-width="140" show-overflow-tooltip />
            <el-table-column prop="failureMessage" label="失败信息" min-width="200" show-overflow-tooltip />
            <el-table-column prop="version" label="版本" width="80" />
            <el-table-column label="操作" width="90" fixed="right">
              <template #default="{ row }">
                <el-button
                  v-if="row.state === 'FAILED'"
                  link
                  type="primary"
                  v-permission="PERMISSIONS.office.sync_execute"
                  @click="handleWizardRetry(row)"
                  >重试</el-button
                >
              </template>
            </el-table-column>
          </el-table>
          <Pagination class="pager" :total="taskTotal" @change="onTaskPageChange" />

          <el-divider content-position="left">平台映射</el-divider>
          <div class="filter-toolbar">
            <el-select
              v-model="mappingPlatformFilter"
              placeholder="平台过滤"
              clearable
              style="width: 160px"
              @change="loadMappings"
            >
              <el-option v-for="(name, key) in PLATFORM_NAMES" :key="key" :label="name" :value="key" />
            </el-select>
          </div>
          <el-table v-loading="mappingLoading" :data="mappings" border stripe>
            <el-table-column prop="id" label="ID" width="90" />
            <el-table-column label="平台" width="120">
              <template #default="{ row }">{{ platformName(row.platform) }}</template>
            </el-table-column>
            <el-table-column prop="externalOrgId" label="平台部门ID" min-width="150" show-overflow-tooltip />
            <el-table-column prop="apexDeptId" label="本地部门ID" width="120" />
            <el-table-column prop="externalUserId" label="平台成员ID" min-width="150" show-overflow-tooltip />
            <el-table-column prop="apexUserId" label="本地用户ID" width="120" />
            <el-table-column label="更新时间" width="180">
              <template #default="{ row }">{{ formatTime(row.updatedAt) }}</template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>

      <!-- 部门编辑对话框 -->
      <el-dialog v-model="deptDialog.visible" :title="deptDialog.id ? '编辑部门' : '新增部门'" width="560px">
        <el-form ref="deptFormRef" :model="deptDialog.form" :rules="deptRules" label-width="100px">
          <el-form-item label="部门编码" prop="deptCode">
            <el-input
              v-model="deptDialog.form.deptCode"
              :disabled="!!deptDialog.id"
              placeholder="租户内唯一，如 D-0001"
            />
          </el-form-item>
          <el-form-item label="部门名称" prop="deptName">
            <el-input v-model="deptDialog.form.deptName" placeholder="请输入部门名称" />
          </el-form-item>
          <el-form-item label="上级部门" prop="parentId">
            <el-select v-model="deptDialog.form.parentId" style="width: 100%">
              <el-option label="根部门" :value="0" />
              <el-option
                v-for="dept in parentOptions"
                :key="dept.id"
                :label="dept.deptName"
                :value="dept.id"
                :disabled="dept.id === deptDialog.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="排序号" prop="sortOrder">
            <el-input-number v-model="deptDialog.form.sortOrder" :min="0" :controls="false" />
          </el-form-item>
          <el-form-item label="负责人" prop="leaderName">
            <el-input v-model="deptDialog.form.leaderName" placeholder="负责人姓名（选填）" />
          </el-form-item>
          <el-form-item label="联系电话" prop="phone">
            <el-input v-model="deptDialog.form.phone" placeholder="联系电话（选填）" />
          </el-form-item>
          <el-form-item label="邮箱" prop="email">
            <el-input v-model="deptDialog.form.email" placeholder="邮箱（选填）" />
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-radio-group v-model="deptDialog.form.status">
              <el-radio value="ACTIVE">正常</el-radio>
              <el-radio value="INACTIVE">停用</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="deptDialog.visible = false">取消</el-button>
          <el-button type="primary" :loading="deptSaving" @click="submitDept">确定</el-button>
        </template>
      </el-dialog>

      <!-- 员工详情抽屉 -->
      <el-drawer v-model="employeeDetailVisible" title="员工详情" size="440px">
        <el-descriptions v-if="employeeDetail" :column="1" border>
          <el-descriptions-item label="工号">{{ employeeDetail.employeeCode }}</el-descriptions-item>
          <el-descriptions-item label="姓名">{{ employeeDetail.employeeName }}</el-descriptions-item>
          <el-descriptions-item label="部门">{{ employeeDetail.deptName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="职位">{{ employeeDetail.position || '-' }}</el-descriptions-item>
          <el-descriptions-item label="职务">{{ employeeDetail.jobTitle || '-' }}</el-descriptions-item>
          <el-descriptions-item label="手机号">{{ employeeDetail.mobile || '-' }}</el-descriptions-item>
          <el-descriptions-item label="邮箱">{{ employeeDetail.email || '-' }}</el-descriptions-item>
          <el-descriptions-item label="性别">{{ employeeDetail.gender || '-' }}</el-descriptions-item>
          <el-descriptions-item label="生日">{{ employeeDetail.birthday || '-' }}</el-descriptions-item>
          <el-descriptions-item label="入职日期">{{ employeeDetail.hireDate || '-' }}</el-descriptions-item>
          <el-descriptions-item label="绑定用户ID">{{ employeeDetail.userId ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="同步来源">
            {{ platformName(employeeDetail.syncSource) }}
          </el-descriptions-item>
          <el-descriptions-item label="平台侧ID">{{ employeeDetail.externalId || '-' }}</el-descriptions-item>
        </el-descriptions>
      </el-drawer>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { PERMISSIONS } from '@/constants/permissions'
import { ref, onMounted } from 'vue'
import { PLATFORM_NAMES } from '@/api/office-platform'
import Pagination from '@/components/Pagination.vue'
import { formatTime, platformName, syncStatusTagType } from './orgFormat'
import { useOrgDepartments } from './useOrgDepartments'
import { useOrgEmployees } from './useOrgEmployees'
import { useOrgSync } from './useOrgSync'
import type { OrgDepartment } from '@/types'

// 当前激活的标签页
const activeTab = ref('org')

const {
  deptLoading,
  departments,
  deptTotal,
  deptStatusFilter,
  deptOptions,
  deptFormRef,
  deptSaving,
  deptDialog,
  deptRules,
  parentOptions,
  openDeptDialog,
  submitDept,
  handleDeleteDept,
  loadDepartments,
  loadDeptOptions,
  onDeptFilterChange,
  onDeptPageChange,
} = useOrgDepartments()

const {
  employeeLoading,
  employees,
  employeePage,
  employeeTotal,
  employeeDeptId,
  employeeDeptName,
  employeeDetailVisible,
  employeeDetail,
  showEmployeeDetail,
  loadEmployees,
  onEmployeeFilterChange,
  onEmployeePageChange,
} = useOrgEmployees(deptOptions)

const {
  historyLoading,
  syncHistories,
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
  taskTotal,
  taskPlatformFilter,
  mappingLoading,
  mappings,
  mappingPlatformFilter,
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
} = useOrgSync()

/** 点击部门行 → 过滤该部门员工 */
function handleDeptRowClick(row: OrgDepartment): void {
  employeeDeptId.value = row.id
  employeeDeptName.value = row.deptName
  employeePage.value = 1
  loadEmployees()
}

onMounted(() => {
  loadDepartments()
  loadDeptOptions()
  loadEmployees()
})
</script>

<style scoped lang="scss">
.organization-container {
  padding: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-toolbar {
  margin-bottom: 12px;
  display: flex;
  gap: 8px;
}

.pager {
  margin-top: 16px;
  justify-content: flex-end;
}

.sync-form {
  margin-bottom: 8px;
}
</style>
