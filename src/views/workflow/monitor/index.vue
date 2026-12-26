<!--
  工作流监控页面

  提供工作流的监控和管理功能，包含三个主要模块：
  - 统计看板：展示工作流的统计数据和趋势分析
  - 流程实例：展示和管理所有流程实例
  - 待办任务：当前用户的待办任务查询与办理
  顶部提供「发起流程」入口；本对话框未接入定义列表，流程编码手动输入。

  @module views/workflow/monitor
-->
<template>
  <div class="workflow-monitor">
    <div class="monitor-toolbar">
      <el-button type="primary" :icon="Plus" @click="openStartDialog">发起流程</el-button>
    </div>
    <el-tabs v-model="activeTab" type="border-card">
      <el-tab-pane label="统计看板" name="statistics">
        <Statistics />
      </el-tab-pane>

      <el-tab-pane label="流程实例" name="instances">
        <InstanceList :key="instancesKey" />
      </el-tab-pane>

      <el-tab-pane label="待办任务" name="todo">
        <PendingTasks />
      </el-tab-pane>
    </el-tabs>

    <!-- 发起流程对话框 -->
    <el-dialog v-model="startVisible" title="发起流程" width="560px" destroy-on-close>
      <el-form ref="startFormRef" :model="startForm" :rules="startRules" label-width="100px">
        <el-form-item label="流程编码" prop="workflowCode">
          <div class="workflow-code-row">
            <el-input
              v-model="startForm.workflowCode"
              placeholder="流程定义编码，如 leave-approval"
              data-testid="start-workflow-code"
              @blur="lookupDefinition"
            />
            <el-button :loading="definitionLoading" data-testid="lookup-definition" @click="lookupDefinition">
              查询定义
            </el-button>
          </div>
        </el-form-item>
        <el-form-item label="业务主键" prop="businessKey">
          <el-input
            v-model="startForm.businessKey"
            maxlength="200"
            placeholder="关联业务数据的唯一键，如订单号/申请单号"
          />
        </el-form-item>
        <FormRuntime
          v-if="definitionFormCode"
          ref="formRuntimeRef"
          v-model="startFormData"
          :form-code="definitionFormCode"
        />
        <el-form-item label="流程上下文" prop="contextJson">
          <el-input
            v-model="startForm.contextJson"
            type="textarea"
            :rows="6"
            maxlength="10000"
            show-word-limit
            placeholder='可选，JSON 字符串，如 {"days": 3}'
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="startVisible = false">取消</el-button>
        <el-button type="primary" :loading="starting" @click="submitStart">发起</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import type { FormInstance, FormRules } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { showError } from '@/utils/request'
import FormRuntime from '@/components/pro/FormRuntime.vue'
import Statistics from './Statistics.vue'
import InstanceList from './InstanceList.vue'
import PendingTasks from './PendingTasks.vue'
import { listWorkflowDefinitions, startWorkflowInstance } from '@/api/workflow'
import type { WorkflowDefinitionInfo } from '@/types/workflow'

/** 当前激活的标签页 */
const activeTab = ref('statistics')
/** 流程实例列表刷新键（发起成功后重挂载以重新拉取） */
const instancesKey = ref(0)

// ==================== 发起流程 ====================
const startVisible = ref(false)
const starting = ref(false)
const startFormRef = ref<FormInstance>()
const startForm = reactive({ workflowCode: '', businessKey: '', contextJson: '' })
/** 低代码表单运行期组件引用（发起前校验） */
const formRuntimeRef = ref<{ validate: () => Promise<boolean> } | null>(null)
/** 流程定义绑定的表单编码（空表示未绑定表单） */
const definitionFormCode = ref('')
/** 流程定义查询中 */
const definitionLoading = ref(false)
/** 发起流程时的表单值（与 FormRuntime 双向同步） */
const startFormData = ref<Record<string, unknown> | null>(null)
/** 已成功查询的流程编码（避免 blur + click 重复请求） */
const lookedUpCode = ref('')
/** 上次查询是否失败（失败后允许重试） */
const lookupFailed = ref(false)
/** 查询序号：仅最后一次查询生效 */
let lookupSeq = 0
/** 后端 formData 最大长度（字符） */
const MAX_FORM_DATA_LENGTH = 262144
const startRules: FormRules = {
  workflowCode: [{ required: true, message: '请输入流程编码', trigger: 'blur' }],
  businessKey: [
    { required: true, message: '请输入业务主键', trigger: 'blur' },
    { max: 200, message: '业务主键最长 200 字符', trigger: 'blur' },
  ],
  contextJson: [
    {
      validator: (_rule, value, callback) => {
        if (value && value.trim()) {
          try {
            JSON.parse(value)
          } catch {
            callback(new Error('上下文必须是合法的 JSON'))
            return
          }
        }
        callback()
      },
      trigger: 'blur',
    },
  ],
}

