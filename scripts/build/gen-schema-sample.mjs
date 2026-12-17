#!/usr/bin/env node
/**
 * schema 样例 → VIEW_REGISTRY 片段与权限码清单（2026-12-14 新增）
 * ------------------------------------------------------------------
 * 背景
 *   FE-034 规格登记的「新增页面必改 4 处」：视图文件 / VIEW_REGISTRY / 后端菜单 / 权限码。
 *   其中「VIEW_REGISTRY 条目」与「权限码清单」两项可由 schema 自动推导，
 *   本脚本负责这件事，避免手写注册表与实际 schema 漂移。
 *
 * 与 gen-view-registry.mjs 的分工
 *   · gen-view-registry.mjs：校验「已在注册表里的项 → 视图文件是否存在」，
 *     并检查 views 目录里是否有未登记的页面（面向存量手写页面，fail-closed allowlist）。
 *   · 本脚本：从 schema 文件推导「应登记什么」（面向模板化后的新增页面）。
 *   两者互补，不互相替代；本脚本不会修改 dynamic.ts。
 *
 * 用法
 *   node scripts/build/gen-schema-sample.mjs            # 打印推导结果（默认 dry-run）
 *   node scripts/build/gen-schema-sample.mjs --check    # 校验基线声明与 schema 一致，不一致 exit 1
 *   node scripts/build/gen-schema-sample.mjs --emit     # 输出可直接粘贴的注册表片段
 *
 * 边界（重要）
 *   · 只扫描 `src/components/pro/samples/*.schema.ts`，不扫描 views——
 *     生产页面尚未迁移到 schema 的，本脚本不会凭空生成条目。
 *   · 样例不注册真实路由（无 component 键、无菜单），因此 --emit 输出**只作参考形态**，
 *     粘贴前必须人工确认 component 键与后端菜单种子一致。
 *   · 权限码依赖静态文本提取（`PERMISSIONS.x.y`），不做 TypeScript 语义分析；
 *     提取不到时会显式提示而非静默跳过。
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..')
const SAMPLES_DIR = join(ROOT, 'src/components/pro/samples')
const PERMISSIONS_FILE = join(ROOT, 'src/constants/permissions.ts')
const BASELINE = join(ROOT, 'config/architecture-baseline.json')

const args = process.argv.slice(2)
const CHECK = args.includes('--check')
const EMIT = args.includes('--emit')

/** 从权限常量表建立 `system.config.update` 形态的反查表（用于把 PERMISSIONS.x.y 还原成字符串值） */
function loadPermissionValues() {
  const source = readFileSync(PERMISSIONS_FILE, 'utf8')
  const map = new Map()
  // 形如：  role_create: 'system:role:create',
  const lineRe = /^\s{2,}(['"]?[\w-]+['"]?)\s*:\s*'([^']+)'\s*,/gm
  let match
  while ((match = lineRe.exec(source)) !== null) {
    const key = match[1].replace(/['"]/g, '')
    const value = match[2]
    map.set(key, value)
  }
  return map
}

/**
 * 解析单个 schema 文件，提取：
 *   - key（PageSchema.key）
 *   - title（PageSchema.title）
 *   - 引用的 PERMISSIONS.x.y 访问路径 → 权限码字符串
 *   - 是否只读（form 为空数组且 rowActions 为空）
 *
 * 取值范围限定在 `: PageSchema<...> = {` 之后的对象体内，
 * 否则会命中文件里更早出现的 `key: 'enable'` 这类菜单项字面量。
 */
function parseSample(file) {
  const source = readFileSync(file, 'utf8')

  const schemaStart = source.search(/:\s*PageSchema\s*</)
  const body = schemaStart >= 0 ? source.slice(schemaStart) : source

  const key = body.match(/\bkey:\s*'([^']+)'/)?.[1] ?? null
  const title = body.match(/\btitle:\s*'([^']+)'/)?.[1] ?? null

  const permRefs = new Set()
  const permRe = /PERMISSIONS\.([A-Za-z_$][\w$]*)(?:\.([A-Za-z_$][\w$]*))?/g
  let m
  while ((m = permRe.exec(source)) !== null) {
    // 只收集叶子访问（PERMISSIONS.group.key）
    if (m[2]) permRefs.add(`${m[1]}.${m[2]}`)
  }

  const readOnly = /form:\s*\[\s*\]/.test(source) && /rowActions:\s*\[\s*\]/.test(source)

  return {
    file: basename(file),
    path: `src/components/pro/samples/${basename(file)}`,
    key,
    title,
    permissionRefs: [...permRefs].sort(),
    readOnly,
  }
}

function main() {
  let files = []
  try {
    files = readdirSync(SAMPLES_DIR).filter((f) => f.endsWith('.schema.ts')).sort()
  } catch {
    console.error(`[gen-schema] 样例目录不存在：${SAMPLES_DIR}`)
    return 2
  }

  if (files.length === 0) {
    console.error('[gen-schema] 样例目录为空，无内容可推导')
    return 2
  }

  const permValues = loadPermissionValues()
  const samples = files.map((f) => parseSample(join(SAMPLES_DIR, f)))

  /** 问题集合：静态提取失败不静默跳过 */
  const problems = []
  for (const sample of samples) {
    if (!sample.key) problems.push(`${sample.file}: 未提取到 schema.key`)
    if (!sample.title) problems.push(`${sample.file}: 未提取到 schema.title`)
    for (const ref of sample.permissionRefs) {
      const leaf = ref.split('.')[1]
      if (!permValues.has(leaf)) {
        problems.push(`${sample.file}: PERMISSIONS.${ref} 的叶子键「${leaf}」未在 constants/permissions.ts 找到`)
      }
    }
  }

  if (EMIT) {
    console.log('// ---- VIEW_REGISTRY 参考片段（样例不注册真实路由，粘贴前须核对后端菜单 component）----')
    for (const sample of samples) {
      const guess = sample.key.replace(/^sample-/, '')
      console.log(`  '${guess}/index': () => import('@/views/${guess}/index.vue'),`)
    }
    console.log('')
    console.log('// ---- 页面权限码清单 ----')
    for (const sample of samples) {
      const codes = sample.permissionRefs.map((r) => permValues.get(r.split('.')[1]) ?? `?${r}`)
      console.log(`// ${sample.title}（${sample.file}）`)
      if (codes.length === 0) {
        console.log('//   （无权限码；只读页或权限由路由层控制）')
      } else {
        for (const code of [...new Set(codes)].sort()) console.log(`//   ${code}`)
      }
    }
    return problems.length ? 1 : 0
  }

  if (CHECK) {
    // 校验基线声明的 samples 列表是否与实际文件一一对应
    const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'))
    const declared = baseline.frontend?.schemaRenderer?.samples ?? []
    const actual = samples.map((s) => s.path).sort()
    const declaredSorted = [...declared].sort()
    const missing = declaredSorted.filter((d) => !actual.includes(d))
    const extra = actual.filter((a) => !declaredSorted.includes(a))
    if (missing.length) problems.push(`基线声明了不存在的样例：${missing.join(', ')}`)
    if (extra.length) problems.push(`存在未在基线登记的样例：${extra.join(', ')}`)
  }

  const summaryMode = CHECK ? '校验' : '推导'
  console.log(`== schema 样例${summaryMode}（${samples.length} 个文件）==`)
  for (const sample of samples) {
    const codes = sample.permissionRefs.map((r) => permValues.get(r.split('.')[1]) ?? `?${r}`)
    console.log(`  · ${sample.title ?? '(无标题)'} [${sample.key ?? '(无 key)'}] ${sample.readOnly ? '只读' : '可写'}`)
    console.log(`    文件：${sample.path}`)
    console.log(`    权限码：${codes.length ? [...new Set(codes)].sort().join(', ') : '（无）'}`)
  }

  if (problems.length) {
    console.log('')
    for (const problem of problems) console.log(`  [WARN] ${problem}`)
    console.log(`  ${summaryMode}结果：${problems.length} 项问题`)
    return 1
  }

  console.log(`  ${summaryMode}结果：0 项问题`)
  return 0
}

process.exit(main())
