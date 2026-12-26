<!--
  低代码数据模型设计器
  ------------------------------------------------------------------
  提供数据模型（Data Model）的列表、新建/编辑、发布、删除、
  DDL 预览（MySQL / PostgreSQL）与 JSON 导出预览/复制能力。
  字段类型与关系类型按后端白名单约束：
  - 字段类型：string/text/number/decimal/boolean/date/datetime/json/enum
  - 关系类型：many-to-one/one-to-many
-->
<template>
  <div class="data-model-page">
    <el-card shadow="never">
      <div class="data-model-toolbar">
        <el-input
          v-model="query.keyword"
          data-testid="data-model-keyword"
          class="data-model-keyword"
          placeholder="搜索模型编码/名称"
          clearable
          @keyup.enter="onSearch"
        />
        <el-button data-testid="data-model-search" @click="onSearch">查询</el-button>
        <el-button type="primary" data-testid="data-model-create" @click="openCreate">新建模型</el-button>
        <el-button data-testid="data-model-app-template" @click="openAppTemplates">应用模板</el-button>
        <el-button data-testid="data-model-export" @click="onExport">导出 JSON</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe>
        <el-table-column prop="code" label="模型编码" min-width="140" />
        <el-table-column prop="name" label="模型名称" min-width="140" />
        <el-table-column prop="physicalTable" label="物理表" min-width="140" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="isPublished(row.status) ? 'success' : 'info'">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="version" label="版本" width="80" />
        <el-table-column label="操作" width="320" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" data-testid="data-model-edit" @click="openEdit(row)">编辑</el-button>
            <el-button link type="success" data-testid="data-model-publish" @click="onPublish(row)">发布</el-button>
            <el-button link type="primary" data-testid="data-model-ddl" @click="onPreviewDdl(row)">DDL 预览</el-button>
            <el-button link type="danger" data-testid="data-model-delete" @click="onDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <Pagination :total="total" @change="onPageChange" />
    </el-card>

    <!-- 新建/编辑弹窗 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.isEdit ? '编辑数据模型' : '新建数据模型'"
      width="960px"
      destroy-on-close
    >
      <el-form :model="form" label-width="100px" class="data-model-form">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="模型编码" required>
              <el-input v-model="form.code" data-testid="data-model-code" :disabled="dialog.isEdit" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="模型名称" required>
              <el-input v-model="form.name" data-testid="data-model-name" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="物理表名">
              <el-input v-model="form.physicalTable" data-testid="data-model-physical-table" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="描述">
              <el-input v-model="form.description" data-testid="data-model-description" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <div class="data-model-section">
        <div class="data-model-section__header">
          <span>字段定义</span>
          <el-button size="small" type="primary" data-testid="data-model-add-field" @click="addField"
            >添加字段</el-button
          >
        </div>
        <el-table :data="form.fields" border size="small">
          <el-table-column label="字段编码" min-width="130">
            <template #default="{ row }">
              <el-input v-model="row.fieldCode" size="small" data-testid="data-model-field-code" />
            </template>
          </el-table-column>
          <el-table-column label="名称" min-width="110">
            <template #default="{ row }">
              <el-input v-model="row.label" size="small" data-testid="data-model-field-label" />
            </template>
          </el-table-column>
          <el-table-column label="类型" width="130">
            <template #default="{ row }">
              <el-select v-model="row.type" size="small" data-testid="data-model-field-type">
                <el-option v-for="type in LOWCODE_DATA_MODEL_FIELD_TYPES" :key="type" :label="type" :value="type" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="长度" width="90">
            <template #default="{ row }">
              <el-input v-model.number="row.length" size="small" type="number" data-testid="data-model-field-length" />
            </template>
          </el-table-column>
          <el-table-column label="精度" width="90">
            <template #default="{ row }">
              <el-input
                v-model.number="row.precision"
                size="small"
                type="number"
                data-testid="data-model-field-precision"
              />
            </template>
          </el-table-column>
          <el-table-column label="可空" width="70">
            <template #default="{ row }">
              <el-checkbox v-model="row.nullable" />
            </template>
          </el-table-column>
          <el-table-column label="索引" width="70">
            <template #default="{ row }">
              <el-checkbox v-model="row.indexed" />
            </template>
          </el-table-column>
          <el-table-column label="枚举选项" min-width="130">
            <template #default="{ row }">
              <el-input
                :model-value="(row.enumOptions ?? []).join(',')"
                size="small"
                placeholder="逗号分隔"
                data-testid="data-model-field-enum"
                @update:model-value="(value: string) => onEnumOptionsChange(row, value)"
              />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="70">
            <template #default="{ $index }">
              <el-button link type="danger" data-testid="data-model-remove-field" @click="removeField($index)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="data-model-section">
        <div class="data-model-section__header">
          <span>关系定义</span>
          <el-button size="small" type="primary" data-testid="data-model-add-relation" @click="addRelation">
            添加关系
          </el-button>
        </div>
        <el-table :data="form.relations" border size="small">
          <el-table-column label="本模型字段" min-width="150">
            <template #default="{ row }">
              <el-input v-model="row.fieldCode" size="small" data-testid="data-model-relation-field" />
            </template>
          </el-table-column>
          <el-table-column label="目标模型编码" min-width="150">
            <template #default="{ row }">
              <el-input v-model="row.targetModelCode" size="small" data-testid="data-model-relation-target" />
            </template>
          </el-table-column>
          <el-table-column label="关系类型" width="160">
            <template #default="{ row }">
              <el-select v-model="row.relationType" size="small" data-testid="data-model-relation-type">
                <el-option v-for="type in LOWCODE_DATA_MODEL_RELATION_TYPES" :key="type" :label="type" :value="type" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="目标表名（可选）" min-width="150">
            <template #default="{ row }">
              <el-input
                v-model="row.targetTable"
                size="small"
                placeholder="跨包目标时填写"
                data-testid="data-model-relation-target-table"
              />
            </template>
          </el-table-column>
          <el-table-column label="展示字段（可选）" min-width="150">
            <template #default="{ row }">
              <el-input
                v-model="row.targetDisplayField"
                size="small"
                placeholder="many-to-one 展示列"
                data-testid="data-model-relation-display-field"
              />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="70">
            <template #default="{ $index }">
              <el-button link type="danger" data-testid="data-model-remove-relation" @click="removeRelation($index)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <template #footer>
        <el-button data-testid="data-model-cancel" @click="dialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="saving" data-testid="data-model-save" @click="onSave">保存</el-button>
      </template>
    </el-dialog>

    <!-- DDL 预览弹窗 -->
    <el-dialog v-model="ddlDialog.visible" title="DDL 预览" width="760px">
      <div class="data-model-ddl-block">
        <div class="data-model-ddl-block__title">MySQL</div>
        <el-input type="textarea" :rows="8" readonly :model-value="ddl.mysql" data-testid="data-model-ddl-mysql" />
      </div>
      <div class="data-model-ddl-block">
        <div class="data-model-ddl-block__title">PostgreSQL</div>
        <el-input
          type="textarea"
          :rows="8"
          readonly
          :model-value="ddl.postgresql"
          data-testid="data-model-ddl-postgresql"
        />
      </div>
    </el-dialog>

    <!-- 应用模板实例化弹窗 -->
    <el-dialog v-model="appTemplateDialog.visible" title="从应用模板实例化" width="560px">
      <el-form label-width="90px">
        <el-form-item label="应用模板">
          <el-select
            v-model="appTemplateDialog.selectedKey"
            data-testid="data-model-app-template-select"
            placeholder="请选择应用模板"
            style="width: 100%"
          >
            <el-option
              v-for="item in appTemplateDialog.templates"
              :key="item.key"
              :label="item.description ? `${item.name}（${item.key}）` : item.name"
              :value="item.key"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <el-empty
        v-if="!appTemplateDialog.loading && appTemplateDialog.templates.length === 0"
        description="暂无可用应用模板"
        :image-size="50"
      />
      <template #footer>
        <el-button data-testid="data-model-app-template-cancel" @click="appTemplateDialog.visible = false">
          取消
        </el-button>
        <el-button
          type="primary"
          :loading="appTemplateDialog.instantiating"
          :disabled="!appTemplateDialog.selectedKey"
          data-testid="data-model-app-template-instantiate"
          @click="onInstantiateAppTemplate"
        >
          实例化
        </el-button>
      </template>
    </el-dialog>

    <!-- 导出 JSON 预览弹窗 -->
    <el-dialog v-model="exportDialog.visible" title="导出 JSON 预览" width="760px">
      <el-input type="textarea" :rows="14" readonly :model-value="exportJson" data-testid="data-model-export-json" />
      <template #footer>
        <el-button data-testid="data-model-export-copy" @click="onCopyExport">复制</el-button>
        <el-button type="primary" @click="exportDialog.visible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
