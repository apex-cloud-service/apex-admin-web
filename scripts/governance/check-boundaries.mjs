#!/usr/bin/env node
/**
 * 前端平台/业务域依赖边界检查（FE-045 W4）
 * ------------------------------------------------------------------
 * 规则：
 *   1. platform-no-business：`src/platform/**` 不得依赖 `src/views/**` 或 `src/features/**`；
 *   2. cross-domain：`src/views/<A>/**` 与 `src/features/<A>/**` 不得依赖其他业务域
 *      `src/views/<B>/**`、`src/features/<B>/**`（A !== B）；
 *   3. no-direct-axios：`src/views/**` 与 `src/features/**` 不得直接 import axios，
 *      必须经统一请求内核 `@/utils/request` 或其平台再导出。
 *
 * 存量违规登记在 `config/frontend-boundary-baseline.json`；新增违规一律失败，
 * 基线只允许通过架构评审后显式调整。
 *
 * 用法：node scripts/governance/check-boundaries.mjs
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const SRC = join(ROOT, 'src')
const BASELINE = join(ROOT, 'config/frontend-boundary-baseline.json')

/** 递归收集 src 下的 ts/vue 源文件（排除测试与类型声明） */
function sourceFiles(dir = SRC, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) {
      if (name === '__tests__' || name === 'test') continue
      sourceFiles(full, acc)
    } else if ((name.endsWith('.ts') || name.endsWith('.vue')) && !name.endsWith('.spec.ts')) {
      acc.push(full)
    }
  }
  return acc
}

/** 提取 import / export from / 动态 import 的模块说明符 */
function extractSpecifiers(text) {
  const specs = []
  const patterns = [
    /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ]
  for (const re of patterns) {
    let m
    while ((m = re.exec(text)) !== null) specs.push(m[1])
  }
  return specs
}

/** 将模块说明符解析为相对仓库根的项目路径（仅处理 @/ 与相对路径） */
function resolveTarget(fromFile, spec) {
  if (spec === 'axios' || spec.startsWith('axios/')) return 'node_modules/axios'
  let base = null
  if (spec.startsWith('@/')) base = join(SRC, spec.slice(2))
  else if (spec.startsWith('.')) base = resolve(dirname(fromFile), spec)
  if (!base) return null
  const normalized = relative(ROOT, base).replace(/\\/g, '/')
  return normalized.replace(/\.(ts|vue|js|mjs)$/, '')
}

function domainOf(projectPath, prefix) {
  if (!projectPath.startsWith(prefix)) return null
  const rest = projectPath.slice(prefix.length)
  const slash = rest.indexOf('/')
  return slash > 0 ? rest.slice(0, slash) : null
}

const violations = []
for (const file of sourceFiles()) {
  const rel = relative(ROOT, file).replace(/\\/g, '/')
  const text = readFileSync(file, 'utf8')
  for (const spec of extractSpecifiers(text)) {
    const target = resolveTarget(file, spec)
    if (!target) continue
    const id = (rule) => `${rel}|${rule}|${target}`

    if (rel.startsWith('src/platform/')) {
      if (target.startsWith('src/views/') || target.startsWith('src/features/')) {
        violations.push(id('platform-no-business'))
      }
    }
    const sourceViewDomain = domainOf(rel, 'src/views/')
    const sourceFeatureDomain = domainOf(rel, 'src/features/')
    if (sourceViewDomain || sourceFeatureDomain) {
      if (target === 'node_modules/axios') {
        violations.push(id('no-direct-axios'))
      }
      const targetViewDomain = domainOf(target, 'src/views/')
      const targetFeatureDomain = domainOf(target, 'src/features/')
      if (
        (sourceViewDomain && targetViewDomain && sourceViewDomain !== targetViewDomain) ||
        (sourceViewDomain && targetFeatureDomain && sourceViewDomain !== targetFeatureDomain) ||
        (sourceFeatureDomain && targetFeatureDomain && sourceFeatureDomain !== targetFeatureDomain) ||
        (sourceFeatureDomain && targetViewDomain && sourceFeatureDomain !== targetViewDomain)
      ) {
        violations.push(id('cross-domain'))
      }
    }
  }
}

const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')).violations || [] : []
const baselineSet = new Set(baseline)
const newViolations = [...new Set(violations)].filter((v) => !baselineSet.has(v)).sort()

console.log(`前端边界检查：扫描完成，基线违规 ${baseline.length} 项，本次发现 ${new Set(violations).size} 项`)
if (baseline.length > 0) {
  for (const item of baseline) console.log(`  [BASELINE] ${item}`)
}
if (newViolations.length > 0) {
  for (const item of newViolations) console.error(`  [FAIL] ${item}`)
  console.error(`❌ 新增边界违规 ${newViolations.length} 项；规则见脚本头注释，禁止绕过统一内核或跨业务域直连`)
  process.exit(1)
}
if (baseline.length > 0 && new Set(violations).size < baseline.length) {
  console.log('  [INFO] 部分基线违规已消除，可在评审后同步收缩基线')
}
console.log('✅ 前端平台/业务域边界检查通过')
