/**
 * 结构化表达式求值器测试
 * ------------------------------------------------------------------
 * 覆盖比较/逻辑/取反/函数操作数、字段与字面量操作数、i18n 解析与安全失败返回 undefined。
 */
import { describe, expect, it } from 'vitest'
import { evaluateExpression, lookupTranslation, resolveSchemaText, validateExpressionAst } from '../expression'

describe('evaluateExpression 比较运算', () => {
  const model = { status: 1, name: '张三', tags: ['vip', 'new'], amount: '100', text: 'hello world' }

  it('eq/ne 支持宽松相等（数字与数字字符串）', () => {
    expect(evaluateExpression({ op: 'eq', left: { field: 'status' }, right: { value: 1 } }, model)).toBe(true)
    expect(evaluateExpression({ op: 'eq', left: { field: 'amount' }, right: { value: 100 } }, model)).toBe(true)
    expect(evaluateExpression({ op: 'ne', left: { field: 'status' }, right: { value: 0 } }, model)).toBe(true)
    expect(evaluateExpression({ op: 'eq', left: { field: 'name' }, right: { value: '李四' } }, model)).toBe(false)
  })

  it('gt/gte/lt/lte 数值与字符串比较', () => {
    expect(evaluateExpression({ op: 'gt', left: { field: 'amount' }, right: { value: 50 } }, model)).toBe(true)
    expect(evaluateExpression({ op: 'gte', left: { field: 'amount' }, right: { value: 100 } }, model)).toBe(true)
    expect(evaluateExpression({ op: 'lt', left: { field: 'status' }, right: { value: 2 } }, model)).toBe(true)
    expect(evaluateExpression({ op: 'lte', left: { field: 'status' }, right: { value: 0 } }, model)).toBe(false)
    expect(evaluateExpression({ op: 'gt', left: { value: 'b' }, right: { value: 'a' } }, model)).toBe(true)
  })

  it('in 判断值是否在数组/字符串中', () => {
    expect(evaluateExpression({ op: 'in', left: { value: 'vip' }, right: { field: 'tags' } }, model)).toBe(true)
    expect(evaluateExpression({ op: 'in', left: { value: 'other' }, right: { field: 'tags' } }, model)).toBe(false)
    expect(evaluateExpression({ op: 'in', left: { value: 'world' }, right: { field: 'text' } }, model)).toBe(true)
  })

  it('contains 判断数组/字符串是否包含目标值', () => {
    expect(evaluateExpression({ op: 'contains', left: { field: 'tags' }, right: { value: 'new' } }, model)).toBe(true)
    expect(evaluateExpression({ op: 'contains', left: { field: 'text' }, right: { value: 'hello' } }, model)).toBe(true)
    expect(evaluateExpression({ op: 'contains', left: { field: 'text' }, right: { value: 'xyz' } }, model)).toBe(false)
  })
})

describe('evaluateExpression 逻辑与取反', () => {
  const model = { a: 1, b: 0, name: 'x' }

  it('and/or 求值', () => {
    expect(
      evaluateExpression(
        {
          op: 'and',
          args: [
            { op: 'eq', left: { field: 'a' }, right: { value: 1 } },
            { op: 'eq', left: { field: 'name' }, right: { value: 'x' } },
          ],
        },
        model,
      ),
    ).toBe(true)
    expect(
      evaluateExpression(
        {
          op: 'and',
          args: [
            { op: 'eq', left: { field: 'a' }, right: { value: 2 } },
            { op: 'eq', left: { field: 'name' }, right: { value: 'x' } },
          ],
        },
        model,
      ),
    ).toBe(false)
    expect(
      evaluateExpression(
        {
          op: 'or',
          args: [
            { op: 'eq', left: { field: 'b' }, right: { value: 1 } },
            { op: 'eq', left: { field: 'name' }, right: { value: 'x' } },
          ],
        },
        model,
      ),
    ).toBe(true)
  })

  it('not 取反（left 可为表达式或操作数）', () => {
    expect(
      evaluateExpression({ op: 'not', left: { op: 'eq', left: { field: 'b' }, right: { value: 1 } } }, model),
    ).toBe(true)
    expect(evaluateExpression({ op: 'not', left: { field: 'b' } }, model)).toBe(true)
  })
})

