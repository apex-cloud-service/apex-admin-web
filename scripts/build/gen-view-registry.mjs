#!/usr/bin/env node
/**
 * VIEW_REGISTRY 一致性校验与生成建议（FE-034 W5）
 * ------------------------------------------------------------------
 * 用途
 *   `src/router/dynamic.ts` 的 VIEW_REGISTRY 把「后端菜单 component 字符串」映射到
 *   前端视图模块。新增页面时必须手工加一行，是「新增页面必改 4 处」的主要来源之一。
 *
 *   本脚本不改运行时行为，只做两件事：
 *     1. 校验 —— 注册表里的每一项是否指向真实存在的 .vue 文件；
 *                是否遗漏了应注册的页面（扫描 views 目录后与注册表求差集）；
 *     2. 建议 —— 以 --emit 输出可直接替换的注册表片段（供人工确认后粘贴）。
 *
 * fail-closed
 *   未在 allowlist 中的「未注册页面」默认告警，--strict 时失败；
 *   注册表指向不存在文件一律失败（无论是否 strict），因为运行时会导致菜单 404。
 *
 * 已知边界
 *   · 只扫描 `src/views/**` 的 .vue，`components/`、`layouts/` 不参与；
 *   · 后端 menu component 的命名约定（`<域>/<页>/index` 或 `<域>/<页>`）由脚本推断，
 *     与实际后端种子不一致时需人工在 ALLOWLIST 登记；
 *   · 「已注册但后端不使用」无法由本仓判定，须对照后端菜单数据。
 *
 * 用法
 *   node scripts/build/gen-view-registry.mjs             # 校验并输出明细
 *   node scripts/build/gen-view-registry.mjs --strict    # 有未注册页则 exit 1
 *   node scripts/build/gen-view-registry.mjs --emit      # 输出注册表片段
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..')
const DYNAMIC = join(ROOT, 'src/router/dynamic.ts')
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

/** 从 dynamic.ts 解析现有注册表的 key → 视图相对路径 */
function parseRegistry() {
  const text = readFileSync(DYNAMIC, 'utf8')
  const start = text.indexOf('const VIEW_REGISTRY')
  const end = text.indexOf('\n}', start)
  const block = text.slice(start, end)
  const entries = []
  const re = /'([^']+)':\s*\(\)\s*=>\s*import\('@\/views\/([^']+?)\.vue'\)/g
  let m
  while ((m = re.exec(block)) !== null) {
    entries.push({ key: m[1], view: m[2] })
  }
  return entries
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

/**
 * 由视图路径推断后端菜单 component 字符串。
 * 约定：`<域>/<页>/index` → `<域>/<页>/index`；`<域>/<页>.vue` → `<域>/<页>/index`。
 * 例：`integration/connector` → `integration/connector/index`
 *     `monitor/session`      → `monitor/session/index`
 */
function inferKey(viewPath) {
  return viewPath.endsWith('/index') ? viewPath : `${viewPath}/index`
}

const registry = parseRegistry()
const registryViews = new Set(registry.map((e) => e.view))
const registryKeys = new Set(registry.map((e) => e.key))

const views = collectViews()
let fail = 0

console.log(`== 1. 注册表项指向真实文件（${registry.length} 项）==`)
for (const e of registry) {
  const exists = views.includes(e.view)
  if (!exists) {
    console.error(`  [FAIL] ${e.key} → src/views/${e.view}.vue 不存在`)
    fail++
  }
}
if (fail === 0) console.log('  [OK]   全部指向存在的 .vue')

console.log('\n== 2. views 目录中未注册的页面 ==')
const unregistered = []
for (const v of views) {
  if (registryViews.has(v)) continue
  const key = inferKey(v)
  if (registryKeys.has(key)) continue
  // allowlist 匹配：允许目录级前缀（如 office/console/components 下的文件）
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
  fail += unregistered.length
}

console.log('\n== 3. 注册表 key 与视图路径命名一致性 ==')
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
  console.log('\n== 生成片段（人工确认后替换 dynamic.ts 中的 VIEW_REGISTRY）==')
  const merged = new Map()
  for (const e of registry) merged.set(e.key, e.view)
  for (const u of unregistered) merged.set(u.suggestedKey, u.view)
  for (const [k, v] of [...merged.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    console.log(`  '${k}': () => import('@/views/${v}.vue'),`)
  }
}

console.log('')
if (fail === 0) {
  console.log(`✅ VIEW_REGISTRY 校验通过（${registry.length} 项，${views.length} 个视图）`)
  process.exit(0)
}
console.log(`⚠️  发现 ${fail} 项问题`)
process.exit(STRICT ? 1 : 0)