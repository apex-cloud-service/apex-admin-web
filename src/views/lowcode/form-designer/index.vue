<!--
  低代码表单设计器
  ------------------------------------------------------------------
  支持三种进入方式：
  - /lowcode/form-designer?id={id}：按主键加载表单元数据
  - /lowcode/form-designer?code={code}：按编码加载表单元数据
  - 无参数：从表单列表选择已有表单，或直接填写新建
  编辑内容：code / name / description / schemaJson；
  schemaJson 按后端白名单实时校验（deserializeFormSchema），并展示字段预览摘要。
  保存复用 updateFormSchema / createFormSchema，发布调用 publishFormSchema。
-->
<template>
  <div class="form-designer">
    <el-page-header title="表单设计器" @back="goBack">
      <template #content>
        <span class="form-designer__title">{{ form.name || '未命名表单' }}</span>
        <el-tag v-if="currentId" class="form-designer__tag" :type="form.status === 1 ? 'success' : 'info'">
          {{ form.status === 1 ? '已发布' : '草稿' }}
        </el-tag>
      </template>
      <template #extra>
        <div class="form-designer__actions">
          <el-select
            v-model="selectedId"
            class="form-designer__select"
            placeholder="选择已有表单"
            clearable
            @change="onSelectExisting"
          >
            <el-option v-for="item in options" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
          <el-button :loading="saving" @click="save">保存</el-button>
          <el-button type="success" :loading="publishing" :disabled="!currentId" @click="publish">
            发布
          </el-button>
        </div>
      </template>
    </el-page-header>

    <el-alert
      v-if="loadError"
      data-testid="form-designer-load-error"
      class="form-designer__alert"
      type="error"
      :closable="false"
      show-icon
      title="加载表单失败"
      :description="loadError"
    />

    <el-row :gutter="16">
      <el-col :span="14">
        <el-form :model="form" label-width="100px" class="form-designer__form">
          <el-form-item label="表单编码">
            <el-input v-model="form.code" placeholder="如 customer_form" :disabled="Boolean(currentId)" />
          </el-form-item>
          <el-form-item label="表单名称">
            <el-input v-model="form.name" placeholder="如 客户信息" />
          </el-form-item>
          <el-form-item label="描述">
            <el-input v-model="form.description" type="textarea" :rows="2" placeholder="表单用途说明" />
          </el-form-item>
          <el-form-item label="Schema JSON">
            <el-input
              v-model="form.schemaJson"
              data-testid="form-designer-schema"
              type="textarea"
              :rows="16"
              placeholder='{"title":"客户信息","form":[]}'
            />
          </el-form-item>
        </el-form>
      </el-col>
      <el-col :span="10">
        <div class="form-designer__preview">
          <div class="form-designer__preview-title">字段预览</div>
          <el-alert
            v-if="parseError"
            data-testid="form-designer-parse-error"
            type="error"
            :closable="false"
            show-icon
            title="Schema 校验失败"
            :description="parseError"
          />
          <template v-else-if="parsedData">
            <div class="form-designer__preview-name">
              {{ parsedData.title || '未命名表单' }}（{{ parsedData.form.length }} 个字段）
            </div>
            <el-empty v-if="parsedData.form.length === 0" description="暂无字段" :image-size="60" />
            <el-descriptions v-else :column="1" border size="small">
              <el-descriptions-item
                v-for="field in parsedData.form"
                :key="field.prop"
                :label="field.label"
              >
                <span>{{ field.prop }}</span>
                <el-tag class="form-designer__field-tag" size="small">{{ field.control }}</el-tag>
                <el-tag
                  v-if="isRequired(field)"
                  class="form-designer__field-tag"
                  size="small"
                  type="danger"
                >
                  必填
                </el-tag>
              </el-descriptions-item>
            </el-descriptions>
          </template>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  createFormSchema,
  getFormSchema,
  getFormSchemaByCode,
  listFormSchemas,
  publishFormSchema,
  updateFormSchema,
  type FormSchemaDTO,
  type FormSchemaRequest,
} from '@/api/lowcode'
import {
  deserializeFormSchema,
  type FormSchemaJson,
} from '@/components/pro/schema'

const route = useRoute()
const router = useRouter()

/** 设计器可编辑状态 */
const form = reactive({
  code: '',
  name: '',
  description: '',
  schemaJson: '{"title":"新建表单","form":[]}',
  status: 0,
})

/** 当前表单主键；0 表示尚未保存的新建态 */
const currentId = ref(0)
/** 列表选择器数据源 */
const options = ref<FormSchemaDTO[]>([])
/** 列表选中的主键 */
const selectedId = ref<number | undefined>(undefined)
/** 当前已保存表单的乐观锁版本号（编辑态更新时回传） */
const currentLockVersion = ref<number | undefined>(undefined)
const saving = ref(false)
const publishing = ref(false)
const loadError = ref('')