/**
 * 数据模型设计器页面脚本
 * - 列表：分页查询 + 关键字搜索
 * - 编辑：基础信息 + 字段动态表格 + 关系表格，保存时回传 lockVersion 作为乐观锁 version
 * - 动作：发布、删除、DDL 预览（MySQL/PostgreSQL）、导出 JSON 预览与复制
 */
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  LOWCODE_DATA_MODEL_FIELD_TYPES,
  LOWCODE_DATA_MODEL_RELATION_TYPES,
  createLowcodeDataModel,
  deleteLowcodeDataModel,
  exportLowcodeDataModels,
  getLowcodeDataModel,
  instantiateLowcodeAppTemplate,
  listLowcodeAppTemplates,
  listLowcodeDataModels,
  previewLowcodeDataModelDdl,
  publishLowcodeDataModel,
  updateLowcodeDataModel,
  type LowcodeDataModelDTO,
  type LowcodeDataModelFieldDTO,
  type LowcodeDataModelFieldType,
  type LowcodeDataModelRelationDTO,
  type LowcodeDataModelRelationType,
  type LowcodeDataModelRequest,
  type LowcodeTemplateDTO,
} from '@/api/lowcode'
import { showError } from '@/utils/request'

/** 编辑表单状态 */
interface DataModelFormState {
  /** 主键（编辑态） */
  id?: number | string
  /** 模型编码 */
  code: string
  /** 模型名称 */
  name: string
  /** 物理表名 */
  physicalTable: string
  /** 描述 */
  description: string
  /** 业务版本号 */
  version?: number
  /** 乐观锁版本号（保存时回传为 version） */
  lockVersion?: number
  /** 字段列表 */
  fields: LowcodeDataModelFieldDTO[]
  /** 关系列表 */
  relations: LowcodeDataModelRelationDTO[]
}

