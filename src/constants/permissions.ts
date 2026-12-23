/**
 * 权限码常量表
 * ------------------------------------------------------------------
 * 集中定义页面与按钮使用的权限码（当前共 104 个），
 * 避免内联字符串散落在各页面中。
 *
 * 使用方式：
 *   v-permission="PERMISSIONS.system.config.update"
 *   schema.rowActions = [{ key: 'edit', permission: PERMISSIONS.system.config.update }]
 *
 * 约束：
 * - 本表的值必须与后端权限种子一致；变更需同步后端菜单/权限迁移。
 * - 仅做「前端展示控制」；真正的鉴权由后端 @RequirePermission 保证，
 *   前端隐藏不能替代服务端校验。
 * - 新增权限码请按 `<域>:<资源>:<动作>` 命名并在此登记。
 * - 含连字符的段（如 meeting-room）以下划线连接为键名，值保持原样。
 */

export const PERMISSIONS = {
  /** data 域 */
  data: {
    chart_create: 'data:chart:create',
    chart_delete: 'data:chart:delete',
    chart_edit: 'data:chart:edit',
    document_create: 'data:document:create',
    document_delete: 'data:document:delete',
    document_edit: 'data:document:edit',
  },
  /** integration 域 */
  integration: {
    connector_create: 'integration:connector:create',
    connector_delete: 'integration:connector:delete',
    connector_update: 'integration:connector:update',
    credential_manage: 'integration:credential:manage',
  },
  /** iot 域 */
  iot: {
    command_send: 'iot:command:send',
    device_manage: 'iot:device:manage',
    rule_manage: 'iot:rule:manage',
  },
  /** kb 域 */
  kb: {
    doc_delete: 'kb:doc:delete',
    doc_read: 'kb:doc:read',
    doc_reindex: 'kb:doc:reindex',
    doc_upload: 'kb:doc:upload',
    space_create: 'kb:space:create',
    space_delete: 'kb:space:delete',
    space_update: 'kb:space:update',
  },
  /** lowcode 域 */
  lowcode: {
    form_create: 'lowcode:form:create',
    form_delete: 'lowcode:form:delete',
    form_publish: 'lowcode:form:publish',
    form_read: 'lowcode:form:read',
    form_update: 'lowcode:form:update',
    page_create: 'lowcode:page:create',
    page_delete: 'lowcode:page:delete',
    page_publish: 'lowcode:page:publish',
    page_read: 'lowcode:page:read',
    page_update: 'lowcode:page:update',
  },
  /** office 域 */
  office: {
    app_create: 'office:app:create',
    app_delete: 'office:app:delete',
    app_update: 'office:app:update',
    approval_approve: 'office:approval:approve',
    approval_cancel: 'office:approval:cancel',
    approval_initiate: 'office:approval:initiate',
    approval_query: 'office:approval:query',
    binding_review: 'office:binding:review',
    binding_unbind: 'office:binding:unbind',
    calendar_create: 'office:calendar:create',
    calendar_delete: 'office:calendar:delete',
    calendar_query: 'office:calendar:query',
    calendar_update: 'office:calendar:update',
    document_copy: 'office:document:copy',
    document_create: 'office:document:create',
    document_delete: 'office:document:delete',
    document_query: 'office:document:query',
    'meeting-room_book': 'office:meeting-room:book',
    'meeting-room_manage': 'office:meeting-room:manage',
    'meeting-room_read': 'office:meeting-room:read',
    message_list: 'office:message:list',
    message_query: 'office:message:query',
    message_send: 'office:message:send',
    notify_template_manage: 'office:notify:template:manage',
    organization_dept: 'office:organization:dept',
    organization_sync: 'office:organization:sync',
    organization_user: 'office:organization:user',
    sync_execute: 'office:sync:execute',
    sync_read: 'office:sync:read',
  },
  /** open 域 */
  open: {
    app_manage: 'open:app:manage',
  },
  /** staff 域 */
  staff: {
    manage: 'staff:manage',
    session_revoke: 'staff:session:revoke',
  },
  /** system 域 */
  system: {
    auth_config_jwt_edit: 'system:auth:config:jwt:edit',
    auth_config_permission_sync: 'system:auth:config:permission:sync',
    auth_config_security_edit: 'system:auth:config:security:edit',
    auth_config_session_edit: 'system:auth:config:session:edit',
    /** @deprecated FE-035 下线 OAuth2 页签后全仓零引用，保留仅为兼容旧配置。 */
    auth_oauth2_create: 'system:auth:oauth2:create',
    /** @deprecated FE-035 下线 OAuth2 页签后全仓零引用，保留仅为兼容旧配置。 */
    auth_oauth2_delete: 'system:auth:oauth2:delete',
    /** @deprecated FE-035 下线 OAuth2 页签后全仓零引用，保留仅为兼容旧配置。 */
    auth_oauth2_edit: 'system:auth:oauth2:edit',
    auth_permission_create: 'system:permission:create',
    /** 后端动作为 remove（AuthorizationHandler:492），勿写成 delete。 */
    auth_permission_delete: 'system:permission:remove',
    /** 后端动作为 update（AuthorizationHandler:446），勿写成 edit。 */
    auth_permission_edit: 'system:permission:update',
    generator_artifact_download: 'system:generator:artifact:download',
    generator_config_create: 'system:generator:config:create',
    generator_config_delete: 'system:generator:config:delete',
    generator_config_edit: 'system:generator:config:edit',
    generator_create: 'system:generator:create',
    generator_delete: 'system:generator:delete',
    generator_edit: 'system:generator:edit',
    generator_generate: 'system:generator:generate',
    generator_history: 'system:generator:history',
    generator_preflight: 'system:generator:preflight',
    generator_preview: 'system:generator:preview',
    generator_task_cancel: 'system:generator:task:cancel',
    generator_task_create: 'system:generator:task:create',
    generator_test: 'system:generator:test',
    generator_view: 'system:generator:view',
    permission_create: 'system:permission:create',
    permission_remove: 'system:permission:remove',
    permission_update: 'system:permission:update',
    role_create: 'system:role:create',
    role_remove: 'system:role:remove',
    role_update: 'system:role:update',
    sso_provider_add: 'system:sso:provider:add',
    sso_provider_edit: 'system:sso:provider:edit',
    sso_provider_metadata: 'system:sso:provider:metadata',
    sso_provider_remove: 'system:sso:provider:remove',
    sso_provider_test: 'system:sso:provider:test',
    sso_session_revoke: 'system:sso:session:revoke',
  },
  /** tenant 域 */
  tenant: {
    create: 'tenant:create',
    lifecycle: 'tenant:lifecycle',
    package_create: 'tenant:package:create',
    package_update: 'tenant:package:update',
    quota: 'tenant:quota',
  },
} as const

/** 所有权限码的联合类型 */
export type PermissionCode =
  (typeof PERMISSIONS)[keyof typeof PERMISSIONS][keyof (typeof PERMISSIONS)[keyof typeof PERMISSIONS]]

/**
 * 扁平权限码集合（用于校验/测试）。
 * TypeScript 对「只读字面量对象联合」的 Object.values 推断为 never，
 * 这是语言限制而非数据问题；此处以一次显式断言接入，值仍受 as const 约束。
 */
const grouped = PERMISSIONS as unknown as Record<string, Record<string, PermissionCode>>
const flatCodes: PermissionCode[] = []
for (const group of Object.values(grouped)) {
  for (const code of Object.values(group)) {
    flatCodes.push(code)
  }
}
/** 全量权限码（按编码排序，供校验与全量比对使用）。 */
export const ALL_PERMISSIONS: readonly PermissionCode[] = flatCodes.sort()
