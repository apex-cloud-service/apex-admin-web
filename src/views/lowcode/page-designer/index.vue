<!--
  低代码页面设计器
  ------------------------------------------------------------------
  支持三种进入方式：
  - /lowcode/page-designer?id={id}：按主键加载页面元数据
  - /lowcode/page-designer?code={code}：按编码加载页面元数据
  - 无参数：从页面列表选择已有页面，或直接填写新建
  编辑内容：code / name / routePath / icon / perms / description / schemaJson；
  schemaJson 按后端白名单实时校验（deserializePageSchema），右侧以 SchemaPage 预览模式渲染。
  保存复用 updatePageSchema / createPageSchema，发布调用 publishPageSchema。
-->
<template>
  <div class="page-designer">
    <el-page-header title="页面设计器" @back="goBack">
      <template #content>
        <span class="page-designer__title">{{ form.name || '未命名页面' }}</span>
        <el-tag v-if="currentId" class="page-designer__tag" :type="form.status === 1 ? 'success' : 'info'">
          {{ form.status === 1 ? '已发布' : '草稿' }}
        </el-tag>
      </template>
      <template #extra>
        <div class="page-designer__actions">
          <el-select
            v-model="selectedId"
            class="page-designer__select"
            placeholder="选择已有页面"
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
      data-testid="page-designer-load-error"
      class="page-designer__alert"
      type="error"
      :closable="false"
      show-icon
      title="加载页面失败"
      :description="loadError"
    />

    <el-row :gutter="16">
      <el-col :span="12">
        <el-form :model="form" label-width="100px" class="page-designer__form">
          <el-form-item label="页面编码">
            <el-input v-model="form.code" placeholder="如 customer_page" :disabled="Boolean(currentId)" />
          </el-form-item>
          <el-form-item label="页面名称">
            <el-input v-model="form.name" placeholder="如 客户列表" />
          </el-form-item>
          <el-form-item label="路由路径">
            <el-input v-model="form.routePath" placeholder="如 /lowcode/render/customer_page" />
          </el-form-item>
          <el-form-item label="图标">
            <el-input v-model="form.icon" placeholder="Element Plus 图标名" />
          </el-form-item>
          <el-form-item label="权限码">
            <el-input v-model="form.perms" placeholder="如 lowcode:page:read" />
          </el-form-item>
          <el-form-item label="描述">
            <el-input v-model="form.description" type="textarea" :rows="2" placeholder="页面用途说明" />
          </el-form-item>
          <el-form-item label="Schema JSON">
            <el-input
              v-model="form.schemaJson"
              data-testid="page-designer-schema"
              type="textarea"
              :rows="14"
              placeholder='{"title":"客户列表","columns":[],"form":[]}'
            />
          </el-form-item>
        </el-form>
      </el-col>
      <el-col :span="12">
        <div class="page-designer__preview">
          <div class="page-designer__preview-title">页面预览</div>
          <el-alert
            v-if="parseError"
            data-testid="page-designer-parse-error"
            type="error"
            :closable="false"
            show-icon
            title="Schema 校验失败"
            :description="parseError"
          />
          <SchemaPage v-else :schema-json="form.schemaJson" preview />
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import SchemaPage from '@/components/pro/SchemaPage.vue'
import {
  createPageSchema,
  getPageSchema,
  getPageSchemaByCode,
  listPageSchemas,
  publishPageSchema,
  updatePageSchema,
  type PageSchemaDTO,
  type PageSchemaRequest,
} from '@/api/lowcode'
import { deserializePageSchema } from '@/components/pro/schema'

const route = useRoute()
const router = useRouter()

/** 设计器可编辑状态 */
const form = reactive({
  code: '',
  name: '',
  routePath: '',
  icon: '',
  perms: '',
  description: '',
  schemaJson: '{"title":"新建页面","columns":[],"form":[]}',
  status: 0,
})

