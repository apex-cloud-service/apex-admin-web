<!--
  低代码导入导出
  ------------------------------------------------------------------
  三个页签：
  - 导出：勾选表单/页面（或手工输入编码），调用导出接口并预览/复制/下载 JSON
  - 导入：粘贴或上传导出包 JSON，选择导入模式后调用导入接口（仅创建/覆盖草稿，不发布）
  - 模板：查看后端内置表单/页面模板，支持预览模板 schemaJson
  后端接口：/admin-api/v1/lowcode/{export,import,templates}（权限 lowcode:form:read / create）。
-->
<template>
  <div class="lowcode-package">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>低代码导入导出</span>
        </div>
      </template>

      <el-tabs v-model="activeTab" data-testid="package-tabs">
        <el-tab-pane label="导出" name="export">
          <el-alert
            type="info"
            :closable="false"
            title="选择要导出的表单与页面（或手工输入编码），导出结果为 JSON 包。"
            class="tab-alert"
          />
          <el-form label-width="110px" class="export-form">
            <el-form-item label="表单">
              <el-select
                v-model="selectedFormCodes"
                multiple
                filterable
                collapse-tags
                collapse-tags-tooltip
                :loading="listLoading"
                placeholder="请选择表单（可多选）"
                data-testid="export-form-select"
                style="width: 100%"
              >
                <el-option
                  v-for="item in formOptions"
                  :key="item.code"
                  :label="`${item.name}（${item.code}）`"
                  :value="item.code"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="页面">
              <el-select
                v-model="selectedPageCodes"
                multiple
                filterable
                collapse-tags
                collapse-tags-tooltip
                :loading="listLoading"
                placeholder="请选择页面（可多选）"
                data-testid="export-page-select"
                style="width: 100%"
              >
                <el-option
                  v-for="item in pageOptions"
                  :key="item.code"
                  :label="`${item.name}（${item.code}）`"
                  :value="item.code"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="手工编码">
              <el-input
                v-model="manualCodes"
                data-testid="export-manual-codes"
                placeholder="可选，多个编码用逗号或换行分隔，如 form:customer_form,page:customer_page"
                clearable
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="exporting" data-testid="export-submit" @click="handleExport">
                导出
              </el-button>
              <el-button :loading="listLoading" data-testid="export-refresh-options" @click="loadSchemaOptions">
                刷新清单
              </el-button>
            </el-form-item>
          </el-form>
          <el-alert
            v-if="listLoadFailed"
            type="warning"
            :closable="false"
            title="表单/页面清单加载失败，可使用手工编码输入导出"
            data-testid="export-list-failed"
          />

          <div v-if="exportJson" class="export-result" data-testid="export-result">
            <div class="export-result__toolbar">
              <span class="export-result__title">导出结果预览（{{ exportSummary }}）</span>
              <div>
                <el-button size="small" data-testid="export-copy" @click="copyExportJson">复制 JSON</el-button>
                <el-button size="small" type="primary" data-testid="export-download" @click="downloadExportJson">
                  下载 JSON
                </el-button>
              </div>
            </div>
            <pre class="json-preview" data-testid="export-json-preview">{{ exportJson }}</pre>
          </div>
        </el-tab-pane>

        <el-tab-pane label="导入" name="import">
          <el-alert
            type="info"
            :closable="false"
            title="导入仅创建或覆盖草稿，不会自动发布。"
            data-testid="import-draft-note"
            class="tab-alert"
          />
          <el-form label-width="110px" class="import-form">
            <el-form-item label="导入模式">
              <el-select v-model="importMode" data-testid="import-mode-select" style="width: 280px">
                <el-option label="新建（NEW）" value="NEW" />
                <el-option label="覆盖草稿（OVERWRITE_DRAFT）" value="OVERWRITE_DRAFT" />
              </el-select>
            </el-form-item>
            <el-form-item label="JSON 文件">
              <input
                type="file"
                accept=".json,application/json"
                class="file-input"
                data-testid="import-file-input"
                @change="handleImportFile"
              />
            </el-form-item>
            <el-form-item label="导入包 JSON">
              <el-input
                v-model="importText"
                type="textarea"
                :rows="14"
                placeholder="粘贴导出的 JSON 包，或通过上方选择 .json 文件"
                data-testid="import-json-textarea"
                @input="onImportTextInput"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="importing" data-testid="import-submit" @click="handleImport">
                导入
              </el-button>
              <el-button data-testid="import-clear" @click="clearImport">清空</el-button>
            </el-form-item>
          </el-form>

          <el-alert v-if="importError" type="error" :closable="false" :title="importError" data-testid="import-error" />

          <div v-if="importResult" class="import-result" data-testid="import-result">
            <div class="import-result__title">导入结果</div>
            <el-descriptions :column="4" border>
              <el-descriptions-item label="新建表单">
                <span data-testid="import-result-formsCreated">{{ importResult.formsCreated ?? 0 }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="更新表单">
                <span data-testid="import-result-formsUpdated">{{ importResult.formsUpdated ?? 0 }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="新建页面">
                <span data-testid="import-result-pagesCreated">{{ importResult.pagesCreated ?? 0 }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="更新页面">
                <span data-testid="import-result-pagesUpdated">{{ importResult.pagesUpdated ?? 0 }}</span>
              </el-descriptions-item>
            </el-descriptions>

            <el-alert
              v-if="importConflicts.length > 0"
              type="warning"
              :closable="false"
              title="冲突项"
              data-testid="import-conflicts"
              class="result-alert"
            >
              <ul class="result-list">
                <li v-for="(item, index) in importConflicts" :key="index">{{ item }}</li>
              </ul>
            </el-alert>
            <el-alert
              v-if="importWarnings.length > 0"
              type="info"
              :closable="false"
              title="告警"
              data-testid="import-warnings"
              class="result-alert"
            >
              <ul class="result-list">
                <li v-for="(item, index) in importWarnings" :key="index">{{ item }}</li>
              </ul>
            </el-alert>
            <div v-if="importConflicts.length === 0 && importWarnings.length === 0" class="import-result__ok">
              无冲突与告警
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane label="模板" name="template">
          <div class="tab-toolbar">
            <el-button :loading="templateLoading" data-testid="template-refresh" @click="loadTemplates">
              刷新模板
            </el-button>
          </div>
          <div v-loading="templateLoading">
            <el-empty
              v-if="!templateLoading && templates.length === 0"
              description="暂无低代码模板"
              :image-size="50"
              data-testid="template-empty"
            />
            <el-table v-else :data="templates" border stripe data-testid="template-table">
              <el-table-column prop="key" label="模板标识" min-width="140" />
              <el-table-column prop="name" label="模板名称" min-width="160" />
              <el-table-column prop="type" label="类型" width="100" />
              <el-table-column prop="description" label="说明" min-width="220" show-overflow-tooltip />
              <el-table-column label="操作" width="100">
                <template #default="{ row }">
                  <el-button
                    link
                    type="primary"
                    :disabled="!row.schemaJson"
                    :data-testid="`template-preview-${row.key}`"
                    @click="openTemplatePreview(row)"
                  >
                    预览
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="templatePreviewVisible" :title="templatePreviewTitle" width="720px">
      <div class="template-preview-meta">
        <span>标识：{{ templatePreview?.key || '-' }}</span>
        <span>类型：{{ templatePreview?.type || '-' }}</span>
      </div>
      <pre class="json-preview" data-testid="template-preview-json">{{ templatePreviewJson }}</pre>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  exportLowcodeSchemas,
  importLowcodeSchemas,
  listFormSchemas,
  listLowcodeTemplates,
  listPageSchemas,
  type FormSchemaDTO,
  type LowcodeExportPackage,
  type LowcodeImportResult,
  type LowcodeTemplateDTO,
  type PageSchemaDTO,
} from '@/api/lowcode'
import { showError } from '@/utils/request'

/** 导入模式：新建 / 覆盖草稿 */
type ImportMode = 'NEW' | 'OVERWRITE_DRAFT'

/** 当前激活页签 */
const activeTab = ref('export')

/** 表单/页面清单加载中 */
const listLoading = ref(false)
/** 表单/页面清单加载失败标记（失败时回退手工编码输入） */
const listLoadFailed = ref(false)
/** 可选表单清单 */
const formOptions = ref<FormSchemaDTO[]>([])
/** 可选页面清单 */
const pageOptions = ref<PageSchemaDTO[]>([])
/** 已选表单编码（不含 form: 前缀） */
const selectedFormCodes = ref<string[]>([])
/** 已选页面编码（不含 page: 前缀） */
const selectedPageCodes = ref<string[]>([])
/** 手工输入编码（如 form:a,page:b） */
const manualCodes = ref('')

/** 导出中 */
const exporting = ref(false)
/** 导出结果 */
const exportResult = ref<LowcodeExportPackage | null>(null)
/** 导出 JSON 预览文本 */
const exportJson = ref('')

/** 导入模式（默认新建） */
const importMode = ref<ImportMode>('NEW')
/** 导入包 JSON 文本 */
const importText = ref('')
/** 导入中 */
const importing = ref(false)
/** 导入校验错误提示 */
const importError = ref('')
/** 导入结果 */
const importResult = ref<LowcodeImportResult | null>(null)

/** 模板加载中 */
const templateLoading = ref(false)
/** 模板列表 */
const templates = ref<LowcodeTemplateDTO[]>([])
/** 模板预览弹窗可见性 */
const templatePreviewVisible = ref(false)
/** 当前预览的模板 */
const templatePreview = ref<LowcodeTemplateDTO | null>(null)

/** 导出结果摘要（表单/页面数量） */
const exportSummary = computed<string>(() => {
  const forms = exportResult.value?.forms?.length ?? 0
  const pages = exportResult.value?.pages?.length ?? 0
  return `表单 ${forms} 个，页面 ${pages} 个`
})

/** 导入结果冲突列表 */
const importConflicts = computed<string[]>(() => importResult.value?.conflicts ?? [])

/** 导入结果告警列表 */
const importWarnings = computed<string[]>(() => importResult.value?.warnings ?? [])

/** 模板预览弹窗标题 */
const templatePreviewTitle = computed<string>(() =>
  templatePreview.value?.name ? `模板预览 - ${templatePreview.value.name}` : '模板预览',
)

/** 模板预览 JSON 文本（格式化展示） */
const templatePreviewJson = computed<string>(() => formatJson(templatePreview.value?.schemaJson ?? ''))

/**
 * 从分页响应中提取列表数据（兼容直接返回数组的桩数据）。
 * @param response 列表响应
 * @returns 列表数据
 */
function extractList<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[]
  if (response && typeof response === 'object' && Array.isArray((response as { list?: unknown }).list)) {
    return (response as { list: T[] }).list
  }
  return []
}

/**
 * 格式化 JSON 文本（非法 JSON 原样返回）。
 * @param text JSON 文本
 * @returns 格式化后的文本
 */
function formatJson(text: string): string {
  if (!text) return ''
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

/** 加载可选表单与页面清单（单页 200 条，任一失败回退手工编码输入） */
async function loadSchemaOptions(): Promise<void> {
  listLoading.value = true
  listLoadFailed.value = false
  try {
    const [formResult, pageResult] = await Promise.allSettled([
      listFormSchemas({ page: 1, size: 200 }),
      listPageSchemas({ page: 1, size: 200 }),
    ])
    if (formResult.status === 'fulfilled') {
      formOptions.value = extractList<FormSchemaDTO>(formResult.value)
    } else {
      formOptions.value = []
      listLoadFailed.value = true
      showError(formResult.reason, '加载表单清单失败')
    }
    if (pageResult.status === 'fulfilled') {
      pageOptions.value = extractList<PageSchemaDTO>(pageResult.value)
    } else {
      pageOptions.value = []
      listLoadFailed.value = true
      showError(pageResult.reason, '加载页面清单失败')
    }
  } finally {
    listLoading.value = false
  }
}

/**
 * 解析手工输入的导出编码（支持逗号、分号、空白与换行分隔）。
 * @returns 去重后的编码列表
 */
function parseManualCodes(): string[] {
  return Array.from(
    new Set(
      manualCodes.value
        .split(/[\s,，;；]+/)
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    ),
  )
}

/**
 * 汇总导出编码（已选表单/页面 + 手工编码）。
 * @returns 合法编码列表与非法手工编码列表
 */
function collectExportCodes(): { codes: string[]; invalid: string[] } {
  const manual = parseManualCodes()
  const invalid = manual.filter((code) => !/^(form|page):.+$/.test(code))
  const codes = new Set<string>()
  for (const code of selectedFormCodes.value) codes.add(`form:${code}`)
  for (const code of selectedPageCodes.value) codes.add(`page:${code}`)
  for (const code of manual) {
    if (/^(form|page):.+$/.test(code)) codes.add(code)
  }
  return { codes: Array.from(codes), invalid }
}

/** 调用导出接口并展示 JSON 预览 */
async function handleExport(): Promise<void> {
  const { codes, invalid } = collectExportCodes()
  if (invalid.length > 0) {
    ElMessage.warning(`导出编码需以 form: 或 page: 开头：${invalid.join('、')}`)
    return
  }
  if (codes.length === 0) {
    ElMessage.warning('请选择或输入导出编码')
    return
  }
  exporting.value = true
  exportResult.value = null
  exportJson.value = ''
  try {
    const result = await exportLowcodeSchemas(codes)
    exportResult.value = result ?? {}
    exportJson.value = JSON.stringify(exportResult.value, null, 2)
    ElMessage.success('导出成功')
  } catch (error) {
    exportResult.value = null
    exportJson.value = ''
    showError(error, '导出低代码包失败')
  } finally {
    exporting.value = false
  }
}

/** 复制导出 JSON 到剪贴板 */
async function copyExportJson(): Promise<void> {
  if (!exportJson.value) return
  try {
    await navigator.clipboard.writeText(exportJson.value)
    ElMessage.success('已复制到剪贴板')
  } catch {
    ElMessage.error('复制失败，请手动复制')
  }
}

/** 下载导出 JSON 为本地文件 */
function downloadExportJson(): void {
  if (!exportJson.value) return
  const blob = new Blob([exportJson.value], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `lowcode-export-${Date.now()}.json`
  link.click()
  URL.revokeObjectURL(url)
}

/**
 * 导入校验失败处理：记录错误提示、清空旧结果并弹出警告。
 * @param message 错误提示
 * @returns 恒为 null，便于解析函数直接返回
 */
function failImportValidation(message: string): null {
  importError.value = message
  importResult.value = null
  ElMessage.warning(message)
  return null
}

/**
 * 解析并校验导入包 JSON 文本。
 * @returns 合法导出包对象；校验失败返回 null
 */
function parseImportPackage(): LowcodeExportPackage | null {
  const text = importText.value.trim()
  if (!text) return failImportValidation('请粘贴或上传导入 JSON')
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return failImportValidation('导入 JSON 格式非法，请检查后重试')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return failImportValidation('导入包必须是 JSON 对象')
  }
  const record = parsed as Record<string, unknown>
  if (record.forms !== undefined && !Array.isArray(record.forms)) {
    return failImportValidation('导入包 forms 字段必须是数组')
  }
  if (record.pages !== undefined && !Array.isArray(record.pages)) {
    return failImportValidation('导入包 pages 字段必须是数组')
  }
  if (record.forms === undefined && record.pages === undefined) {
    return failImportValidation('导入包缺少 forms 或 pages 字段')
  }
  return parsed as LowcodeExportPackage
}

/** 用户编辑导入文本时清除校验错误 */
function onImportTextInput(): void {
  importError.value = ''
}

/**
 * 读取所选 JSON 文件内容到导入文本框。
 * @param event 文件输入变更事件
 */
async function handleImportFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    importText.value = await file.text()
    importError.value = ''
    importResult.value = null
    ElMessage.success(`已加载文件 ${file.name}`)
  } catch (error) {
    showError(error, '读取 JSON 文件失败')
  } finally {
    input.value = ''
  }
}

