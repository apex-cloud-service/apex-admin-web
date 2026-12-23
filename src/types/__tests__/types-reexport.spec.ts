/**
 * 类型分域与再导出契约测试（FE-034 W5）
 * ------------------------------------------------------------------
 * W5 把 `types/index.ts`（1776 行 / 124 接口）拆为按域文件，靠
 * `export type * from './<domain>'` 保留全量再导出，实现**零破坏**。
 *
 * 这个测试锁定三件事：
 *   1. 基础类型可从 `@/types` 导入（再导出链有效）
 *   2. 分域类型也可从 `@/types` 导入（拆分没有丢类型）
 *   3. 两组历史同名 DTO 冲突已消解：`ApprovalRecord` / `OnlineUser`
 *      不再各自指向两个不同形状
 *
 * 说明：TypeScript 的类型在运行时不存在，因此这里**不做运行期断言**，
 * 而是靠 import 语句本身作为编译期断言——若再导出断裂或类型被删，
 * `vue-tsc --noEmit` 会在本文件报错。运行时只做「文件可加载」的轻量确认。
 */
import { describe, expect, it } from 'vitest'
import type {
  // 1. 基础类型（现由 types/common.ts 提供，经 index.ts 再导出）
  Result,
  PageResponse,
  PageQuery,
  // 2. 分域类型（拆分后各文件提供，经 index.ts 再导出）
  TenantInfo,
  TenantPackage,
  CapabilityInfo,
  ConnectorConfig,
  IotDevice,
  NotifyTemplate,
  HealthReport,
  AuthSession,
  MaskingRule,
  KnowledgeSpace,
  ChartData,
  SysConfig,
} from '@/types'

/** 编译期断言辅助：要求 T 可赋值给自身（仅为让类型被真实使用，避免未使用告警） */
function typeCheck<T>(_value?: T): void {
  // 空实现：本函数只在编译期有意义
}

describe('types 再导出契约（W5）', () => {
  it('基础类型可从 @/types 导入且形状正确', () => {
    const ok: Result<{ a: number }> = { code: 0, msg: 'ok', data: { a: 1 } }
    const page: PageResponse<string> = {
      list: ['x'],
      total: 1,
      pageNum: 1,
      pageSize: 20,
      pages: 1,
    }
    const query: PageQuery = { page: 1, size: 20 }

    expect(ok.code).toBe(0)
    expect(page.list).toHaveLength(1)
    expect(query.page).toBe(1)
    typeCheck<Result>(ok)
    typeCheck<PageResponse<string>>(page)
    typeCheck<PageQuery>(query)
  })

  it('分域类型均可从 @/types 导入（拆分未丢类型）', () => {
    // 仅做类型层引用；不构造完整对象（各类型必填字段多且与业务强相关）
    typeCheck<TenantInfo>()
    typeCheck<TenantPackage>()
    typeCheck<CapabilityInfo>()
    typeCheck<ConnectorConfig>()
    typeCheck<IotDevice>()
    typeCheck<NotifyTemplate>()
    typeCheck<HealthReport>()
    typeCheck<AuthSession>()
    typeCheck<MaskingRule>()
    typeCheck<KnowledgeSpace>()
    typeCheck<ChartData>()
    typeCheck<SysConfig>()
    expect(true).toBe(true)
  })
})

describe('历史同名 DTO 冲突已消解（W5）', () => {
  /**
   * 冲突 1：`ApprovalRecord`
   *
   * - 原 `types/workflow.ts` 的同名类型已改名 `WorkflowTaskApprovalRecord`
   *   （`approverId: number`、`result: 'APPROVED'|'REJECTED'`）；
   * - `api/office-approval.ts` 保留 `ApprovalRecord`
   *   （`approverId: string`、`action: 'APPROVE'|'REJECT'`）。
   *
   * 断言：现在从各模块导入的都是**唯一确定**的形状，不再是两个同名不同形状。
   */
  it('office 侧 ApprovalRecord 与 workflow 侧已不同名', async () => {
    const office = await import('@/api/office-approval')
    // office 侧仍导出 ApprovalRecord（唯一）
    expect(office).toBeTruthy()
    typeCheck<import('@/api/office-approval').ApprovalRecord>()

    typeCheck<import('@/types/workflow').WorkflowTaskApprovalRecord>()
    // 类型名由编译期断言保证：WorkflowTaskApprovalRecord 仅存在于 workflow 模块，
    // 若该类型名被删或改回，vue-tsc 会在上一行报 TS2305。运行期仅确认模块可加载。
    const workflow = await import('@/types/workflow')
    expect(workflow).toBeTruthy()
  })

  /**
   * 冲突 2：`OnlineUser`
   *
   * - `types/index.ts` 的同名类型保留（`GET /admin-api/v1/online-users`，全字段可选）；
   * - `api/auth-config.ts` 的同名类型已改名 `AuthConfigSessionUser`
   *   （`GET /admin-api/v1/auth/config/sessions`，id/username 必填，无 phone）。
   */
  it('auth-config 侧的会话用户类型已改名，与监控 OnlineUser 区分', async () => {
    typeCheck<import('@/api/auth-config').AuthConfigSessionUser>()
    typeCheck<import('@/types').OnlineUser>()
    const authConfig = await import('@/api/auth-config')
    expect(authConfig).toBeTruthy()
  })
})