/** 重置流程定义与表单状态 */
function resetDefinitionForm(): void {
  definitionFormCode.value = ''
  startFormData.value = null
}

/**
 * 从候选定义中挑选用于发起流程的一条：
 * 优先「已发布且启用」，其次「已发布」，最后回退首条。
 * @param list 查询结果
 * @param code 流程编码（精确匹配）
 */
function pickDefinition(list: WorkflowDefinitionInfo[], code: string): WorkflowDefinitionInfo | undefined {
  const matched = list.filter((item) => item.code === code)
  return (
    matched.find((item) => item.status === 'PUBLISHED' && item.enabled) ??
    matched.find((item) => item.status === 'PUBLISHED') ??
    matched[0]
  )
}

/**
 * 按流程编码查询流程定义，解析绑定的低代码表单编码。
 * 通过既有 listWorkflowDefinitions（GET /api/v2/workflow-definitions）查询，不新增路径。
 */
async function lookupDefinition(): Promise<void> {
  const code = startForm.workflowCode.trim()
  if (!code) {
    lookupSeq += 1
    definitionLoading.value = false
    lookedUpCode.value = ''
    lookupFailed.value = false
    resetDefinitionForm()
    return
  }
  if (code === lookedUpCode.value && !lookupFailed.value) return
  const seq = ++lookupSeq
  definitionLoading.value = true
  try {
    const result = await listWorkflowDefinitions({ workflowCode: code, pageNum: 1, pageSize: 10 })
    if (seq !== lookupSeq) return
    const definition = pickDefinition(result.list ?? [], code)
    lookedUpCode.value = code
    lookupFailed.value = false
    definitionFormCode.value = (definition?.formCode ?? '').trim()
    startFormData.value = null
  } catch (error) {
    if (seq !== lookupSeq) return
    lookedUpCode.value = code
    lookupFailed.value = true
    resetDefinitionForm()
    showError(error, '查询流程定义失败')
  } finally {
    if (seq === lookupSeq) definitionLoading.value = false
  }
}

// 流程编码变化时清空旧定义绑定的表单，并让在途查询失效
watch(
  () => startForm.workflowCode,
  (value) => {
    if (value.trim() !== lookedUpCode.value) {
      lookupSeq += 1
      definitionLoading.value = false
      lookedUpCode.value = ''
      lookupFailed.value = false
      resetDefinitionForm()
    }
  },
)

/** 打开发起流程对话框 */
function openStartDialog(): void {
  lookupSeq += 1
  definitionLoading.value = false
  lookedUpCode.value = ''
  lookupFailed.value = false
  resetDefinitionForm()
  startForm.workflowCode = ''
  startForm.businessKey = ''
  startForm.contextJson = ''
  startVisible.value = true
}

/** 提交发起流程 */
async function submitStart(): Promise<void> {
  if (!startFormRef.value) return
  try {
    await startFormRef.value.validate()
  } catch {
    return
  }
  let formDataJson: string | undefined
  if (definitionFormCode.value) {
    const formInstance = formRuntimeRef.value
    if (!formInstance) {
      ElMessage.warning('表单尚未加载完成，请稍后重试')
      return
    }
    if (!(await formInstance.validate())) {
      ElMessage.warning('请先完善表单后再提交')
      return
    }
    formDataJson = JSON.stringify(startFormData.value ?? {})
    if (formDataJson.length > MAX_FORM_DATA_LENGTH) {
      ElMessage.warning(`表单数据不能超过 ${MAX_FORM_DATA_LENGTH} 字符`)
      return
    }
  }
  starting.value = true
  try {
    const payload: { businessKey: string; contextJson?: string; formData?: string } = {
      businessKey: startForm.businessKey.trim(),
      contextJson: startForm.contextJson.trim() || undefined,
    }
    if (formDataJson !== undefined) payload.formData = formDataJson
    const instance = await startWorkflowInstance(startForm.workflowCode.trim(), payload)
    ElMessage.success(`流程已发起（实例 ID ${instance.id}）`)
    startVisible.value = false
    instancesKey.value += 1
    activeTab.value = 'instances'
  } catch (error) {
    showError(error, '发起流程失败')
  } finally {
    starting.value = false
  }
}
</script>

<style scoped>
.workflow-monitor {
  padding: 20px;
}

.monitor-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12px;
}

.workflow-code-row {
  display: flex;
  gap: 8px;
  width: 100%;
  align-items: center;
}
</style>
