<!--
  表格渲染器
  ------------------------------------------------------------------
  由 schema.columns 驱动，内置三种 format：
  - default：原值直出
  - status：按 statusMap 渲染 el-tag
  - datetime：格式化时间
  自定义列通过 #col-<slot> slot 提供（列定义里写 slot: 'xxx'）。
  操作列由 rowActions 驱动，按权限码与行状态过滤。
-->
<template>
  <el-table v-loading="loading" :data="rows" border stripe>
    <el-table-column
      v-for="col in columns"
      :key="col.prop"
      :prop="col.prop"
      :label="col.label"
      :width="col.width"
      :min-width="col.minWidth"
      :fixed="col.fixed"
      :show-overflow-tooltip="col.showOverflowTooltip"
    >
      <template #default="{ row }">
        <slot v-if="col.slot" :name="`col-${col.slot}`" :row="row" />
        <template v-else-if="col.format === 'status'">
          <el-tag :type="statusTagType(row[col.prop])">{{ statusLabel(row[col.prop]) }}</el-tag>
        </template>
        <template v-else-if="col.format === 'datetime'">
          {{ formatDateTime(row[col.prop]) }}
        </template>
        <template v-else>{{ row[col.prop] }}</template>
      </template>
    </el-table-column>

    <el-table-column v-if="visibleActions.length" label="操作" :width="actionWidth" fixed="right">
      <template #default="{ row }">
        <template v-for="act in visibleActions" :key="act.key">
          <!-- 下拉形态：菜单项按行数据动态过滤（如租户生命周期动作） -->
          <el-dropdown
            v-if="act.items && act.items.length"
            trigger="click"
            @command="(cmd: string) => emit('action', cmd, row)"
          >
            <el-button link :type="act.type ?? 'primary'" v-permission="act.permission">
              {{ act.label }}
              <el-icon class="el-icon--right"><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="item in visibleItems(act, row)"
                  :key="item.key"
                  :command="item.key"
                  :divided="item.divided"
                >
                  {{ item.label }}
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <!-- 普通按钮形态 -->
          <el-button
            v-else
            link
            :type="act.type ?? 'primary'"
            v-permission="act.permission"
            @click="emit('action', act.key, row)"
          >
            {{ actionLabel(act) }}
          </el-button>
        </template>
      </template>
    </el-table-column>

    <template #empty>
      <slot name="empty" />
    </template>
  </el-table>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDown } from '@element-plus/icons-vue'
import type { RowAction, RowActionItem, StatusMapEntry, TableColumn } from './schema'

const props = defineProps<{
  /** 列定义 */
  columns: TableColumn[]
  /** 行操作 */
  rowActions?: RowAction[]
  /** 状态映射 */
  statusMap?: StatusMapEntry[]
  /** 状态字段名 */
  statusProp: string
  /** 状态「开」的取值 */
  statusOnValue: string | number | boolean
  /** 数据 */
  rows: Record<string, unknown>[]
  /** 加载中 */
  loading: boolean
  /** 当前用户权限码（用于行操作过滤） */
  permissions?: string[]
}>()

const emit = defineEmits<{
  (e: 'action', key: string, row: Record<string, unknown>): void
}>()

/** 操作列宽度：按按钮数量估算，避免文字换行 */
const actionWidth = computed(() => {
  const n = props.rowActions?.length ?? 0
  return Math.max(120, n * 80)
})

/**
 * 按「行状态」过滤后的可见操作。
 * 权限过滤交由 v-permission 指令在 DOM 层处理（与既有页面语义一致）。
 */
const visibleActions = computed(() => {
  const actions = props.rowActions ?? []
  return actions
})

/**
 * 计算状态标签文案。
 * @param value 字段值
 * @returns 映射到的展示文案；未命中时回退原值
 */
function statusLabel(value: unknown): string {
  const hit = props.statusMap?.find((e) => e.value === value)
  return hit ? hit.label : String(value ?? '')
}

/**
 * 计算状态标签类型。
 * @param value 字段值
 * @returns el-tag 类型
 */
function statusTagType(value: unknown): 'success' | 'info' | 'warning' | 'danger' | 'primary' {
  const hit = props.statusMap?.find((e) => e.value === value)
  return hit?.type ?? 'info'
}

/**
 * 判断某行操作是否应显示。
 * @param act 操作定义
 * @param row 行数据
 * @returns 是否显示
 */
function actionVisible(act: RowAction, row: Record<string, unknown>): boolean {
  if (!act.visibleWhen || act.visibleWhen === 'always') return true
  const isOn = row[props.statusProp] === props.statusOnValue
  return act.visibleWhen === 'status-on' ? isOn : !isOn
}

/**
 * 过滤下拉菜单项：按页面提供的 visibleWhen 纯函数判断。
 * @param act 操作定义
 * @param row 行数据
 */
function visibleItems(act: RowAction, row: Record<string, unknown>): RowActionItem[] {
  const items = act.items ?? []
  return items.filter((it) => (it.visibleWhen ? it.visibleWhen(row) : true))
}

/**
 * 计算操作按钮文案：status-on/off 动作按当前状态切换「启用/停用」措辞。
 * @param act 操作定义
 * @param row 行数据
 */
function actionLabel(act: RowAction): string {
  return act.label
}

/**
 * 格式化时间为 `YYYY-MM-DD HH:mm:ss`，无效值回退空串。
 * @param value 原始值
 */
function formatDateTime(value: unknown): string {
  if (!value) return ''
  const d = new Date(String(value))
  if (Number.isNaN(d.getTime())) return String(value)
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

defineExpose({ actionVisible })
</script>