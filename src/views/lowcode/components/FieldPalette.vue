<!--
  低代码物料面板
  ------------------------------------------------------------------
  按 items 渲染可选控件按钮，点击后向上抛出 add(control)。
  通过 testidPrefix 复用：表单设计器 form-palette-*、页面设计器 page-palette-*。
-->
<template>
  <div class="designer-palette">
    <el-button
      v-for="item in props.items"
      :key="item.control"
      size="small"
      :data-testid="`${props.testidPrefix}-${item.control}`"
      @click="emit('add', item.control)"
    >
      {{ item.label }}
    </el-button>
  </div>
</template>

<script setup lang="ts">
import type { FieldControl } from '@/components/pro/schema'
import { FIELD_PALETTE } from '../designer-model'

const props = withDefaults(
  defineProps<{
    /** 物料清单，缺省使用设计器内置 FIELD_PALETTE */
    items?: Array<{ control: FieldControl; label: string }>
    /** testid 前缀（生成 `${prefix}-${control}`） */
    testidPrefix?: string
  }>(),
  {
    items: () => FIELD_PALETTE,
    testidPrefix: 'field-palette',
  },
)

const emit = defineEmits<{
  /** 点击物料时抛出控件类型 */
  add: [control: FieldControl]
}>()
</script>

<style scoped>
.designer-palette {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
