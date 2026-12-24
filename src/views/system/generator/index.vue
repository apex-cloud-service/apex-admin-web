<!--
  代码生成页面
  ------------------------------------------------------------------
  功能：数据源管理（增删改查/连接测试/表扫描）、代码生成配置与按配置
  生成、生成历史查询，以及生成向导（模板目录/预检/预览/异步任务/产物下载）

  权限要求（与 v-permission 实际值一致）：
    - system:generator:create / :edit / :delete / :test / :view - 数据源管理
    - system:generator:config:create / :config:edit / :config:delete - 生成配置管理
    - system:generator:generate - 按配置生成
    - system:generator:history - 生成历史
    - system:generator:preflight / :preview - 向导预检与预览
    - system:generator:task:create / :task:cancel - 异步任务提交与取消
    - system:generator:artifact:download - 产物下载
-->
<template>
  <div class="generator-container">
    <el-card class="box-card">
      <template #header>
        <div class="card-header">
          <span>代码生成器</span>
          <div>
            <el-button type="primary" @click="handleAddDataSource" v-permission="PERMISSIONS.system.generator_create">
              <el-icon><Plus /></el-icon>
              新增数据源
            </el-button>
          </div>
        </div>
      </template>

      <el-tabs v-model="activeTab" type="card">
        <el-tab-pane label="数据源管理" name="datasource">
          <el-table :data="datasources" border stripe v-loading="loading">
            <el-table-column prop="name" label="数据源名称" min-width="150" />
            <el-table-column prop="dbType" label="数据库类型" width="120">
              <template #default="{ row }">
                <el-tag :type="dbTypeTagMap[row.dbType]">{{ row.dbType.toUpperCase() }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="host" label="主机" min-width="150" />
            <el-table-column prop="port" label="端口" width="80" />
            <el-table-column prop="database" label="数据库" min-width="150" />
            <el-table-column prop="username" label="用户名" width="120" />
            <el-table-column prop="status" label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="row.status === 1 ? 'success' : 'danger'">
                  {{ row.status === 1 ? '正常' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="300" fixed="right">
              <template #default="{ row }">
                <el-button
                  link
                  type="primary"
                  @click="handleTestConnection(row)"
                  v-permission="PERMISSIONS.system.generator_test"
                >
                  测试连接
                </el-button>
                <el-button
                  link
                  type="primary"
                  @click="handleViewTables(row)"
                  v-permission="PERMISSIONS.system.generator_view"
                >
                  查看表
                </el-button>
                <el-button
                  link
                  type="primary"
                  @click="handleEditDataSource(row)"
                  v-permission="PERMISSIONS.system.generator_edit"
                >
                  编辑
                </el-button>
                <el-button
                  link
                  type="danger"
                  @click="handleDeleteDataSource(row)"
                  v-permission="PERMISSIONS.system.generator_delete"
                >
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="代码生成配置" name="config">
          <div class="config-toolbar">
            <el-button
              type="primary"
              @click="handleAddConfig"
              v-permission="PERMISSIONS.system.generator_config_create"
            >
              <el-icon><Plus /></el-icon>
              新增配置
            </el-button>
          </div>
          <el-table :data="configs" border stripe v-loading="configLoading">
            <el-table-column prop="tableName" label="表名" min-width="150" />
            <el-table-column prop="businessName" label="业务名称" width="120" />
            <el-table-column prop="className" label="类名" min-width="150" />
            <el-table-column prop="moduleName" label="模块名" width="100" />
            <el-table-column prop="functionName" label="功能名称" width="120" />
            <el-table-column prop="author" label="作者" width="100" />
            <el-table-column label="操作" width="250" fixed="right">
              <template #default="{ row }">
                <el-button
                  link
                  type="success"
                  @click="handleGenerate(row)"
                  v-permission="PERMISSIONS.system.generator_generate"
                >
                  生成
                </el-button>
                <el-button
                  link
                  type="primary"
                  @click="handleShowHistory(row)"
                  v-permission="PERMISSIONS.system.generator_history"
                >
                  历史
                </el-button>
                <el-button
                  link
                  type="primary"
                  @click="handleEditConfig(row)"
                  v-permission="PERMISSIONS.system.generator_config_edit"
                >
                  编辑
                </el-button>
                <el-button
                  link
                  type="danger"
                  @click="handleDeleteConfig(row)"
                  v-permission="PERMISSIONS.system.generator_config_delete"
                >
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-pagination
            v-model:current-page="configQuery.page"
            v-model:page-size="configQuery.size"
            :total="configTotal"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="loadConfigs"
            @current-change="loadConfigs"
          />
        </el-tab-pane>

        <el-tab-pane label="生成向导" name="wizard" lazy>
          <el-alert
            type="info"
            :closable="false"
            show-icon
            title="向导流程：预检 → 预览（取得预览令牌）→ 提交异步任务 → 轮询进度 → 下载产物"
            style="margin-bottom: 16px"
          />
          <el-form inline>
            <el-form-item label="生成配置">
              <el-select v-model="wizardConfigId" placeholder="请选择生成配置" filterable style="width: 320px">
                <el-option
                  v-for="config in configs"
                  :key="config.id"
                  :label="`${config.tableName}（${config.functionName || config.className || `#${config.id}`}）`"
                  :value="config.id!"
                />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-checkbox v-model="wizardOverwrite" style="margin-right: 12px">覆盖同任务目录已有产物</el-checkbox>
              <el-button
                type="primary"
                :loading="wizardPreflightLoading"
                @click="handleWizardPreflight"
                v-permission="PERMISSIONS.system.generator_preflight"
              >
                结构预检
              </el-button>
              <el-button
                type="primary"
                :loading="wizardPreviewLoading"
                @click="handleWizardPreview"
                v-permission="PERMISSIONS.system.generator_preview"
              >
                预览
              </el-button>
              <el-button
                type="success"
                :loading="wizardSubmitting"
                :disabled="!wizardPreview?.previewToken"
                @click="handleWizardSubmit"
                v-permission="PERMISSIONS.system.generator_task_create"
              >
                提交异步任务
              </el-button>
            </el-form-item>
          </el-form>

          <el-descriptions v-if="wizardPreflight" :column="3" border size="small" style="margin-bottom: 12px">
            <el-descriptions-item label="预检结论">
              <el-tag :type="wizardPreflight.ready ? 'success' : 'danger'">
                {{ wizardPreflight.ready ? '可执行' : '存在问题' }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="目标表数">{{ wizardPreflight.tableCount }}</el-descriptions-item>
            <el-descriptions-item label="模板数">{{ wizardPreflight.templateCount }}</el-descriptions-item>
          </el-descriptions>
          <el-table
            v-if="wizardPreflight?.issues?.length"
            :data="wizardPreflight.issues"
            border
            size="small"
            style="margin-bottom: 12px"
          >
            <el-table-column prop="level" label="级别" width="90">
              <template #default="{ row }">
                <el-tag :type="row.level === 'ERROR' ? 'danger' : 'warning'" size="small">{{ row.level }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="code" label="问题码" width="240" />
            <el-table-column prop="message" label="说明" min-width="280" show-overflow-tooltip />
          </el-table>

          <el-collapse v-model="wizardCollapse">
            <el-collapse-item title="模板目录" name="templates">
              <el-table :data="templates" border size="small">
                <el-table-column prop="templateName" label="模板名称" min-width="160" />
                <el-table-column prop="templateType" label="类型" width="110" />
                <el-table-column prop="engine" label="引擎" min-width="200" show-overflow-tooltip />
                <el-table-column label="内置" width="80">
                  <template #default="{ row }">
                    <el-tag v-if="row.builtin" type="info" size="small">内置</el-tag>
                    <span v-else>-</span>
                  </template>
                </el-table-column>
                <el-table-column label="只读" width="80">
                  <template #default="{ row }">
                    <el-tag v-if="row.readOnly" type="info" size="small">只读</el-tag>
                    <span v-else>-</span>
                  </template>
                </el-table-column>
              </el-table>
            </el-collapse-item>
            <el-collapse-item v-if="wizardPreview?.files?.length" title="预览片段" name="preview">
              <el-table :data="wizardPreview.files" border size="small">
                <el-table-column prop="tableName" label="表名" width="160" />
                <el-table-column prop="relativePath" label="相对路径" min-width="200" />
                <el-table-column prop="contentDigest" label="内容摘要" width="140" />
                <el-table-column label="截断" width="80">
                  <template #default="{ row }">
                    <el-tag v-if="row.truncated" type="warning" size="small">已截断</el-tag>
                    <span v-else>-</span>
                  </template>
                </el-table-column>
              </el-table>
              <div v-for="file in wizardPreview.files" :key="file.relativePath" class="preview-block">
                <div class="preview-path">{{ file.relativePath }}</div>
                <el-input type="textarea" :model-value="file.contentPreview" readonly :rows="6" class="code-preview" />
              </div>
            </el-collapse-item>
          </el-collapse>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="datasourceDialogVisible" :title="datasourceForm.id ? '编辑数据源' : '新增数据源'" width="600px">
      <el-form :model="datasourceForm" :rules="datasourceRules" ref="datasourceFormRef" label-width="100px">
        <el-form-item label="数据源名称" prop="name">
          <el-input v-model="datasourceForm.name" placeholder="请输入数据源名称" />
        </el-form-item>
        <el-form-item label="数据库类型" prop="dbType">
          <el-select v-model="datasourceForm.dbType" placeholder="请选择数据库类型">
            <el-option label="MySQL" value="mysql" />
            <el-option label="PostgreSQL" value="postgresql" />
            <el-option label="Oracle" value="oracle" />
            <el-option label="SQL Server" value="sqlserver" />
          </el-select>
        </el-form-item>
        <el-form-item label="主机地址" prop="host">
          <el-input v-model="datasourceForm.host" placeholder="请输入主机地址" />
        </el-form-item>
        <el-form-item label="端口" prop="port">
          <el-input-number v-model="datasourceForm.port" :min="1" :max="65535" />
        </el-form-item>
        <el-form-item label="数据库名" prop="database">
          <el-input v-model="datasourceForm.database" placeholder="请输入数据库名" />
        </el-form-item>
        <el-form-item label="用户名" prop="username">
          <el-input v-model="datasourceForm.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="datasourceForm.password" type="password" placeholder="请输入密码" show-password />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="datasourceForm.status">
            <el-radio :label="1">正常</el-radio>
            <el-radio :label="0">停用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="datasourceDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitDataSource">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="tablesDialogVisible" title="数据表列表" width="900px">
      <el-table :data="tables" border stripe v-loading="tablesLoading" max-height="500px">
        <el-table-column type="selection" width="55" />
        <el-table-column prop="tableName" label="表名" min-width="200" />
        <el-table-column prop="tableComment" label="表注释" min-width="200" />
        <el-table-column prop="engine" label="引擎" width="100" />
        <el-table-column prop="charset" label="字符集" width="100" />
        <el-table-column label="操作" width="220">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleViewColumns(row)">查看字段</el-button>
            <el-button link type="primary" @click="handleConfigFromTable(row)"> 生成配置 </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <el-dialog v-model="columnsDialogVisible" :title="`字段明细 · ${columnsTableName}`" width="860px">
      <el-table :data="columns" border stripe v-loading="columnsLoading" max-height="500px">
        <el-table-column prop="columnName" label="字段名" min-width="160" />
        <el-table-column prop="dataType" label="数据类型" width="130" />
        <el-table-column prop="columnComment" label="注释" min-width="200" show-overflow-tooltip />
        <el-table-column label="主键" width="70">
          <template #default="{ row }">
            <el-tag v-if="row.columnKey === 'PRI'" type="success" size="small">PK</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="extra" label="额外信息" width="130" />
      </el-table>
    </el-dialog>

    <el-dialog v-model="configDialogVisible" :title="configForm.id ? '编辑生成配置' : '新增生成配置'" width="700px">
      <el-form :model="configForm" :rules="configRules" ref="configFormRef" label-width="120px">
        <el-form-item label="数据源" prop="datasourceId">
          <el-select v-model="configForm.datasourceId" placeholder="请选择数据源" @change="handleDatasourceChange">
            <el-option v-for="ds in datasources" :key="ds.id" :label="ds.name" :value="ds.id!" />
          </el-select>
        </el-form-item>
        <el-form-item label="表名" prop="tableName">
          <el-select v-model="configForm.tableName" placeholder="请选择表" filterable>
            <el-option
              v-for="table in tables"
              :key="table.tableName"
              :label="table.tableName"
              :value="table.tableName"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="模块名" prop="moduleName">
          <el-input v-model="configForm.moduleName" placeholder="如: system" />
        </el-form-item>
        <el-form-item label="包名" prop="packageName">
          <el-input v-model="configForm.packageName" placeholder="如: com.example.system" />
        </el-form-item>
        <el-form-item label="作者" prop="author">
          <el-input v-model="configForm.author" placeholder="请输入作者" />
        </el-form-item>
        <el-form-item label="表前缀" prop="tablePrefix">
          <el-input v-model="configForm.tablePrefix" placeholder="如: sys_" />
        </el-form-item>
        <el-form-item label="业务名称" prop="businessName">
          <el-input v-model="configForm.businessName" placeholder="如: user" />
        </el-form-item>
        <el-form-item label="类名" prop="className">
          <el-input v-model="configForm.className" placeholder="如: User" />
        </el-form-item>
        <el-form-item label="功能名称" prop="functionName">
          <el-input v-model="configForm.functionName" placeholder="如: 用户管理" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="configDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitConfig">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="historyDialogVisible" :title="`生成历史 · ${historyConfigLabel}`" width="1000px">
      <el-table :data="history" border stripe v-loading="historyLoading">
        <el-table-column prop="id" label="历史 ID" width="90" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'success' ? 'success' : 'danger'">
              {{ row.status === 'success' ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="generatedFiles" label="生成文件" min-width="300" show-overflow-tooltip />
        <el-table-column prop="outputPath" label="输出目录" min-width="200" show-overflow-tooltip />
        <el-table-column prop="errorMessage" label="错误信息" min-width="160" show-overflow-tooltip />
        <el-table-column prop="createTime" label="创建时间" width="180" />
      </el-table>
      <el-pagination
        v-model:current-page="historyQuery.page"
        v-model:page-size="historyQuery.size"
        :total="historyTotal"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        @size-change="loadHistory"
        @current-change="loadHistory"
      />
    </el-dialog>

    <el-dialog v-model="taskDialogVisible" title="异步生成任务" width="860px" :close-on-click-modal="false">
      <el-descriptions v-if="taskProgress" :column="3" border size="small">
        <el-descriptions-item label="任务 ID">{{ taskProgress.id }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="taskStatusTagMap[taskProgress.status] || 'info'">{{ taskProgress.status }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="尝试次数">{{ taskProgress.attempts }}</el-descriptions-item>
        <el-descriptions-item label="进度" :span="3">
          <el-progress
            :percentage="taskProgress.progressPercent"
            :status="
              taskProgress.status === 'FAILED'
                ? 'exception'
                : taskProgress.status === 'COMPLETED'
                  ? 'success'
                  : undefined
            "
          />
          <span style="margin-left: 8px">
            已处理 {{ taskProgress.processedCount }} / 总数 {{ taskProgress.totalCount }}，失败
            {{ taskProgress.failedCount }}
          </span>
        </el-descriptions-item>
        <el-descriptions-item v-if="taskProgress.errorMessage" label="错误信息" :span="3">
          {{ taskProgress.errorMessage }}
        </el-descriptions-item>
      </el-descriptions>
      <div v-if="taskPolling" style="margin-top: 12px">
        <el-icon class="is-loading"><Loading /></el-icon>
        <span style="margin-left: 6px">任务执行中，每 2 秒自动刷新进度…</span>
      </div>
      <el-table v-if="taskArtifacts.length" :data="taskArtifacts" border size="small" style="margin-top: 12px">
        <el-table-column prop="fileName" label="文件名" min-width="200" />
        <el-table-column prop="relativePath" label="相对路径" min-width="200" show-overflow-tooltip />
        <el-table-column prop="fileSize" label="大小(字节)" width="110" />
        <el-table-column prop="status" label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 'PUBLISHED' ? 'success' : 'danger'" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              :disabled="row.status !== 'PUBLISHED'"
              @click="handleDownloadArtifact(row)"
              v-permission="PERMISSIONS.system.generator_artifact_download"
            >
              下载
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button
          v-if="taskProgress && ['PENDING', 'RUNNING'].includes(taskProgress.status)"
          type="warning"
          :loading="taskCancelLoading"
          @click="handleTaskCancel"
          v-permission="PERMISSIONS.system.generator_task_cancel"
        >
          取消任务
        </el-button>
        <el-button @click="taskDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { PERMISSIONS } from '@/constants/permissions'
import { Plus, Loading } from '@element-plus/icons-vue'
import { useGeneratorManagement } from './useGeneratorManagement'
import { useGeneratorWizard } from './useGeneratorWizard'

const {
  activeTab,
  loading,
  datasources,
  dbTypeTagMap,
  datasourceDialogVisible,
  datasourceFormRef,
  datasourceForm,
  datasourceRules,
  tablesDialogVisible,
  tables,
  tablesLoading,
  configLoading,
  configs,
  configQuery,
  configTotal,
  configDialogVisible,
  configFormRef,
  configForm,
  configRules,
  historyDialogVisible,
  historyLoading,
  history,
  historyQuery,
  historyTotal,
  historyConfigLabel,
  handleAddDataSource,
  handleEditDataSource,
  submitDataSource,
  handleTestConnection,
  handleViewTables,
  columnsDialogVisible,
  columnsLoading,
  columnsTableName,
  columns,
  handleViewColumns,
  handleDeleteDataSource,
  loadConfigs,
  handleAddConfig,
  handleEditConfig,
  handleDatasourceChange,
  handleConfigFromTable,
  submitConfig,
  handleDeleteConfig,
  handleGenerate,
  handleShowHistory,
  loadHistory,
} = useGeneratorManagement()

const {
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
  handleWizardPreflight,
  handleWizardPreview,
  handleWizardSubmit,
  handleTaskCancel,
  handleDownloadArtifact,
} = useGeneratorWizard(activeTab)
</script>

<style scoped lang="scss">
.generator-container {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.config-toolbar {
  margin-bottom: 16px;
}

.code-preview {
  background: #f5f5f5;
  padding: 16px;
  border-radius: 4px;
  overflow-x: auto;
  font-family: 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.5;
  max-height: 600px;
}

.preview-block {
  margin-top: 8px;
}

.preview-path {
  margin-bottom: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
