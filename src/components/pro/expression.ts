/**
 * 低代码结构化表达式求值器
 * ------------------------------------------------------------------
 * 以纯数据 AST 描述条件与计算逻辑，**不使用 eval / new Function**：
 * - 比较：`{ op: 'eq'|'ne'|'gt'|'gte'|'lt'|'lte'|'in'|'contains', left, right }`
 * - 逻辑：`{ op: 'and'|'or', args: Expr[] }`、`{ op: 'not', left: Expr }`
 * - 操作数：`{ field: 'xxx' }`、`{ value: 标量/数组 }`、
 *   函数 `{ fn: 'concat'|'upper'|'lower'|'sum'|'avg'|'dateAdd'|'formatDate', args: Operand[] }`
 * - 函数既可作为顶层表达式，也可作为比较操作数
 *
 * 求值失败（非法结构、类型不符、运行时异常）统一返回 undefined，不抛异常，
 * 由调用方按「条件不满足 / 不计算」处理（fail-closed）。
 *
 * 同时导出 i18n 文本解析辅助：有 key 时尝试调用注入的翻译函数，缺失回退原文。
 */

/** 比较运算符白名单 */
export const COMPARE_OPS = ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'in', 'contains'] as const

/** 逻辑运算符白名单 */
export const LOGIC_OPS = ['and', 'or'] as const

/** 表达式操作符白名单（含逻辑与取反） */
export const EXPRESSION_OPS = [...COMPARE_OPS, ...LOGIC_OPS, 'not'] as const

/** 内置函数名白名单 */
export const EXPRESSION_FUNCTIONS = ['concat', 'upper', 'lower', 'sum', 'avg', 'dateAdd', 'formatDate'] as const

/** 比较运算符 */
export type CompareOp = (typeof COMPARE_OPS)[number]

/** 逻辑运算符 */
export type LogicOp = (typeof LOGIC_OPS)[number]

/** 内置函数名 */
export type ExpressionFunctionName = (typeof EXPRESSION_FUNCTIONS)[number]

/** 字段引用操作数 */
export interface FieldOperand {
  /** 表单模型字段名 */
  field: string
}

/** 字面量操作数 */
export interface ValueOperand {
  /** 标量或标量数组 */
  value: unknown
}

/** 函数操作数（可作为顶层或操作数） */
export interface FunctionOperand {
  /** 函数名（白名单内） */
  fn: ExpressionFunctionName
  /** 函数参数（操作数列表） */
  args?: ExpressionOperand[]
}

/** 比较表达式 */
export interface CompareExpression {
  /** 比较运算符 */
  op: CompareOp
  /** 左操作数 */
  left: ExpressionOperand
  /** 右操作数 */
  right: ExpressionOperand
}

/** 逻辑表达式（and/or） */
export interface LogicExpression {
  /** 逻辑运算符 */
  op: LogicOp
  /** 子表达式列表 */
  args: Expression[]
}

/** 取反表达式 */
export interface NotExpression {
  /** 取反运算符 */
  op: 'not'
  /** 子表达式 */
  left: Expression
}

/** 表达式节点（顶层可为比较/逻辑/取反/函数） */
export type Expression = CompareExpression | LogicExpression | NotExpression | FunctionOperand

/** 操作数节点（字段引用 / 字面量 / 函数 / 嵌套表达式） */
export type ExpressionOperand = FieldOperand | ValueOperand | FunctionOperand | Expression

/** 表达式求值结果 */
export type ExpressionResult = boolean | number | string | undefined

/** i18n 翻译函数签名（缺失返回 undefined 或原 key） */
export type TranslateFn = (key: string) => string | undefined

/** 表达式最大嵌套深度（与后端校验一致） */
export const MAX_EXPRESSION_DEPTH = 10

/** 单个 args 数组最大长度（与后端校验一致） */
export const MAX_EXPRESSION_ARGS = 20

/** 判断值是否为普通 JSON 对象 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 判断值是否为标量（字符串/数字/布尔/null） */
function isScalar(value: unknown): value is string | number | boolean | null {
  return value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
}

/**
 * 宽松相等比较：同值或字符串化后相等（兼容表单控件字符串与数字字面量混用）。
 * @param a 左值
 * @param b 右值
 * @returns 是否相等
 */
function looseEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a === null || a === undefined || b === null || b === undefined) {
    return (a === null || a === undefined) && (b === null || b === undefined)
  }
  if (typeof a === 'object' || typeof b === 'object') {
    try {
      return JSON.stringify(a) === JSON.stringify(b)
    } catch {
      return false
    }
  }
  return String(a) === String(b)
}

/**
 * 转为可比较数值：数字直接返回，数字字符串转数值，其余返回 undefined。
 * @param value 原始值
 */
function toComparableNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return undefined
}

/**
 * 大小比较：两侧均为数值（或数字字符串）按数值比较，否则按字符串字典序比较。
 * @param left 左值
 * @param right 右值
 * @returns 负数/0/正数；不可比较时返回 undefined
 */
function compareValues(left: unknown, right: unknown): number | undefined {
  const a = toComparableNumber(left)
  const b = toComparableNumber(right)
  if (a !== undefined && b !== undefined) return a - b
  if (left === null || left === undefined || right === null || right === undefined) return undefined
  const sa = String(left)
  const sb = String(right)
  if (sa === sb) return 0
  return sa < sb ? -1 : 1
}

/**
 * 解析日期值（Date / 毫秒时间戳 / 日期字符串）。
 * @param value 原始值
 * @returns 有效 Date 或 undefined
 */
function toDate(value: unknown): Date | undefined {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value
  if (typeof value === 'number' && Number.isFinite(value)) {
    const d = new Date(value)
    return Number.isNaN(d.getTime()) ? undefined : d
  }
  if (typeof value === 'string' && value.trim() !== '') {
    // 兼容 'YYYY-MM-DD' 与 'YYYY-MM-DD HH:mm:ss'（空格换 T 便于各引擎解析）
    const d = new Date(value.trim().replace(' ', 'T'))
    return Number.isNaN(d.getTime()) ? undefined : d
  }
  return undefined
}

/**
 * 按简单模式格式化日期（支持 YYYY/MM/DD/HH/mm/ss）。
 * @param date 日期
 * @param pattern 格式模式（缺省 YYYY-MM-DD HH:mm:ss）
 * @returns 格式化文本
 */
function formatDateValue(date: Date, pattern = 'YYYY-MM-DD HH:mm:ss'): string {
  const pad = (n: number): string => String(n).padStart(2, '0')
  const tokens: Record<string, string> = {
    YYYY: String(date.getFullYear()),
    MM: pad(date.getMonth() + 1),
    DD: pad(date.getDate()),
    HH: pad(date.getHours()),
    mm: pad(date.getMinutes()),
    ss: pad(date.getSeconds()),
  }
  return pattern.replace(/YYYY|MM|DD|HH|mm|ss/g, (token) => tokens[token] ?? token)
}

/**
 * 将参数扁平化为数字列表（数组展开，忽略非数字项）。
 * @param args 求值后的参数
 * @returns 数字列表
 */
function collectNumbers(args: unknown[]): number[] {
  const numbers: number[] = []
  for (const arg of args) {
    if (Array.isArray(arg)) {
      for (const item of arg) {
        const n = toComparableNumber(item)
        if (n !== undefined) numbers.push(n)
      }
    } else {
      const n = toComparableNumber(arg)
      if (n !== undefined) numbers.push(n)
    }
  }
  return numbers
}

/**
 * 求值内置函数。
 * @param name 函数名
 * @param args 已求值参数
 * @returns 求值结果（失败 undefined）
 */
function evaluateFunction(name: ExpressionFunctionName, args: unknown[]): ExpressionResult {
  switch (name) {
    case 'concat':
      return args.map((arg) => (arg === null || arg === undefined ? '' : String(arg))).join('')
    case 'upper':
      return args[0] === null || args[0] === undefined ? '' : String(args[0]).toUpperCase()
    case 'lower':
      return args[0] === null || args[0] === undefined ? '' : String(args[0]).toLowerCase()
    case 'sum': {
      const numbers = collectNumbers(args)
      return numbers.reduce((total, n) => total + n, 0)
    }
    case 'avg': {
      const numbers = collectNumbers(args)
      if (numbers.length === 0) return 0
      return numbers.reduce((total, n) => total + n, 0) / numbers.length
    }
    case 'dateAdd': {
      const date = toDate(args[0])
      const days = toComparableNumber(args[1])
      if (!date || days === undefined) return undefined
      const next = new Date(date.getTime() + days * 24 * 60 * 60 * 1000)
      return formatDateValue(next)
    }
    case 'formatDate': {
      const date = toDate(args[0])
      if (!date) return undefined
      const pattern = typeof args[1] === 'string' && args[1] !== '' ? args[1] : 'YYYY-MM-DD HH:mm:ss'
      return formatDateValue(date, pattern)
    }
    default:
      return undefined
  }
}

