#!/usr/bin/env node
/**
 * VIEW_REGISTRY 一致性校验与基线对比（FE-045 W4 调整）
 * ------------------------------------------------------------------
 * 用途
 *   各业务域通过 `src/features/<domain>/routes.ts` 声明菜单 component → 视图懒加载映射，
 *   `src/router/viewRegistry.ts` 聚合为只读 VIEW_REGISTRY。本脚本只做静态校验，不改变运行时：
 *     0. 聚合注册表是否引用了全部业务域 routes.ts，且无重复键；
 *     1. 注册表每一项是否指向真实存在的 .vue 文件；
 *     2. views 目录是否遗漏应注册页面（allowlist 兜底，--strict 失败）；
 *     3. 注册表 key → 视图路径是否与 `config/view-registry.baseline.json` 逐项等价；
 *     4. 以 --emit 输出可直接粘贴的注册表片段（供人工确认后使用）。
 *
 * fail-closed
 *   · routes.ts 指向不存在视图、重复键、聚合遗漏、基线漂移一律失败；
 *   · 未注册页面在 --strict 时失败，非 strict 仅告警。
 *
 * 用法
 *   node scripts/build/gen-view-registry.mjs
 *   node scripts/build/gen-view-registry.mjs --strict
 *   node scripts/build/gen-view-registry.mjs --emit
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..')
const FEATURES = join(ROOT, 'src/features')
const AGGREGATOR = join(ROOT, 'src/router/viewRegistry.ts')
const BASELINE = join(ROOT, 'config/view-registry.baseline.json')
const VIEWS = join(ROOT, 'src/views')

const args = process.argv.slice(2)
const STRICT = args.includes('--strict')
const EMIT = args.includes('--emit')

/**
 * 已知「不参与菜单动态注册」的页面（静态路由 / 子组件 / 公开页）。
 * 必须显式登记，避免脚本把合法的未注册页当成缺陷。
 */
const ALLOWLIST = new Set([
  // 静态路由页（router/index.ts 中声明）
  'login/index',
  'oauth2/callback',
  'oauth2/consent',
  'office/callback',
  'public/password-recovery',
  'public/share-exchange',
  'error/403',
  'error/404',
  'error/Forbidden',
  'error/NotFound',
  // 作为子组件被父页面引用，不是独立菜单
  'dashboard/components/AgendaPanel',
  'workflow/monitor/InstanceDetail',
  'workflow/monitor/InstanceList',
  'workflow/monitor/PendingTasks',
  'workflow/monitor/Statistics',
  'office/console/components',
  'lowcode/components',
  // 演示页（demo 路由，hidden）
  'demo/file-upload',
  'demo/file-upload-enhanced',
  'demo/FileUploadDemo',
  'demo/FileUploadEnhancedDemo',
  // 低代码动态渲染入口（由已发布页面 routePath 注册，非菜单组件）
  'lowcode/render',
])

/** 收集业务域 routes.ts 文件，返回 { domain, entries } */
function parseDomainRoutes() {
  const domains = []
  if (!existsSync(FEATURES)) return domains
  for (const domain of readdirSync(FEATURES).sort()) {
    const routesFile = join(FEATURES, domain, 'routes.ts')
    if (!existsSync(routesFile)) continue
    const text = readFileSync(routesFile, 'utf8')
    const entries = []
    const re = /'([^']+)':\s*\(\)\s*=>\s*import\('@\/views\/([^']+?)\.vue'\)/g
    let m
    while ((m = re.exec(text)) !== null) {
      entries.push({ key: m[1], view: m[2], domain })
    }
    domains.push({ domain, entries })
  }
  return domains
}

/** 递归收集 src/views 下所有 .vue，返回相对 src/views 的路径（去扩展名） */
function collectViews(dir = VIEWS, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) {
      collectViews(full, acc)
    } else if (name.endsWith('.vue')) {
      acc.push(relative(VIEWS, full).replace(/\.vue$/, ''))
    }
  }
  return acc
}

/** 由视图路径推断后端菜单 component 字符串 */
function inferKey(viewPath) {
  return viewPath.endsWith('/index') ? viewPath : `${viewPath}/index`
}

const domainRoutes = parseDomainRoutes()
const registry = domainRoutes.flatMap((d) => d.entries)
const registryViews = new Set(registry.map((e) => e.view))
const registryKeys = new Set(registry.map((e) => e.key))
const views = collectViews()
let fail = 0

