#!/usr/bin/env node
/**
 * 跨仓核心契约字段对拍（FE-045 W1）
 * ------------------------------------------------------------------
 * 读取 `config/contracts.baseline.json` 中声明的契约，分别解析后端 Java DTO 字段与
 * 前端 TypeScript 接口字段：
 *   - sharedFields 必须两侧同时存在；
 *   - 两侧多出的字段必须显式登记在 backendOnly / frontendOnly；
 *   - 任何未分类字段变化均视为契约漂移并失败。
 *
 * 只约束已声明契约，存量未收口接口不在此清单内。
 * 用法：node scripts/governance/check-contracts.mjs
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const MANIFEST = join(ROOT, 'config/contracts.baseline.json')

/** 去掉 Java 单行/块注释，避免注释中的字段示例干扰解析 */
function stripJavaComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
}

/** 去掉 TS 单行/块注释 */
function stripTsComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
}

/** 按顶层分隔符切分（忽略泛型、注解参数与方法括号内的逗号） */
function splitTopLevel(text, separator = ',') {
  const parts = []
  let current = ''
  let depth = 0
  for (const ch of text) {
    if ('(<[{'.includes(ch)) depth++
    if (')>]}'.includes(ch)) depth = Math.max(0, depth - 1)
    if (ch === separator && depth === 0) {
      parts.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  parts.push(current)
  return parts
}

/** 解析 Java 类/记录的 JSON 可见字段名（跳过 static、@JsonIgnore 字段） */
function javaFields(text) {
  const source = stripJavaComments(text)
  const fields = new Set()
  const fieldPattern = /((?:@[\w.]+(?:\([^)]*\))?\s*)*)private\s+(?!static\b)[\w$.<>?,\[\]\s]+\s+(\w+)\s*(?:=[^;]*)?;/g
  let match
  while ((match = fieldPattern.exec(source))) {
    const annotations = match[1] || ''
    const name = match[2]
    if (name === 'serialVersionUID') continue
    if (/@(?:[\w.]+\.)?JsonIgnore\b/.test(annotations)) continue
    fields.add(name)
  }
  // 支持 record 组件声明（逐组件跳过 @JsonIgnore）
  const components = recordComponents(source)
  if (components !== null) {
    for (const part of splitTopLevel(components)) {
      if (/@(?:[\w.]+\.)?JsonIgnore\b/.test(part)) continue
      const cleaned = part.replace(/@[\w.]+(?:\([^)]*\))?/g, '').trim()
      const name = cleaned.split(/\s+/).pop()
      if (name) fields.add(name)
    }
  }
  return fields
}