/**
 * 求值操作数节点。
 * @param node 操作数 AST
 * @param model 表单模型
 * @param depth 当前深度
 * @returns 求值结果
 */
function evaluateOperand(node: unknown, model: Record<string, unknown>, depth: number): unknown {
  if (depth > MAX_EXPRESSION_DEPTH) return undefined
  if (!isPlainObject(node)) return undefined
  if (typeof node.fn === 'string') {
    const fnName = node.fn as ExpressionFunctionName
    if (!(EXPRESSION_FUNCTIONS as readonly string[]).includes(fnName)) return undefined
    const rawArgs = Array.isArray(node.args) ? node.args : []
    if (rawArgs.length > MAX_EXPRESSION_ARGS) return undefined
    const evaluated = rawArgs.map((arg) => evaluateOperand(arg, model, depth + 1))
    return evaluateFunction(fnName, evaluated)
  }
  if (typeof node.op === 'string') {
    return evaluateNode(node, model, depth)
  }
  if (typeof node.field === 'string') {
    return model[node.field]
  }
  if ('value' in node) {
    return node.value
  }
  return undefined
}

/**
 * 求值比较表达式。
 * @param node 表达式节点
 * @param model 表单模型
 * @param depth 当前深度
 * @returns 布尔结果（不支持的运算符 undefined）
 */
function evaluateCompare(
  node: Record<string, unknown>,
  model: Record<string, unknown>,
  depth: number,
): ExpressionResult {
  const op = node.op as CompareOp
  if (!(COMPARE_OPS as readonly string[]).includes(op)) return undefined
  if (!('left' in node) || !('right' in node)) return undefined
  const left = evaluateOperand(node.left, model, depth + 1)
  const right = evaluateOperand(node.right, model, depth + 1)
  switch (op) {
    case 'eq':
      return looseEqual(left, right)
    case 'ne':
      return !looseEqual(left, right)
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const cmp = compareValues(left, right)
      if (cmp === undefined) return false
      if (op === 'gt') return cmp > 0
      if (op === 'gte') return cmp >= 0
      if (op === 'lt') return cmp < 0
      return cmp <= 0
    }
    case 'in': {
      if (Array.isArray(right)) return right.some((item) => looseEqual(left, item))
      if (typeof right === 'string') return right.includes(left === null || left === undefined ? '' : String(left))
      return false
    }
    case 'contains': {
      if (Array.isArray(left)) return left.some((item) => looseEqual(item, right))
      if (typeof left === 'string') return left.includes(right === null || right === undefined ? '' : String(right))
      return false
    }
    default:
      return undefined
  }
}

/**
 * 求值任意表达式节点。
 * @param node 表达式节点
 * @param model 表单模型
 * @param depth 当前深度
 * @returns 求值结果
 */
function evaluateNode(node: unknown, model: Record<string, unknown>, depth: number): ExpressionResult {
  if (depth > MAX_EXPRESSION_DEPTH) return undefined
  if (!isPlainObject(node)) return undefined
  if (typeof node.fn === 'string') {
    return evaluateOperand(node, model, depth) as ExpressionResult
  }
  const op = node.op
  if (typeof op !== 'string') return undefined
  if (op === 'and' || op === 'or') {
    const args = Array.isArray(node.args) ? node.args : []
    if (args.length > MAX_EXPRESSION_ARGS) return undefined
    if (op === 'and') {
      return args.every((arg) => Boolean(evaluateNode(arg, model, depth + 1)))
    }
    return args.some((arg) => Boolean(evaluateNode(arg, model, depth + 1)))
  }
  if (op === 'not') {
    if (!('left' in node)) return undefined
    return !Boolean(evaluateOperand(node.left, model, depth + 1))
  }
  return evaluateCompare(node, model, depth)
}