/** 调用导入接口并按结果展示计数、冲突与告警（不自动发布） */
async function handleImport(): Promise<void> {
  const pkg = parseImportPackage()
  if (!pkg) return
  importing.value = true
  importError.value = ''
  try {
    const result = await importLowcodeSchemas({ mode: importMode.value, package: pkg })
    importResult.value = result ?? {}
    ElMessage.success('导入完成')
  } catch (error) {
    importResult.value = null
    showError(error, '导入低代码包失败')
  } finally {
    importing.value = false
  }
}

/** 清空导入文本、错误提示与结果 */
function clearImport(): void {
  importText.value = ''
  importError.value = ''
  importResult.value = null
}

/** 加载低代码内置模板清单 */
async function loadTemplates(): Promise<void> {
  templateLoading.value = true
  try {
    const result = await listLowcodeTemplates()
    templates.value = Array.isArray(result) ? result : []
  } catch (error) {
    templates.value = []
    showError(error, '加载低代码模板失败')
  } finally {
    templateLoading.value = false
  }
}

/**
 * 打开模板 JSON 预览弹窗。
 * @param row 模板行数据
 */
function openTemplatePreview(row: LowcodeTemplateDTO): void {
  templatePreview.value = row
  templatePreviewVisible.value = true
}

onMounted(() => {
  void loadSchemaOptions()
  void loadTemplates()
})
</script>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.tab-alert {
  margin-bottom: 16px;
}
.tab-toolbar {
  margin-bottom: 12px;
}
.export-result {
  margin-top: 16px;
}
.export-result__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.export-result__title {
  font-weight: 600;
}
.json-preview {
  margin: 0;
  padding: 12px;
  max-height: 420px;
  overflow: auto;
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
}
.file-input {
  width: 100%;
}
.import-result {
  margin-top: 16px;
}
.import-result__title {
  margin-bottom: 8px;
  font-weight: 600;
}
.import-result__ok {
  margin-top: 8px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.result-alert {
  margin-top: 12px;
}
.result-list {
  margin: 0;
  padding-left: 18px;
}
.template-preview-meta {
  display: flex;
  gap: 16px;
  margin-bottom: 8px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
</style>