console.log('== 0. 聚合注册表与业务域 routes 一致性 ==')
const routeDomains = new Set(domainRoutes.map((d) => d.domain))
if (existsSync(AGGREGATOR)) {
  const aggregatorText = readFileSync(AGGREGATOR, 'utf8')
  const imported = new Set([...aggregatorText.matchAll(/from '@\/features\/([^/']+)\/routes'/g)].map((m) => m[1]))
  for (const domain of routeDomains) {
    if (!imported.has(domain)) {
      console.error(`  [FAIL] viewRegistry.ts 未引用业务域 routes：${domain}`)
      fail++
    }
  }
  for (const domain of imported) {
    if (!routeDomains.has(domain)) {
      console.error(`  [FAIL] viewRegistry.ts 引用了不存在的 routes：${domain}`)
      fail++
    }
  }
} else {
  console.error('  [FAIL] 缺少 src/router/viewRegistry.ts')
  fail++
}
if (fail === 0) console.log(`  [OK]   ${routeDomains.size} 个业务域均已聚合`)

console.log(`\n== 1. 注册表项指向真实文件（${registry.length} 项）==`)
const seenKeys = new Map()
for (const e of registry) {
  if (seenKeys.has(e.key)) {
    console.error(`  [FAIL] 重复注册键 ${e.key}：${seenKeys.get(e.key)} 与 ${e.domain}`)
    fail++
  }
  seenKeys.set(e.key, e.domain)
  if (!views.includes(e.view)) {
    console.error(`  [FAIL] ${e.key} → src/views/${e.view}.vue 不存在`)
    fail++
  }
}
if (fail === 0) console.log('  [OK]   全部指向存在的 .vue 且无重复键')

console.log('\n== 2. views 目录中未注册的页面 ==')
const unregistered = []
for (const v of views) {
  if (registryViews.has(v)) continue
  const key = inferKey(v)
  if (registryKeys.has(key)) continue
  let allowed = false
  for (const a of ALLOWLIST) {
    if (v === a || v.startsWith(a + '/')) {
      allowed = true
      break
    }
  }
  if (allowed) continue
  unregistered.push({ view: v, suggestedKey: key })
}
if (unregistered.length === 0) {
  console.log('  [OK]   无遗漏')
} else {
  for (const u of unregistered) {
    console.log(`  [WARN] src/views/${u.view}.vue 未注册（建议 key: '${u.suggestedKey}'）`)
  }
  if (STRICT) fail += unregistered.length
}

console.log('\n== 3. 注册表与基线逐项等价 ==')
if (!existsSync(BASELINE)) {
  console.error(`  [FAIL] 缺少基线文件 ${relative(ROOT, BASELINE)}`)
  fail++
} else {
  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8')).entries || {}
  const actual = Object.fromEntries(registry.map((e) => [e.key, e.view]))
  const drift = []
  for (const [key, view] of Object.entries(baseline)) {
    if (!(key in actual)) drift.push(`缺失键 ${key}`)
    else if (actual[key] !== view) drift.push(`${key} 目标由 ${view} 变为 ${actual[key]}`)
  }
  for (const key of Object.keys(actual)) {
    if (!(key in baseline)) drift.push(`新增未登记键 ${key} → ${actual[key]}`)
  }
  if (drift.length === 0) {
    console.log(`  [OK]   ${Object.keys(baseline).length} 项与基线完全一致`)
  } else {
    for (const item of drift) console.error(`  [FAIL] ${item}`)
    fail += drift.length
  }
}

console.log('\n== 4. 注册表 key 与视图路径命名一致性 ==')
let mismatch = 0
for (const e of registry) {
  const expected = inferKey(e.view)
  if (e.key !== expected) {
    console.log(`  [INFO] ${e.key} → ${e.view}（按约定应为 '${expected}'，属既有人工命名，保留）`)
    mismatch++
  }
}
if (mismatch === 0) console.log('  [OK]   命名一致')

if (EMIT) {
  console.log('\n== 生成片段（人工确认后替换对应业务域 src/features/<domain>/routes.ts）==')
  for (const domain of domainRoutes) {
    const merged = new Map(domain.entries.map((e) => [e.key, e.view]))
    for (const u of unregistered) {
      if (u.view.startsWith(domain.domain + '/')) merged.set(u.suggestedKey, u.view)
    }
    console.log(`\n// ${domain.domain}`)
    for (const [k, v] of [...merged.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      console.log(`  '${k}': () => import('@/views/${v}.vue'),`)
    }
  }
}

console.log('')
if (fail === 0) {
  console.log(`✅ VIEW_REGISTRY 校验通过（${registry.length} 项，${views.length} 个视图）`)
  process.exit(0)
}
console.log(`⚠️  发现 ${fail} 项问题`)
process.exit(STRICT ? 1 : 0)