/**
 * 安全求值结构化表达式（不使用 eval / new Function）。
 *
 * @param expr 表达式 AST（可为 undefined/null，直接返回 undefined）
 * @param model 表单模型（字段引用从此对象取值）
 * @returns boolean / number / string / undefined；任何异常或不合法结构返回 undefined
 */
export function evaluateExpression(expr: unknown, model: Record<string, unknown>): ExpressionResult {
  if (expr === undefined || expr === null) return undefined
  try {
    const result = evaluateNode(expr, model ?? {}, 1)
    if (result === undefined) return undefined
    if (typeof result === 'boolean' || typeof result === 'string') return result
    if (typeof result === 'number') return Number.isFinite(result) ? result : undefined
    if (typeof result === 'object' && result !== null) {
      // 允许返回数组/对象供后续操作数使用，但顶层求值仅暴露标量
      return undefined
    }
    return undefined
  } catch {
    return undefined
  }
}

/**
 * 校验表达式 AST 结构（供 schema 解析对齐后端白名单）。
 *
 * 规则：op/fn 白名单、节点嵌套深度 ≤ 10、args 长度 ≤ 20、
 * 字段引用为非空字符串、value 为标量或标量数组；不合法时抛带路径的错误。
 *
 * @param raw 原始表达式值
 * @param path 字段路径（用于错误信息）
 * @param depth 当前深度（根为 1）
 * @returns 原样透传的表达式 AST
 */
export function validateExpressionAst(raw: unknown, path: string, depth = 1): Expression {
  if (depth > MAX_EXPRESSION_DEPTH) {
    throw new Error(`schema 校验失败：${path} 表达式嵌套深度不能超过 ${MAX_EXPRESSION_DEPTH}`)
  }
  if (!isPlainObject(raw)) {
    throw new Error(`schema 校验失败：${path} 表达式必须为 JSON 对象`)
  }
  const keys = Object.keys(raw)
  if ('op' in raw) {
    if (typeof raw.op !== 'string' || !(EXPRESSION_OPS as readonly string[]).includes(raw.op)) {
      throw new Error(`schema 校验失败：${path}.op 必须为 ${EXPRESSION_OPS.join('|')} 之一`)
    }
    if (raw.op === 'and' || raw.op === 'or') {
      assertAllowedKeys(keys, ['op', 'args'], path)
      const args = raw.args
      if (!Array.isArray(args)) {
        throw new Error(`schema 校验失败：${path}.args 必须为数组`)
      }
      if (args.length > MAX_EXPRESSION_ARGS) {
        throw new Error(`schema 校验失败：${path}.args 最多允许 ${MAX_EXPRESSION_ARGS} 项`)
      }
      args.forEach((arg, index) => validateExpressionAst(arg, `${path}.args[${index}]`, depth + 1))
      return raw as unknown as Expression
    }
    if (raw.op === 'not') {
      assertAllowedKeys(keys, ['op', 'left'], path)
      if (!('left' in raw)) {
        throw new Error(`schema 校验失败：${path}.left 缺失`)
      }
      validateOperandAst(raw.left, `${path}.left`, depth + 1)
      return raw as unknown as Expression
    }
    assertAllowedKeys(keys, ['op', 'left', 'right'], path)
    if (!('left' in raw)) {
      throw new Error(`schema 校验失败：${path}.left 缺失`)
    }
    if (!('right' in raw)) {
      throw new Error(`schema 校验失败：${path}.right 缺失`)
    }
    validateOperandAst(raw.left, `${path}.left`, depth + 1)
    validateOperandAst(raw.right, `${path}.right`, depth + 1)
    return raw as unknown as Expression
  }
  if ('fn' in raw) {
    validateFunctionAst(raw, path, depth)
    return raw as unknown as Expression
  }
  throw new Error(`schema 校验失败：${path} 表达式缺少 op 或 fn`)
}

/**
 * 校验操作数 AST（字段引用 / 字面量 / 函数 / 嵌套表达式）。
 * @param raw 原始操作数
 * @param path 字段路径
 * @param depth 当前深度
 */
