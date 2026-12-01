/**
 * ProTable 行级可见性与状态文案测试
 * ------------------------------------------------------------------
 * 覆盖：visibleWhen 的 status-on/status-off 过滤、labelOn/labelOff 按行切换。
 * 直接验证组件对外暴露的判定函数，避免依赖 el-table 的插槽渲染细节；
 * 该函数曾是「声明存在但未被模板调用」的空实现，故必须有回归。
 */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ProTable from '../ProTable.vue'
import type { RowAction } from '../schema'

const baseProps = {
  columns: [{ prop: 'name', label: '名称' }],
  rows: [] as Record<string, unknown>[],
  rowKey: 'id',
  loading: false,
  statusProp: 'status',
  statusOnValue: 1,
  statusMap: [
    { value: 1, label: '正常', type: 'success' as const },
    { value: 0, label: '停用', type: 'info' as const },
  ],
}

function mountTable(rowActions: RowAction[]) {
  return mount(ProTable, {
    props: { ...baseProps, rowActions },
    global: { stubs: { 'el-table': true, 'el-table-column': true } },
  })
}

describe('ProTable 行级可见性与文案', () => {
  it('status-on 只对开启行可见，status-off 只对关闭行可见', () => {
    const wrapper = mountTable([
      { key: 'on', label: '仅开启可见', type: 'primary', visibleWhen: 'status-on' },
      { key: 'off', label: '仅关闭可见', type: 'danger', visibleWhen: 'status-off' },
      { key: 'always', label: '总是可见', type: 'info' },
    ])
    const vm = wrapper.vm as unknown as {
      actionsForRow: (row: Record<string, unknown>) => RowAction[]
    }

    const onRow = vm.actionsForRow({ id: 1, status: 1 })
    expect(onRow.map((a) => a.key)).toEqual(['on', 'always'])

    const offRow = vm.actionsForRow({ id: 2, status: 0 })
    expect(offRow.map((a) => a.key)).toEqual(['off', 'always'])
  })

  it('labelOn/labelOff 按行状态切换文案', () => {
    const wrapper = mountTable([
      { key: 'toggle', label: '停用/启用', labelOn: '停用', labelOff: '启用', type: 'warning' },
    ])
    const vm = wrapper.vm as unknown as {
      actionLabel: (act: RowAction, row: Record<string, unknown>) => string
    }
    const act = (wrapper.props('rowActions') as RowAction[])[0]

    expect(vm.actionLabel(act, { status: 1 })).toBe('停用')
    expect(vm.actionLabel(act, { status: 0 })).toBe('启用')
  })

  it('未声明 labelOn/labelOff 时保持原 label', () => {
    const wrapper = mountTable([{ key: 'edit', label: '编辑', type: 'primary' }])
    const vm = wrapper.vm as unknown as {
      actionLabel: (act: RowAction, row: Record<string, unknown>) => string
    }
    const act = (wrapper.props('rowActions') as RowAction[])[0]

    expect(vm.actionLabel(act, { status: 1 })).toBe('编辑')
    expect(vm.actionLabel(act, { status: 0 })).toBe('编辑')
  })
})
