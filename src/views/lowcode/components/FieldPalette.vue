<!--
  低代码物料面板
  ------------------------------------------------------------------
  按 items 渲染可选控件按钮，点击后向上抛出 add(control)。
  通过 testidPrefix 复用：表单设计器 form-palette-*、页面设计器 page-palette-*。
-->
<template>
  <div class="designer-palette">
    <el-button
      v-for="item in paletteItems"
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
import { computed, onMounted, ref } from 'vue'
import type { FieldControl } from '@/components/pro/schema'
import { listLowcodeMaterials } from '@/api/lowcode'
import { FIELD_PALETTE } from '../designer-model'

/** 合法控件枚举（过滤注册表返回的未知控件） */
const VALID_CONTROLS: FieldControl[] = FIELD_PALETTE.map((item) => item.control)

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

/** 注册表加载的物料（失败时为空，回退内置清单） */
const remoteItems = ref<Array<{ control: FieldControl; label: string }>>([])

/** 合并后的物料清单：内置顺序优先，注册表同名物料覆盖标签，额外合法控件追加在后 */
const paletteItems = computed<Array<{ control: FieldControl; label: string }>>(() => {
  const base = props.items.map((item) => ({ ...item }))
  const byControl = new Map(base.map((item) => [item.control, item]))
  for (const remote of remoteItems.value) {
    const existing = byControl.get(remote.control)
    if (existing) {
      existing.label = remote.label
    } else {
      const added = { control: remote.control, label: remote.label }
      base.push(added)
      byControl.set(remote.control, added)
    }
  }
  return base
})

onMounted(async () => {
  try {
    const materials = await listLowcodeMaterials()
    const mapped: Array<{ control: FieldControl; label: string }> = []
    const seen = new Set<FieldControl>()
    for (const material of Array.isArray(materials) ? materials : []) {
      const control = material.control as FieldControl
      if (!VALID_CONTROLS.includes(control) || seen.has(control)) continue
      seen.add(control)
      mapped.push({ control, label: material.name || control })
    }
    remoteItems.value = mapped
  } catch {
    remoteItems.value = []
  }
})
</script>

<style scoped>
.designer-palette {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
