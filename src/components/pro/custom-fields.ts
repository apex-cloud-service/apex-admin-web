/**
 * 自定义表单控件注册表
 * ------------------------------------------------------------------
 * 用途
 *   渲染器内置控件（input/select/date/...）覆盖标准 CRUD 场景；
 *   少量交互（配额子表单、富文本、级联选择）无法用枚举穷举，
 *   若都往 `FieldControl` 上加枚举，核心类型会随业务页数量线性膨胀。
 *   本注册表提供开闭原则的出口：**页面注册组件，schema 只引用键名**。
 *
 * 设计约束
 *   1. 注册发生在应用启动期（`main.ts`）或页面模块顶层，幂等且不覆盖已注册键
 *      （重复注册同名键会抛错——静默覆盖会让「同名不同实现」的缺陷极难定位）。
 *   2. 组件契约固定为三个 props + 一个事件：
 *      - `modelValue: unknown`  当前值
 *      - `field: FormField`     字段定义（可取 options/min/max/placeholder 等）
 *      - `disabled: boolean`    是否禁用
 *      - `update:modelValue`    值变更
 *      这是 Vue 标准 v-model 协议，组件作者无需了解渲染器内部。
 *   3. 未注册的键：渲染器输出占位提示而非静默渲染成文本框
 *      （静默回落会让人以为配置生效了，实际是错控件——W3 的 tree-select 缺陷就是同类问题）。
 *
 * 与「不引入第三方低代码引擎」的关系
 *   W0 Spike 裁决不引入 `@form-create/element-ui`（只做表单不做表格，
 *   覆盖面与样板分布错配）。本注册表是 ProPage 路线的等价扩展点，
 *   代价是页面需要自己写组件，收益是零新增依赖且类型完全自控。
 */
import type { Component } from 'vue'
import type { FormField } from './schema'

/** 自定义控件必须实现的 props 契约 */
export interface CustomFieldProps {
  /** 当前值 */
  modelValue: unknown
  /** 字段定义（schema.form 中的一项） */
  field: FormField
  /** 是否禁用 */
  disabled: boolean
}

/** 注册表：键 → 组件 */
const registry = new Map<string, Component>()

/**
 * 注册一个自定义表单控件。
 *
 * @param key 注册键（schema 的 `customRender` 引用此值）
 * @param component 组件（须实现 `CustomFieldProps` 契约）
 * @throws 当 key 已存在或为空时抛错，避免静默覆盖
 */
export function registerCustomField(key: string, component: Component): void {
  const normalized = key.trim()
  if (!normalized) {
    throw new Error('[custom-fields] 注册键不能为空')
  }
  if (registry.has(normalized)) {
    throw new Error(
      `[custom-fields] 注册键「${normalized}」已存在。` +
        '若确需替换实现，请先 unregisterCustomField；静默覆盖会让同名不同实现难以定位。',
    )
  }
  registry.set(normalized, component)
}

/**
 * 注销一个自定义表单控件（主要供测试清理使用）。
 *
 * @param key 注册键
 * @returns 是否确实移除了某项
 */
export function unregisterCustomField(key: string): boolean {
  return registry.delete(key.trim())
}

/**
 * 查询已注册的自定义控件。
 *
 * @param key 注册键
 * @returns 组件，未注册时为 undefined
 */
export function getCustomField(key: string): Component | undefined {
  return registry.get(key.trim())
}

/**
 * 已注册的键清单（测试与排障用）。
 *
 * @returns 键数组
 */
export function listCustomFields(): string[] {
  return [...registry.keys()].sort()
}

/**
 * 清空注册表（仅供测试隔离使用，生产代码不应调用）。
 */
export function clearCustomFields(): void {
  registry.clear()
}