/** 提取 record 头部括号内的组件声明（按括号深度配对，兼容带参注解） */
function recordComponents(source) {
  const match = /\brecord\s+\w+(?:<[^>]*>)?\s*\(/.exec(source)
  if (!match) return null
  const start = match.index + match[0].length
  let depth = 0
  for (let i = start; i < source.length; i++) {
    if (source[i] === '(') depth++
    if (source[i] === ')') {
      if (depth === 0) return source.slice(start, i)
      depth--
    }
  }
  return null
}

/** 解析 TS interface 字段名（支持泛型声明） */
function tsInterfaceFields(text, typeName) {
  const source = stripTsComments(text)
  const start = source.search(new RegExp(`export\\s+interface\\s+${typeName}\\b`))
  if (start < 0) return null
  const brace = source.indexOf('{', start)
  if (brace < 0) return null
  let depth = 0
  let end = -1
  for (let i = brace; i < source.length; i++) {
    if (source[i] === '{') depth++
    if (source[i] === '}') {
      depth--
      if (depth === 0) {
        end = i
        break
      }
    }
  }
  if (end < 0) return null
  // 仅提取顶层字段，排除嵌套对象类型内字段
  const body = source.slice(brace + 1, end)
  const fields = new Set()
  let nested = 0
  for (const line of body.split('\n')) {
    const trimmed = line.trim()
    const match = trimmed.match(/^(\w+)\??\s*:/)
    if (nested === 0 && match) fields.add(match[1])
    nested += (trimmed.match(/\{/g) || []).length - (trimmed.match(/\}/g) || []).length
  }
  return fields
}

function fail(message) {
  console.error(`  [FAIL] ${message}`)
  return 1
}

let failures = 0
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
const contracts = manifest.contracts || []
console.log(`跨仓契约字段对拍：共 ${contracts.length} 项已声明契约`)

for (const contract of contracts) {
  const backendPath = resolve(ROOT, contract.backendFile)
  const frontendPath = resolve(ROOT, contract.frontendFile)
  const backendSnapshot = new Set(contract.backendFields || [])
  let backendFields
  if (existsSync(backendPath)) {
    backendFields = javaFields(readFileSync(backendPath, 'utf8'))
    for (const field of backendFields) {
      if (!backendSnapshot.has(field)) {
        failures += fail(`${contract.id} 后端源码新增字段 ${field} 未登记到 backendFields 基线`)
      }
    }
    for (const field of backendSnapshot) {
      if (!backendFields.has(field)) {
        failures += fail(`${contract.id} backendFields 基线登记的 ${field} 已不在后端源码中`)
      }
    }
  } else {
    // 单仓 CI 检出不包含同级后端仓库时，按已登记的后端字段快照对拍；本地双仓可额外校验源码
    console.log(`  [SKIP] 未找到同级后端仓库，按 backendFields 快照对拍：${contract.id}`)
    backendFields = backendSnapshot
  }
  if (!existsSync(frontendPath)) {
    failures += fail(`${contract.id} 前端类型文件不存在：${contract.frontendFile}`)
    continue
  }
  const frontendFields = tsInterfaceFields(readFileSync(frontendPath, 'utf8'), contract.frontendType)
  if (!frontendFields) {
    failures += fail(`${contract.id} 前端未找到 interface ${contract.frontendType}`)
    continue
  }
  const shared = new Set(contract.sharedFields || [])
  const backendOnly = new Set(contract.backendOnly || [])
  const frontendOnly = new Set(contract.frontendOnly || [])

  // 分类集合必须互斥，避免同一字段被重复归类掩盖漂移
  const categories = [
    ['sharedFields', shared],
    ['backendOnly', backendOnly],
    ['frontendOnly', frontendOnly],
  ]
  for (let i = 0; i < categories.length; i++) {
    for (let j = i + 1; j < categories.length; j++) {
      for (const field of categories[i][1]) {
        if (categories[j][1].has(field)) {
          failures += fail(
            `${contract.id} 字段 ${field} 同时登记在 ${categories[i][0]} 与 ${categories[j][0]}（分类必须互斥）`,
          )
        }
      }
    }
  }

  for (const field of shared) {
    if (!backendFields.has(field)) failures += fail(`${contract.id} 后端缺少 shared 字段 ${field}`)
    if (!frontendFields.has(field)) failures += fail(`${contract.id} 前端缺少 shared 字段 ${field}`)
  }
  for (const field of backendFields) {
    if (!shared.has(field) && !backendOnly.has(field)) {
      failures += fail(`${contract.id} 后端出现未分类字段 ${field}（须登记 shared/backendOnly）`)
    }
  }
  for (const field of frontendFields) {
    if (!shared.has(field) && !frontendOnly.has(field)) {
      failures += fail(`${contract.id} 前端出现未分类字段 ${field}（须登记 shared/frontendOnly）`)
    }
  }
  for (const field of [...backendOnly]) {
    if (!backendFields.has(field)) {
      failures += fail(`${contract.id} backendOnly 登记了不存在的字段 ${field}`)
    }
  }
  for (const field of [...frontendOnly]) {
    if (!frontendFields.has(field)) failures += fail(`${contract.id} frontendOnly 登记了不存在的字段 ${field}`)
  }
}

if (failures > 0) {
  console.error(`❌ 契约字段对拍失败：${failures} 项`)
  process.exit(1)
}
console.log('✅ 契约字段对拍通过（已声明契约无漂移）')