/** 创建空表单状态 */
function createEmptyForm(): DataModelFormState {
  return { code: '', name: '', physicalTable: '', description: '', fields: [], relations: [] }
}

/** 列表数据 */
const list = ref<LowcodeDataModelDTO[]>([])
/** 总记录数 */
const total = ref(0)
/** 列表加载中 */
const loading = ref(false)
/** 保存中 */
const saving = ref(false)
/** 查询条件 */
const query = reactive({ keyword: '', pageNum: 1, pageSize: 10 })
/** 编辑表单 */
const form = reactive<DataModelFormState>(createEmptyForm())
/** 新建/编辑弹窗状态 */
const dialog = reactive({ visible: false, isEdit: false })
/** DDL 预览内容 */
const ddl = reactive({ mysql: '', postgresql: '' })
/** DDL 预览弹窗状态 */
const ddlDialog = reactive({ visible: false })
/** 导出 JSON 文本 */
const exportJson = ref('')
/** 导出预览弹窗状态 */
const exportDialog = reactive({ visible: false })

/**
 * 判断状态是否为已发布。
 * @param status 状态值（0/1 或 DRAFT/PUBLISHED）
 * @returns 是否已发布
 */
function isPublished(status: unknown): boolean {
  return status === 1 || status === '1' || status === 'PUBLISHED' || status === 'published'
}

