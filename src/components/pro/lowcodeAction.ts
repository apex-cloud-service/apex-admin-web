/**
 * 低代码声明式动作执行器
 * ------------------------------------------------------------------
 * 统一执行 Schema 中配置的 `action`（行操作、工具栏、字段事件）：
 * 权限校验 → 二次确认 → 动作执行（api/navigate/openForm/startWorkflow/message）
 * → 成功提示/刷新 → 失败提示。
 */
import { ElMessage, ElMessageBox } from 'element-plus'
import type { Router } from 'vue-router'
import { startWorkflowInstance } from '@/api/workflow'
import { usePermissionStore } from '@/stores/permission'
import { sendLowcodeOperation } from './lowcodeDataSource'
import type { ActionDef, PageDataSource } from './schema'

/** 动作执行上下文 */
export interface ActionExecutorContext {
  /** 路由实例（navigate 动作使用） */
  router?: Router
  /** 页面数据源配置（api/openForm 动作使用） */
  dataSource?: PageDataSource
  /** 打开表单回调（openForm 动作使用；返回表单数据，取消返回 null） */
  openForm?: (action: ActionDef, initial?: Record<string, unknown>) => Promise<Record<string, unknown> | null>
  /** 动作执行成功后的刷新回调 */
  refresh?: () => void
}

/**
 * 执行声明式动作。
 *
 * @param action 动作定义
 * @param row 当前行数据（工具栏动作为空）
 * @param ctx 执行上下文
 * @returns 执行成功返回 true；用户取消或执行失败返回 false
 */
export async function executeLowcodeAction(
  action: ActionDef,
  row: Record<string, unknown> | undefined,
  ctx: ActionExecutorContext,
): Promise<boolean> {
  if (action.permission) {
    const permissionStore = usePermissionStore()
    if (!permissionStore.hasPermission(action.permission)) {
      ElMessage.error(`缺少权限：${action.permission}`)
      return false
    }
  }
  if (action.confirm) {
    try {
      await ElMessageBox.confirm(action.confirm, '确认操作', {
        type: 'warning',
        confirmButtonText: '确定',
        cancelButtonText: '取消',
      })
    } catch {
      return false
    }
  }
  try {
    let shouldRefresh = false
    switch (action.type) {
      case 'api': {
        if (!action.operation) {
          throw new Error('api 动作缺少 operation 配置')
        }
        if (!ctx.dataSource) {
          throw new Error('页面未配置数据源，无法执行 api 动作')
        }
        await sendLowcodeOperation(ctx.dataSource, action.operation, row ?? {})
        shouldRefresh = true
        break
      }
      case 'navigate': {
        if (!action.path) {
          throw new Error('navigate 动作缺少 path 配置')
        }
        if (!ctx.router) {
          throw new Error('缺少路由实例，无法执行 navigate 动作')
        }
        await ctx.router.push(action.path)
        break
      }
      case 'openForm': {
        if (!action.formCode) {
          throw new Error('openForm 动作缺少 formCode 配置')
        }
        if (!ctx.openForm) {
          throw new Error('当前页面未启用表单弹窗，无法执行 openForm 动作')
        }
        const result = await ctx.openForm(action, row)
        if (result === null) {
          return false
        }
        if (action.operation) {
          if (!ctx.dataSource) {
            throw new Error('页面未配置数据源，无法提交表单数据')
          }
          await sendLowcodeOperation(ctx.dataSource, action.operation, result)
          shouldRefresh = true
        }
        break
      }
      case 'startWorkflow': {
        if (!action.workflowCode) {
          throw new Error('startWorkflow 动作缺少 workflowCode 配置')
        }
        const businessKey =
          row?.id !== undefined && row?.id !== null ? `lowcode-${String(row.id)}` : `lowcode-${Date.now()}`
        await startWorkflowInstance(action.workflowCode, {
          businessKey,
          formData: JSON.stringify(row ?? {}),
        })
        break
      }
      case 'message': {
        const level = action.level ?? 'info'
        ElMessage[level](action.text ?? '')
        break
      }
      default:
        throw new Error(`不支持的动作类型：${String((action as ActionDef).type)}`)
    }
    if (action.successMessage) {
      ElMessage.success(action.successMessage)
    }
    if (shouldRefresh) {
      ctx.refresh?.()
    }
    return true
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    ElMessage.error(message)
    return false
  }
}
