<!--
  搜索区渲染器
  ------------------------------------------------------------------
  由 schema.search 驱动：输入框 / 下拉 / 日期，加查询与重置按钮。
  自定义控件通过 #search-<prop> slot 提供。
-->
<template>
  <el-form v-if="fields.length" inline class="pro-search">
    <el-form-item v-for="f in fields" :key="f.prop" :label="f.label">
      <el-select
        v-if="f.control === 'select'"
        v-model="model[f.prop]"
        :placeholder="f.placeholder || `请选择${f.label}`"
        clearable
        :style="{ width: `${f.width ?? 180}px` }"
      >
        <el-option v-for="o in f.options ?? []" :key="String(o.value)" :label="o.label" :value="o.value" />
      </el-select>
      <el-date-picker
        v-else-if="f.control === 'date'"
        v-model="model[f.prop]"
        type="date"
        :placeholder="f.placeholder || `请选择${f.label}`"
        value-format="YYYY-MM-DD"
        clearable
        :style="{ width: `${f.width ?? 180}px` }"
      />
      <el-date-picker
        v-else-if="f.control === 'datetime'"
        v-model="model[f.prop]"
        type="datetime"
        :placeholder="f.placeholder || `请选择${f.label}`"
        value-format="YYYY-MM-DD HH:mm:ss"
        clearable
        :style="{ width: `${f.width ?? 200}px` }"
      />
      <slot v-else :name="`search-${f.prop}`">
        <el-input
          v-model="model[f.prop]"
          :placeholder="f.placeholder || `请输入${f.label}`"
          clearable
          :style="{ width: `${f.width ?? 180}px` }"
          @keyup.enter="emit('search')"
        />
      </slot>
    </el-form-item>
    <el-form-item>
      <el-button type="primary" :icon="Search" @click="emit('search')">查询</el-button>
      <el-button :icon="Refresh" @click="emit('reset')">重置</el-button>
    </el-form-item>
  </el-form>
</template>

<script setup lang="ts">
import { Refresh, Search } from '@element-plus/icons-vue'
import type { SearchField } from './schema'

defineProps<{
  /** 搜索项定义 */
  fields: SearchField[]
  /** 搜索条件对象（由 useCrudPage 提供） */
  model: Record<string, unknown>
}>()

const emit = defineEmits<{
  (e: 'search'): void
  (e: 'reset'): void
}>()
</script>

<style scoped>
.pro-search {
  margin-bottom: 8px;
}
</style>