function validateOperandAst(raw: unknown, path: string, depth: number): void {
  if (depth > MAX_EXPRESSION_DEPTH) {
    throw new Error(`schema 校验失败：${path} 表达式嵌套深度不能超过 ${MAX_EXPRESSION_DEPTH}`)
  }
  if (!isPlainObject(raw)) {
    throw new Error(`schema 校验失败：${path} 操作数必须为 JSON 对象`)
  }
  const keys = Object.keys(raw)
  if ('op' in raw) {
    validateExpressionAst(raw, path, depth)
    return
  }
  if ('fn' in raw) {
    validateFunctionAst(raw, path, depth)
    return
  }
  if ('field' in raw) {
    assertAllowedKeys(keys, ['field'], path)
    if (typeof raw.field !== 'string' || raw.field.trim() === '') {
      throw new Error(`schema 校验失败：${path}.field 必须为非空字符串`)
    }
    return
  }
  if ('value' in raw) {
    assertAllowedKeys(keys, ['value'], path)
    const value = raw.value
    if (!isScalar(value) && !(Array.isArray(value) && value.every((item) => isScalar(item)))) {
      throw new Error(`schema 校验失败：${path}.value 必须为标量或标量数组`)
    }
    return
  }
  throw new Error(`schema 校验失败：${path} 操作数缺少 field、value 或 fn`)
}

/**
 * 校验函数操作数 AST。
 * @param raw 原始对象
 * @param path 字段路径
 * @param depth 当前深度
 */
function validateFunctionAst(raw: Record<string, unknown>, path: string, depth: number): void {
  assertAllowedKeys(Object.keys(raw), ['fn', 'args'], path)
  if (typeof raw.fn !== 'string' || !(EXPRESSION_FUNCTIONS as readonly string[]).includes(raw.fn)) {
    throw new Error(`schema 校验失败：${path}.fn 必须为 ${EXPRESSION_FUNCTIONS.join('|')} 之一`)
  }
  if (raw.args === undefined || raw.args === null) return
  if (!Array.isArray(raw.args)) {
    throw new Error(`schema 校验失败：${path}.args 必须为数组`)
  }
  if (raw.args.length > MAX_EXPRESSION_ARGS) {
    throw new Error(`schema 校验失败：${path}.args 最多允许 ${MAX_EXPRESSION_ARGS} 项`)
  }
  raw.args.forEach((arg, index) => validateOperandAst(arg, `${path}.args[${index}]`, depth + 1))
}

/**
 * 断言对象键均在白名单内。
 * @param keys 实际键
 * @param allowed 允许键
 * @param path 字段路径
 */
function assertAllowedKeys(keys: string[], allowed: string[], path: string): void {
  for (const key of keys) {
    if (!allowed.includes(key)) {
      throw new Error(`schema 校验失败：${path} 存在不允许的键「${key}」`)
    }
  }
}

/**
 * 查找翻译文本：有 key 时尝试调用翻译函数；翻译缺失或返回 key 本身时返回 undefined。
 *
 * @param key i18n 键
 * @param t 翻译函数（可选）
 * @returns 翻译后的文本，缺失返回 undefined
 */
export function lookupTranslation(key: string | undefined, t?: TranslateFn): string | undefined {
  if (!key) return undefined
  if (t) {
    try {
      const translated = t(key)
      if (typeof translated === 'string' && translated !== '' && translated !== key) {
        return translated
      }
    } catch {
      // 翻译函数异常按缺失处理
    }
  }
  // 全局 i18n 注入点（宿主应用可挂载 window.__APEX_I18N__ = { t }）
  const globalTranslator = (globalThis as { __APEX_I18N__?: { t?: TranslateFn } }).__APEX_I18N__?.t
  if (typeof globalTranslator === 'function' && globalTranslator !== t) {
    try {
      const translated = globalTranslator(key)
      if (typeof translated === 'string' && translated !== '' && translated !== key) {
        return translated
      }
    } catch {
      // 忽略全局翻译异常
    }
  }
  return undefined
}

/**
 * 解析 schema 文本（标题/标签/占位/校验消息）：有 key 时尝试翻译，缺失回退原文。
 *
 * @param text 原文（缺失时为空串）
 * @param key i18n 键（可选）
 * @param t 翻译函数（可选）
 * @returns 最终展示文本
 */
export function resolveSchemaText(text: string | undefined, key: string | undefined, t?: TranslateFn): string {
  const source = text ?? ''
  const translated = lookupTranslation(key, t)
  if (translated !== undefined) return translated
  return source
}