describe('evaluateExpression 函数与计算', () => {
  it('concat/upper/lower', () => {
    expect(
      evaluateExpression(
        { fn: 'concat', args: [{ field: 'first' }, { value: '-' }, { field: 'last' }] },
        { first: '张', last: '三' },
      ),
    ).toBe('张-三')
    expect(evaluateExpression({ fn: 'upper', args: [{ value: 'abc' }] }, {})).toBe('ABC')
    expect(evaluateExpression({ fn: 'lower', args: [{ value: 'ABC' }] }, {})).toBe('abc')
  })

  it('sum/avg 支持数组与数字参数', () => {
    expect(evaluateExpression({ fn: 'sum', args: [{ field: 'nums' }, { value: 5 }] }, { nums: [1, 2, 3] })).toBe(11)
    expect(evaluateExpression({ fn: 'avg', args: [{ field: 'nums' }] }, { nums: [2, 4] })).toBe(3)
    expect(evaluateExpression({ fn: 'avg', args: [] }, {})).toBe(0)
  })

  it('dateAdd 与 formatDate 简单日期处理', () => {
    expect(evaluateExpression({ fn: 'dateAdd', args: [{ value: '2026-12-01 08:00:00' }, { value: 2 }] }, {})).toBe(
      '2026-12-03 08:00:00',
    )
    expect(
      evaluateExpression(
        { fn: 'formatDate', args: [{ value: '2026-12-01 08:05:09' }, { value: 'YYYY/MM/DD HH:mm' }] },
        {},
      ),
    ).toBe('2026/12/01 08:05')
  })

  it('函数作为比较操作数', () => {
    expect(
      evaluateExpression(
        {
          op: 'eq',
          left: { fn: 'concat', args: [{ field: 'a' }, { field: 'b' }] },
          right: { value: 'xy' },
        },
        { a: 'x', b: 'y' },
      ),
    ).toBe(true)
  })
})

describe('evaluateExpression 安全失败', () => {
  it('非法结构、未知运算符、空输入返回 undefined 而不抛异常', () => {
    expect(evaluateExpression(undefined, {})).toBeUndefined()
    expect(evaluateExpression(null, {})).toBeUndefined()
    expect(evaluateExpression('1+1', {})).toBeUndefined()
    expect(evaluateExpression({ op: 'eval', left: { value: 1 }, right: { value: 1 } }, {})).toBeUndefined()
    expect(evaluateExpression({ fn: 'exec', args: [{ value: 'x' }] }, {})).toBeUndefined()
    expect(evaluateExpression({ op: 'eq', left: { value: 1 } }, {})).toBeUndefined()
  })

  it('不会执行注入的代码字符串（不使用 eval）', () => {
    const model = { x: 1 }
    expect(evaluateExpression({ op: 'eq', left: { field: 'x' }, right: { value: 'process.exit(1)' } }, model)).toBe(
      false,
    )
  })
})

describe('validateExpressionAst 结构校验', () => {
  it('接受合法表达式', () => {
    const expr = {
      op: 'and',
      args: [
        { op: 'eq', left: { field: 'status' }, right: { value: 1 } },
        { fn: 'concat', args: [{ field: 'a' }, { value: 'x' }] },
      ],
    }
    expect(validateExpressionAst(expr, 'form[0].visibleWhen')).toEqual(expr)
  })

  it('拒绝非法 op/fn、未知键与深度超限', () => {
    expect(() => validateExpressionAst({ op: 'eval' }, 'e')).toThrow('op 必须为')
    expect(() => validateExpressionAst({ fn: 'exec' }, 'e')).toThrow('fn 必须为')
    expect(() => validateExpressionAst({ op: 'eq', left: { field: 'a' }, right: { value: 1 }, extra: 1 }, 'e')).toThrow(
      '存在不允许的键',
    )
    let deep: Record<string, unknown> = { op: 'eq', left: { field: 'a' }, right: { value: 1 } }
    for (let i = 0; i < 10; i += 1) {
      deep = { op: 'not', left: deep }
    }
    expect(() => validateExpressionAst(deep, 'e')).toThrow('嵌套深度')
  })

  it('拒绝 args 超长与非法操作数', () => {
    const args = Array.from({ length: 21 }, () => ({ value: 1 }))
    expect(() => validateExpressionAst({ op: 'and', args }, 'e')).toThrow('最多允许 20 项')
    expect(() => validateExpressionAst({ op: 'eq', left: { value: { nested: 1 } }, right: { value: 1 } }, 'e')).toThrow(
      '标量或标量数组',
    )
    expect(() => validateExpressionAst({ op: 'eq', left: {}, right: { value: 1 } }, 'e')).toThrow('缺少')
  })
})

describe('resolveSchemaText / lookupTranslation', () => {
  const t = (key: string): string | undefined => {
    const dict: Record<string, string> = { 'form.title': '客户表单', 'field.name': '名称' }
    return dict[key] ?? key
  }

  it('有翻译时返回译文，缺失或返回 key 本身时回退原文', () => {
    expect(resolveSchemaText('客户', 'form.title', t)).toBe('客户表单')
    expect(resolveSchemaText('姓名', 'field.name', t)).toBe('名称')
    expect(resolveSchemaText('姓名', 'field.missing', t)).toBe('姓名')
    expect(resolveSchemaText('姓名', undefined, t)).toBe('姓名')
    expect(resolveSchemaText('姓名', 'field.name')).toBe('姓名')
  })

  it('翻译函数抛错时安全回退原文', () => {
    const broken = (): string => {
      throw new Error('boom')
    }
    expect(resolveSchemaText('原文', 'any.key', broken)).toBe('原文')
    expect(lookupTranslation('any.key', broken)).toBeUndefined()
  })
})