/**
 * 状态展示文案。
 * @param status 状态值
 * @returns 展示文本
 */
function statusLabel(status: unknown): string {
  if (status === undefined || status === null || status === '') return '-'
  return isPublished(status) ? '已发布' : '草稿'
}

/**
 * 用模型数据重置编辑表单（缺省为空表单）。
 * @param model 模型 DTO
 */
function resetForm(model?: LowcodeDataModelDTO): void {
  const next = createEmptyForm()
  if (model) {
    next.id = model.id
    next.code = model.code ?? ''
    next.name = model.name ?? ''
    next.physicalTable = model.physicalTable ?? ''
    next.description = model.description ?? ''
    next.version = model.version
    next.lockVersion = model.lockVersion
    next.fields = (model.fields ?? []).map((field, index) => ({ ...field, sort: field.sort ?? index }))
    next.relations = (model.relations ?? []).map((relation) => ({ ...relation }))
  }
  Object.assign(form, next)
  form.fields = next.fields
  form.relations = next.relations
}

/** 拉取模型列表 */
async function fetchList(): Promise<void> {
  loading.value = true
  try {
    const res = await listLowcodeDataModels({
      keyword: query.keyword.trim() || undefined,
      pageNum: query.pageNum,
      pageSize: query.pageSize,
    })
    const rows = res?.records ?? res?.list ?? []
    list.value = Array.isArray(rows) ? rows : []
    total.value = typeof res?.total === 'number' ? res.total : list.value.length
  } catch (error) {
    showError(error)
  } finally {
    loading.value = false
  }
}

/** 关键字查询（回到第一页） */
function onSearch(): void {
  query.pageNum = 1
  void fetchList()
}

/**
 * 分页变化回调。
 * @param page 页码
 * @param size 每页条数
 */
function onPageChange(page: number, size: number): void {
  query.pageNum = page
  query.pageSize = size
  void fetchList()
}

/** 打开新建弹窗 */
function openCreate(): void {
  resetForm()
  dialog.isEdit = false
  dialog.visible = true
}

/**
 * 打开编辑弹窗：按主键拉取最新详情（含 lockVersion 与字段/关系）。
 * @param row 列表行
 */
async function openEdit(row: LowcodeDataModelDTO): Promise<void> {
  try {
    const detail = row?.id ? await getLowcodeDataModel(row.id) : row
    resetForm(detail ?? row)
    dialog.isEdit = true
    dialog.visible = true
  } catch (error) {
    showError(error)
  }
}

/** 新增一个空字段行 */
function addField(): void {
  form.fields.push({
    fieldCode: '',
    label: '',
    type: 'string',
    length: undefined,
    precision: undefined,
    nullable: true,
    defaultValue: undefined,
    enumOptions: [],
    indexed: false,
    sort: form.fields.length,
  })
}

/**
 * 删除指定下标的字段行。
 * @param index 字段下标
 */
function removeField(index: number): void {
  if (index < 0 || index >= form.fields.length) return
  form.fields.splice(index, 1)
}

/**
 * 枚举选项输入：按逗号拆分并去空。
 * @param row 字段行
 * @param value 输入文本
 */
function onEnumOptionsChange(row: LowcodeDataModelFieldDTO, value: string): void {
  row.enumOptions = value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '')
}

/** 新增一个空关系行 */
function addRelation(): void {
  form.relations.push({ fieldCode: '', targetModelCode: '', relationType: 'many-to-one' })
}

/**
 * 删除指定下标的关系行。
 * @param index 关系下标
 */
