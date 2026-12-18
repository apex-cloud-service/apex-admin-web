<!--
  低代码页面渲染入口
  ------------------------------------------------------------------
  由动态路由按已发布页面的 routePath 注册而来：
  - 页面编码取自 route.meta.pageCode（缺省回退 query.code）
  - 通过 getPageSchemaByCode 拉取已发布页面元数据
  - 交给 SchemaPage 按白名单反序列化渲染（只读预览，不发起业务数据请求）
-->
<template>
  <div class="lowcode-render">
    <el-alert
      v-if="!pageCode"
      data-testid="lowcode-render-missing"
      type="error"
      :closable="false"
      show-icon
      title="缺少页面编码"
      description="未在路由元数据或查询参数中找到页面编码（pageCode / code）。"
    />
    <el-alert
      v-else-if="loading"
      data-testid="lowcode-render-loading"
      type="info"
      :closable="false"
      show-icon
      title="正在加载页面元数据..."
    />
    <el-alert
      v-else-if="errorMessage"
      data-testid="lowcode-render-error"
      type="error"
      :closable="false"
      show-icon
      title="页面加载失败"
      :description="errorMessage"
    />
    <SchemaPage
      v-else-if="schemaJson"
      :key="pageCode"
      :schema-json="schemaJson"
      preview
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import SchemaPage from '@/components/pro/SchemaPage.vue'
import { getPageSchemaByCode, type PageSchemaDTO } from '@/api/lowcode'

const route = useRoute()

/** 页面编码：优先路由元数据（动态注册时写入），其次查询参数 */
const pageCode = computed<string>(() => {
  const metaCode = route.meta?.pageCode
  const queryCode = route.query?.code
  if (typeof metaCode === 'string' && metaCode !== '') return metaCode
  if (typeof queryCode === 'string' && queryCode !== '') return queryCode
  return ''
})

/** 加载中标记 */
const loading = ref(false)
/** 错误信息 */
const errorMessage = ref('')
/** 已发布页面元数据 */
const detail = ref<PageSchemaDTO | null>(null)

/** schemaJson 原文 */
const schemaJson = computed(() => detail.value?.schemaJson ?? '')

/**
 * 按页面编码加载已发布页面。
 * @param code 页面编码
 */
async function load(code: string): Promise<void> {
  if (code === '') {
    detail.value = null
    errorMessage.value = ''
    return
  }
  loading.value = true
  errorMessage.value = ''
  detail.value = null
  try {
    detail.value = await getPageSchemaByCode(code)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : String(error)
  } finally {
    loading.value = false
  }
}

watch(pageCode, (code) => void load(code), { immediate: true })
</script>