/** 当前页面主键；0 表示尚未保存的新建态 */
const currentId = ref(0)
/** 列表选择器数据源 */
const options = ref<PageSchemaDTO[]>([])
/** 列表选中的主键 */
const selectedId = ref<number | undefined>(undefined)
/** 当前已保存页面的乐观锁版本号（编辑态更新时回传） */
const currentLockVersion = ref<number | undefined>(undefined)
const saving = ref(false)
const publishing = ref(false)
const loadError = ref('')

/** schemaJson 解析错误（空串表示合法） */
const parseError = computed<string>(() => {
  try {
    deserializePageSchema(form.schemaJson)
    return ''
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
})

/** 用后端 DTO 回填设计器状态 */
function fill(dto: PageSchemaDTO): void {
  currentId.value = dto.id
  selectedId.value = dto.id
  form.code = dto.code
  form.name = dto.name
  form.routePath = dto.routePath ?? ''
  form.icon = dto.icon ?? ''
  form.perms = dto.perms ?? ''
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
  form.routePath = ''
  form.icon = ''
  form.perms = ''
  form.description = ''
  form.schemaJson = '{"title":"新建页面","columns":[],"form":[]}'
  form.status = 0
}

/** 加载页面列表供选择器展示 */
async function loadOptions(): Promise<void> {
  try {
    const res = await listPageSchemas({ page: 1, size: 100 })
    options.value = res.list ?? []
  } catch {
    options.value = []
  }
}

/** 选择已有页面后加载详情 */
async function onSelectExisting(id: number | undefined): Promise<void> {
  if (id === undefined || id === null) {
    resetBlank()
    return
  }
  try {
    fill(await getPageSchema(id))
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
      fill(await getPageSchema(Number(idParam)))
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : String(error)
    }
    return
  }
  if (codeParam !== '') {
    try {
      fill(await getPageSchemaByCode(codeParam))
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : String(error)
    }
  }
}

/** 保存（新建走 create，编辑走 update），保存前校验字段与 schemaJson */
async function save(): Promise<void> {
  if (form.code.trim() === '') {
    ElMessage.warning('请输入页面编码')
    return
  }
  if (form.name.trim() === '') {
    ElMessage.warning('请输入页面名称')
    return
  }
  if (parseError.value !== '') {
    ElMessage.error(parseError.value || 'schemaJson 校验失败')
    return
  }
  const payload: PageSchemaRequest = {
    code: form.code.trim(),
    name: form.name.trim(),
    routePath: form.routePath,
    icon: form.icon,
    perms: form.perms,
    description: form.description,
    schemaJson: form.schemaJson,
  }
  if (currentId.value > 0) payload.version = currentLockVersion.value
  saving.value = true
  try {
    const saved = currentId.value > 0
      ? await updatePageSchema(currentId.value, payload)
      : await createPageSchema(payload)
    if (saved) fill(saved)
    ElMessage.success('页面已保存')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存页面失败')
  } finally {
    saving.value = false
  }
}

/** 发布当前已保存页面 */
async function publish(): Promise<void> {
  if (currentId.value <= 0) {
    ElMessage.warning('请先保存页面')
    return
  }
  publishing.value = true
  try {
    const published = await publishPageSchema(currentId.value)
    if (published) fill(published)
    ElMessage.success('页面已发布')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '发布页面失败')
  } finally {
    publishing.value = false
  }
}

/** 返回页面管理列表 */
function goBack(): void {
  void router.push('/lowcode/page')
}

onMounted(() => void init())
</script>

<style scoped>
.page-designer__title {
  font-weight: 600;
}
.page-designer__tag {
  margin-left: 8px;
}
.page-designer__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.page-designer__select {
  width: 200px;
}
.page-designer__alert {
  margin: 12px 0;
}
.page-designer__form {
  margin-top: 12px;
}
.page-designer__preview {
  margin-top: 12px;
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
}
.page-designer__preview-title {
  margin-bottom: 8px;
  font-weight: 600;
}
</style>
