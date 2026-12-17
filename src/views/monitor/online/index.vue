<!--
  在线用户
  ------------------------------------------------------------------
  当前在线会话列表（基于 Redis 会话索引）与强退操作。
  后端返回 PageResponse<OnlineUserDTO>，字段：
  id/username/nickName/phone/lastLoginIp/lastHeartbeatTime。

  FE-034 W4 迁移（monitor 域第 3 页）：
  - 本页无搜索区（schema.search 不声明即不渲染搜索表单）；
  - 强退用自定义键 `revoke`：渲染器内置的 `delete` 会调 `api.remove` 并走
    「删除」语义的确认文案，而本页需要按用户昵称定制确认文案且调用的是
    `revokeUserSessions`，语义不同。用自定义键避免误用内置流程。
  - 行为等价性：列顺序/标题、默认每页 20、强退确认文案与成功提示均不变。
-->
<template>
  <ProPage ref="proPageRef" :schema="renderSchema" :toolbar="toolbar" @row-action="onRowAction" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ProPage from '@/components/pro/ProPage.vue'
import type { PageSchema, RenderableSchema, ToolbarAction } from '@/components/pro/schema'
import { ElMessageBox } from 'element-plus/es/components/message-box/index.mjs'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import { listOnlineUsers } from '@/api/monitor'
import { revokeUserSessions } from '@/api/user'
import { showError } from '@/utils/request'
import type { OnlineUser } from '@/types'

/** 只读页无表单载荷 */
type OnlineUserForm = Record<string, never>

/** 工具栏：仅刷新（本页无新增） */
const toolbar: ToolbarAction[] = [{ key: 'refresh', label: '刷新', type: 'primary', icon: 'Refresh' }]

/** 页面 schema */
const schema: PageSchema<OnlineUser, OnlineUserForm> = {
  key: 'monitor-online',
  title: '在线用户',
  paginated: true,
  columns: [
    { prop: 'id', label: '用户 ID', width: 100 },
    { prop: 'username', label: '账号', minWidth: 120 },
    { prop: 'nickName', label: '昵称', minWidth: 120 },
    { prop: 'phone', label: '手机号', minWidth: 130 },
    { prop: 'lastLoginIp', label: '最后登录 IP', minWidth: 140 },
    { prop: 'lastHeartbeatTime', label: '最后心跳', minWidth: 170, format: 'datetime' },
  ],
  /** 本页无搜索区 */
  search: [],
  form: [],
  rowActions: [
    /**
     * 键名用 `revoke` 而非 `delete`：
     * 渲染器对 `delete` 有内置处理（调 api.remove + 固定删除确认文案），
     * 而本页是「强退会话」，确认文案含用户昵称且调用 revokeUserSessions。
     */
    { key: 'revoke', label: '强退', type: 'danger' },
  ],
  api: {
    page: (params) =>
      listOnlineUsers({
        page: Number(params.page),
        size: Number(params.size),
      }),
  },
  mapPageParams: (base) => ({ page: Number(base.pageNum), size: Number(base.pageSize) }),
  errorMessages: { load: '加载在线用户失败' },
}

const renderSchema = schema as unknown as RenderableSchema

/** ProPage 实例引用（用于强退后刷新列表） */
const proPageRef = ref<{ fetchList: () => Promise<void> } | null>(null)

/**
 * 强退用户会话（二次确认）。
 *
 * @param key 动作标识
 * @param row 行数据
 */
async function onRowAction(key: string, row: Record<string, unknown>): Promise<void> {
  if (key !== 'revoke') return
  const user = row as unknown as OnlineUser
  try {
    await ElMessageBox.confirm(
      `确认强退用户「${user.nickName || user.username}」？其所有会话将失效`,
      '提示',
      { type: 'warning' },
    )
  } catch {
    return
  }
  if (!user.id) return
  try {
    await revokeUserSessions(user.id)
    ElMessage.success('已强退')
    // 通过 ProPage 暴露的实例方法刷新，避免直接操作内部状态
    await proPageRef.value?.fetchList()
  } catch (error) {
    showError(error)
  }
}
</script>