function removeRelation(index: number): void {
  if (index < 0 || index >= form.relations.length) return
  form.relations.splice(index, 1)
}

/**
 * 归一化数值输入（空串/NaN 转为 undefined）。
 * @param value 原始值
 * @returns 数值或 undefined
 */
function normalizeNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return undefined
}

/**
 * 归一化字段类型（非白名单回落 string）。
 * @param type 原始类型
 * @returns 合法字段类型
 */
function normalizeFieldType(type: unknown): LowcodeDataModelFieldType {
  return (LOWCODE_DATA_MODEL_FIELD_TYPES as readonly string[]).includes(String(type))
    ? (type as LowcodeDataModelFieldType)
    : 'string'
}

/**
 * 归一化关系类型（非白名单回落 many-to-one）。
 * @param type 原始类型
 * @returns 合法关系类型
 */
function normalizeRelationType(type: unknown): LowcodeDataModelRelationType {
  return (LOWCODE_DATA_MODEL_RELATION_TYPES as readonly string[]).includes(String(type))
    ? (type as LowcodeDataModelRelationType)
    : 'many-to-one'
}

/**
 * 构造保存请求体（过滤空字段/空关系并归一化数值）。
 * @returns 请求体
 */
function buildPayload(): LowcodeDataModelRequest {
  const fields = form.fields.map((field, index) => ({
    fieldCode: field.fieldCode.trim(),
    label: field.label?.trim() || field.fieldCode.trim(),
    type: normalizeFieldType(field.type),
    length: normalizeNumber(field.length),
    precision: normalizeNumber(field.precision),
    nullable: field.nullable !== false,
    defaultValue:
      field.defaultValue === undefined || field.defaultValue === '' ? undefined : String(field.defaultValue),
    enumOptions: Array.isArray(field.enumOptions) ? field.enumOptions : [],
    indexed: field.indexed === true,
    sort: index,
  }))
  const relations = form.relations
    .map((relation) => ({
      fieldCode: relation.fieldCode.trim(),
      targetModelCode: relation.targetModelCode.trim(),
      relationType: normalizeRelationType(relation.relationType),
      ...(relation.targetTable?.trim() ? { targetTable: relation.targetTable.trim() } : {}),
      ...(relation.targetDisplayField?.trim() ? { targetDisplayField: relation.targetDisplayField.trim() } : {}),
    }))
    .filter((relation) => relation.fieldCode !== '' && relation.targetModelCode !== '')
  const payload: LowcodeDataModelRequest = {
    code: form.code.trim(),
    name: form.name.trim(),
    physicalTable: form.physicalTable.trim() || undefined,
    description: form.description.trim() || undefined,
    fields,
    relations,
  }
  if (dialog.isEdit && form.lockVersion !== undefined) {
    payload.version = form.lockVersion
  }
  return payload
}

/** 应用模板实例化弹窗状态 */
const appTemplateDialog = reactive<{
  visible: boolean
  loading: boolean
  instantiating: boolean
  selectedKey: string
  templates: LowcodeTemplateDTO[]
}>({
  visible: false,
  loading: false,
  instantiating: false,
  selectedKey: '',
  templates: [],
})

/** 打开应用模板弹窗并加载模板列表 */
async function openAppTemplates(): Promise<void> {
  appTemplateDialog.selectedKey = ''
  appTemplateDialog.visible = true
  appTemplateDialog.loading = true
  try {
    appTemplateDialog.templates = await listLowcodeAppTemplates()
  } catch (error) {
    showError(error)
  } finally {
    appTemplateDialog.loading = false
  }
}

/** 按选中的应用模板一键实例化模型、表单与页面 */
async function onInstantiateAppTemplate(): Promise<void> {
  const key = appTemplateDialog.selectedKey
  if (!key) {
    ElMessage.warning('请选择应用模板')
    return
  }
  appTemplateDialog.instantiating = true
  try {
    const result = await instantiateLowcodeAppTemplate(key)
    ElMessage.success(
      `已实例化模板：模型 ${result.models?.length ?? 0} 个、表单 ${result.forms?.length ?? 0} 个、页面 ${result.pages?.length ?? 0} 个`,
    )
    appTemplateDialog.visible = false
    await fetchList()
  } catch (error) {
    showError(error)
  } finally {
    appTemplateDialog.instantiating = false
  }
}

