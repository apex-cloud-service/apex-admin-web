/**
 * 权限状态
 * ------------------------------------------------------------------
 * 提供按钮级权限判断能力（配合 v-permission 指令使用）。
 */
import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useUserStore } from '@/stores/user'

/** 权限状态 Store：派生当前用户权限码，支撑按钮级权限判断 */
export const usePermissionStore = defineStore('permission', () => {
  const userStore = useUserStore()

  /** 当前用户权限码集合（派生自用户状态） */
  const permissions = computed(() => userStore.permissions)

  /**
   * 判断前端是否允许展示对应操作。
   * @param code 权限码（如 system:user:create）；支持逗号分隔多码（满足其一即可）
   * @returns true=允许前端展示；空 code 放行；权限未成功加载或集合为空时 fail-closed
   */
  function hasPermission(code: string): boolean {
    if (!code) return true
    if (!userStore.permissionsLoaded) return false
    // Pinia setup store 访问时自动解包 ref，直接取数组
    const list = userStore.permissions
    if (list.length === 0) return false
    return code.split(',').some((item) => list.includes(item.trim()))
  }

  return { permissions, hasPermission }
})
