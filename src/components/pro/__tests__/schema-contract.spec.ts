/**
 * 低代码 schema 双端契约夹具测试
 * ------------------------------------------------------------------
 * 读取共享夹具 `fixtures/lowcode-schema-cases.json`：
 * - 合法用例：deserializeFormSchema / deserializePageSchema 不抛错
 * - 非法用例：抛出 `schema 校验失败：` 前缀错误，且错误信息包含期望字段路径
 */
import { describe, expect, it } from 'vitest'
import fixtures from './fixtures/lowcode-schema-cases.json'
import { deserializeFormSchema, deserializePageSchema } from '../schema'

interface SchemaCase {
  name: string
  valid: boolean
  path?: string
  schema: Record<string, unknown>
}

const cases = fixtures as { formCases: SchemaCase[]; pageCases: SchemaCase[] }

/** 断言非法用例抛出带期望路径的校验错误 */
function expectInvalid(deserialize: (json: string) => unknown, item: SchemaCase): void {
  let message = ''
  try {
    deserialize(JSON.stringify(item.schema))
  } catch (error) {
    message = error instanceof Error ? error.message : String(error)
  }
  expect(message, `用例 ${item.name} 应校验失败`).not.toBe('')
  expect(message).toContain('schema 校验失败：')
  expect(message).toContain(item.path ?? '')
}

describe('低代码 schema 契约夹具：表单', () => {
  for (const item of cases.formCases) {
    it(`${item.name}（${item.valid ? '合法' : '非法'}）`, () => {
      if (item.valid) {
        expect(() => deserializeFormSchema(JSON.stringify(item.schema))).not.toThrow()
      } else {
        expectInvalid(deserializeFormSchema, item)
      }
    })
  }
})

describe('低代码 schema 契约夹具：页面', () => {
  for (const item of cases.pageCases) {
    it(`${item.name}（${item.valid ? '合法' : '非法'}）`, () => {
      if (item.valid) {
        expect(() => deserializePageSchema(JSON.stringify(item.schema))).not.toThrow()
      } else {
        expectInvalid(deserializePageSchema, item)
      }
    })
  }
})