/** 保存模型（新建或更新） */
async function onSave(): Promise<void> {
  if (form.code.trim() === '') {
    ElMessage.warning('请输入模型编码')
    return
  }
  if (form.name.trim() === '') {
    ElMessage.warning('请输入模型名称')
    return
  }
  if (form.fields.some((field) => field.fieldCode.trim() === '')) {
    ElMessage.warning('字段编码不能为空')
    return
  }
  saving.value = true
  try {
    const payload = buildPayload()
    if (dialog.isEdit && form.id !== undefined) {
      await updateLowcodeDataModel(form.id, payload)
      ElMessage.success('数据模型已更新')
    } else {
      await createLowcodeDataModel(payload)
      ElMessage.success('数据模型已创建')
    }
    dialog.visible = false
    await fetchList()
  } catch (error) {
    showError(error)
  } finally {
    saving.value = false
  }
}

/**
 * 发布模型。
 * @param row 列表行
 */
async function onPublish(row: LowcodeDataModelDTO): Promise<void> {
  try {
    await publishLowcodeDataModel(row.id)
    ElMessage.success('数据模型已发布')
    await fetchList()
  } catch (error) {
    showError(error)
  }
}

/**
 * 删除模型（二次确认后调用删除接口）。
 * @param row 列表行
 */
async function onDelete(row: LowcodeDataModelDTO): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认删除数据模型「${row.name || row.code}」？此操作不可撤销。`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  try {
    await deleteLowcodeDataModel(row.id)
    ElMessage.success('数据模型已删除')
    await fetchList()
  } catch (error) {
    showError(error)
  }
}

/**
 * 打开 DDL 预览弹窗。
 * @param row 列表行
 */
async function onPreviewDdl(row: LowcodeDataModelDTO): Promise<void> {
  try {
    const res = await previewLowcodeDataModelDdl(row.id)
    ddl.mysql = res?.mysql ?? ''
    ddl.postgresql = res?.postgresql ?? ''
    ddlDialog.visible = true
  } catch (error) {
    showError(error)
  }
}

/** 导出 JSON 并打开预览弹窗 */
async function onExport(): Promise<void> {
  try {
    const res = await exportLowcodeDataModels()
    exportJson.value = JSON.stringify(res ?? { models: [] }, null, 2)
    exportDialog.visible = true
  } catch (error) {
    showError(error)
  }
}

/** 复制导出 JSON 到剪贴板 */
async function onCopyExport(): Promise<void> {
  try {
    await navigator.clipboard.writeText(exportJson.value)
    ElMessage.success('已复制到剪贴板')
  } catch {
    ElMessage.warning('复制失败，请手动复制')
  }
}

onMounted(() => {
  void fetchList()
})

defineExpose({
  fetchList,
  onSearch,
  onPageChange,
  openCreate,
  openEdit,
  addField,
  removeField,
  addRelation,
  removeRelation,
  onSave,
  onPublish,
  onDelete,
  onPreviewDdl,
  onExport,
  onCopyExport,
  list,
  total,
  query,
  form,
  dialog,
  ddl,
  ddlDialog,
  exportJson,
  exportDialog,
})
</script>

<style scoped>
.data-model-page {
  padding: 16px;
}
.data-model-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  align-items: center;
}
.data-model-keyword {
  width: 240px;
}
.data-model-section {
  margin-top: 16px;
}
.data-model-section__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-weight: 600;
}
.data-model-ddl-block {
  margin-bottom: 12px;
}
.data-model-ddl-block__title {
  margin-bottom: 4px;
  font-weight: 600;
}
</style>