/** 解析结果 */
const parsed = computed<{ data: FormSchemaJson | null; error: string }>(() => {
  try {
    return { data: deserializeFormSchema(form.schemaJson), error: '' }
  } catch (error) {
    return { data: null, error: error instanceof Error ? error.message : String(error) }
  }
})
/** 解析错误文案 */
const parseError = computed(() => parsed.value.error)
/** 解析成功结果 */
const parsedData = computed(() => parsed.value.data)

/** 字段是否必填（rules 中存在 required） */
function isRequired(field: { rules?: Array<{ required?: boolean }> }): boolean {
  return (field.rules ?? []).some((rule) => rule.required === true)
}

/** 用后端 DTO 回填设计器状态 */
function fill(dto: FormSchemaDTO): void {
  currentId.value = dto.id
  selectedId.value = dto.id
  form.code = dto.code
  form.name = dto.name
  form.description = dto.description ?? ''
  form.schemaJson = dto.schemaJson
  form.status = dto.status
  currentLockVersion.value = dto.lockVersion
}

/** 新建空白草稿（未保存） */
function resetBlank(): void {
  currentId.value = 0
  selectedId.value = undefined
  currentLockVersion.value = undefined
  form.code = ''
  form.name = ''
  form.description = ''
  form.schemaJson = '{"title":"新建表单","form":[]}'
  form.status = 0
}

/** 加载表单列表供选择器展示 */
async function loadOptions(): Promise<void> {
  try {
    const res = await listFormSchemas({ page: 1, size: 100 })
    options.value = res.list ?? []
  } catch {
    options.value = []
  }
}

/** 选择已有表单后加载详情 */
async function onSelectExisting(id: number | undefined): Promise<void> {
  if (id === undefined || id === null) {
    resetBlank()
    return
  }
  try {
    fill(await getFormSchema(id))
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : String(error)
  }
}

/** 初始加载：按 id / code 拉取，缺省展示列表选择器与新建态 */
async function init(): Promise<void> {
  const idParam = typeof route.query.id === 'string' ? route.query.id : ''
  const codeParam = typeof route.query.code === 'string' ? route.query.code : ''
  await loadOptions()
  if (idParam !== '') {
    try {
      fill(await getFormSchema(Number(idParam)))
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : String(error)
    }
    return
  }
  if (codeParam !== '') {
    try {
      fill(await getFormSchemaByCode(codeParam))
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : String(error)
    }
  }
}

/** 保存（新建走 create，编辑走 update），保存前校验字段与 schemaJson */
async function save(): Promise<void> {
  if (form.code.trim() === '') {
    ElMessage.warning('请输入表单编码')
    return
  }
  if (form.name.trim() === '') {
    ElMessage.warning('请输入表单名称')
    return
  }
  if (!parsedData.value) {
    ElMessage.error(parseError.value || 'schemaJson 校验失败')
    return
  }
  const payload: FormSchemaRequest = {
    code: form.code.trim(),
    name: form.name.trim(),
    description: form.description,
    schemaJson: form.schemaJson,
  }
  if (currentId.value > 0) payload.version = currentLockVersion.value
  saving.value = true
  try {
    const saved = currentId.value > 0
      ? await updateFormSchema(currentId.value, payload)
      : await createFormSchema(payload)
    if (saved) fill(saved)
    ElMessage.success('表单已保存')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存表单失败')
  } finally {
    saving.value = false
  }
}

/** 发布当前已保存表单 */
async function publish(): Promise<void> {
  if (currentId.value <= 0) {
    ElMessage.warning('请先保存表单')
    return
  }
  publishing.value = true
  try {
    const published = await publishFormSchema(currentId.value)
    if (published) fill(published)
    ElMessage.success('表单已发布')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '发布表单失败')
  } finally {
    publishing.value = false
  }
}

/** 返回表单管理列表 */
function goBack(): void {
  void router.push('/lowcode/form')
}

onMounted(() => void init())
</script>

<style scoped>
.form-designer__title {
  font-weight: 600;
}
.form-designer__tag {
  margin-left: 8px;
}
.form-designer__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.form-designer__select {
  width: 200px;
}
.form-designer__alert {
  margin: 12px 0;
}
.form-designer__form {
  margin-top: 12px;
}
.form-designer__preview {
  margin-top: 12px;
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
}
.form-designer__preview-title {
  margin-bottom: 8px;
  font-weight: 600;
}
.form-designer__preview-name {
  margin-bottom: 8px;
  color: var(--el-text-color-secondary);
}
.form-designer__field-tag {
  margin-left: 6px;
}
</style>
