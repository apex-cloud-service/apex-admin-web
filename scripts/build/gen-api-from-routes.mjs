#!/usr/bin/env node
/**
 * 后端路由 → 前端 API/schema 骨架生成器（FE-034 W6）
 * ------------------------------------------------------------------
 * 目的
 *   评审方案 W6 目标：「后端加一个模块 = 前端零手写」。
 *   本脚本读取后端权威路由清单 `docs/03-api/API_ROUTES.md`（469 条注册行，
 *   388 system + 81 认证中心），对照前端 `src/api/*.ts` 的既有封装，输出：
 *     1. **缺口清单**：后端有、前端未封装的 (方法, 路径) —— 按前缀域名分组
 *     2. **可生成骨架**：为缺口里的标准 CRUD 端点产出 `get/post/put/del` 调用片段
 *     3. **覆盖率统计**：已封装 / 缺口 / 覆盖率，供门禁判断
 *
 * 为什么用 API_ROUTES.md 而不是 OpenAPI
 *   实测 `docs/03-api/openapi/openapi-latest.json` 只有 **78 路径 / 101 真实操作**
 *   （且 `get/post/put/delete/patch` 五个键中 289 个为 null —— 是 SpringDoc 占位骨架），
 *   而实际注册路由 469 条。用它做「零手写」会漏掉 78% 的端点，故**不作为数据源**。
 *
 * 与 `scripts/test/integration/api-route-audit.mjs` 的分工
 *   · audit 脚本：已有的前端 api 函数 → 后端路由**对照审计**（查契约漂移）。
 *   · 本脚本：后端路由 → **生成**前端缺失的调用骨架（查缺口并补）。
 *   两者复用同一份文档解析口径（方法列 / 路径列 / Router / Handler），不互相替代。
 *
 * 用法
 *   node scripts/build/gen-api-from-routes.mjs --backend ../apex-scaffold          # 打印缺口
 *   node scripts/build/gen-api-from-routes.mjs --backend ../apex-scaffold --emit   # 输出骨架片段
 *   node scripts/build/gen-api-from-routes.mjs --backend ../apex-scaffold --check  # 门禁：缺口为 0 才 exit 0
 *
 * 边界（重要）
 *   · 只解析**路由表**，不解析 DTO：生成的函数返回 `Promise<unknown>`，
 *     类型需人工按后端契约补（或后续接入 OpenAPI 全量导出后替换）。
 *   · 后端仓不存在时输出 SKIP 并 exit 0（保证前端仓独立 CI 可运行）。
 *   · `--check` 仅在显式带 `--backend` 且后端仓可达时作为门禁；否则 SKIP。
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..')
const API_DIR = join(ROOT, 'src/api')

const args = process.argv.slice(2)
const has = (flag) => args.includes(flag)
const valueOf = (flag) => {
  const i = args.indexOf(flag)
  return i >= 0 && args[i + 1] ? args[i + 1] : null
}

const EMIT = has('--emit')
const CHECK = has('--check')
const backendRoot = valueOf('--backend') ?? join(ROOT, '../apex-scaffold')
const backendDoc = resolve(backendRoot, 'docs/03-api/API_ROUTES.md')

/** 方法列允许值（含 `POST/GET` 这类合并写法，按 `/` 拆开后逐个展开） */
const VERB_RE = /^(GET|POST|PUT|DELETE|PATCH)$/

/**
 * 解析 API_ROUTES.md 的路由表。
 *
 * 表格形态（§2 system 域 / §3 认证中心）：
 *   | 方法 | 路径 | Router | Handler 方法 | 说明 |
 * 注意 §1 的「路径与认证约定」表也是 5 列，但第一列是 `` `/api/v1/**` ``，
 * 既非方法名也不含 `/`，会被本函数排除（实测 8 行）。
 *
 * @returns {{ verbs: string[], path: string, router: string, handler: string }[]}
 */
function parseRouteTable(text) {
  const rows = []
  for (const line of text.split(/\r?\n/)) {
    if (!line.startsWith('|')) continue
    const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
    if (cells.length < 4) continue
    const rawVerb = cells[0]
    if (rawVerb === '方法' || rawVerb.includes('---')) continue
    // 第一列必须全部是合法方法名（允许 `POST/GET` 合并写法）
    const verbs = rawVerb.split('/').map((v) => v.trim().toUpperCase())
    if (!verbs.length || !verbs.every((v) => VERB_RE.test(v))) continue

    const pathCell = cells[1]
    if (!pathCell.startsWith('`')) continue // 非路由行（如 §1 通配符约定）
    // 路径单反引号：`/api/v1/user/info`；合并行可能含括号补充说明，取第一个反引号内容
    const m = pathCell.match(/`([^`]+)`/)
    if (!m) continue
    rows.push({
      verbs,
      path: m[1],
      router: (cells[2] ?? '').replace(/`/g, ''),
      handler: (cells[3] ?? '').replace(/`/g, ''),
    })
  }
  return rows
}

/**
 * 把后端路径规范化为可比对的形式：`{param}` 与 `:id` 统一为 `{param}`。
 * @param p 路径
 */
function normalizePath(p) {
  return p
    .replace(/\$\{[^}]+\}/g, '{param}')
    .replace(/\{[^}]+\}/g, '{param}')
    .replace(/:\w+/g, '{param}')
    .replace(/\/+/g, '/')
}

/**
 * 扫描前端 src/api/*.ts，提取已封装的 (方法, 规范化路径) 集合。
 *
 * 识别方式：静态正则匹配 `get<T>('/path')` / `post` / `put` / `del` 调用。
 * 模板字符串拼接（`/rules/${id}/toggle`）里的变量段统一收敛为 `{param}`，
 * 与后端路径同口径比对。
 *
 * @returns {Set<string>} 形如 `GET /api/v1/user/info`
 */
function collectFrontendRoutes() {
  const out = new Set()
  let files = []
  try {
    files = readdirSync(API_DIR).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && !f.endsWith('.spec.ts'))
  } catch {
    return out
  }
  // 泛型可能嵌套：`get<PageResponse<AdminUser>>('/x')`。
  // 仅写 `<[^>]*>` 会在第一个 `>` 截断（`[^>]*` 不匹配泛型内部的 `>`），
  // 导致所有 `PageResponse<T>` 返回值的调用被整体漏检。
  // 这里允许一层嵌套泛型，并兼容无泛型写法。
  const callRe = /\b(get|post|put|del)\s*(?:<[^<>]*(?:<[^<>]*>[^<>]*)*>)?\s*\(\s*(['"`])([^'"`]+)\2/g
  for (const f of files) {
    const src = readFileSync(join(API_DIR, f), 'utf8')
    let m
    while ((m = callRe.exec(src)) !== null) {
      const verb = m[1] === 'del' ? 'DELETE' : m[1].toUpperCase()
      const raw = m[3]
      // 模板里的 ${...} 与拼接变量统一收敛
      const norm = normalizePath(raw.replace(/\$\{[^}]*\}/g, '{param}'))
      out.add(`${verb} ${norm}`)
    }
  }
  return out
}

/** 从路径提取域前缀，用于分组统计与骨架命名 */
function domainOf(path) {
  const seg = path.split('/').filter(Boolean)
  if (seg[0] === 'api' || seg[0] === 'admin-api' || seg[0] === 'auth' || seg[0] === 'integration') {
    return seg[1] ?? seg[0]
  }
  return seg[0] ?? 'root'
}

/**
 * 判断是否为标准 CRUD 形态（可生成骨架）。
 *
 * 不能只看 HTTP 方法：`POST /api/v1/user/list` 是**分页查询**（Handler 为 listUsers），
 * 不是创建。因此结合 **Handler 方法名**判定语义：
 *   - handler 含 list / query / page / search / getAll → 查询类（GET 或 POST 都算）
 *   - handler 含 create / add / register / save → 创建
 *   - handler 含 update / modify / edit → 更新
 *   - handler 含 delete / remove / del → 删除
 *   - 其余按「未知形态」处理，不生成骨架（宁缺勿错）。
 *
 * @param verb HTTP 方法
 * @param path 路径
 * @param handler Handler 方法名（如 `UserHandler.listUsers`）
 * @returns list|detail|create|update|remove|null
 */
function crudKind(verb, path, handler = '') {
  const hasParam = /\{[^}]+\}/.test(path)
  const h = String(handler).toLowerCase()
  // 关键词必须用「驼峰边界」匹配：直接对整串小写后做子串匹配会误伤，
  // 例如 `sendAccountDeletionCode` 含 `account`，其中的 `count` 会被 /count/ 命中，
  // 导致「发送注销验证码」被误判为查询类。故先把驼峰拆成词，再按词匹配。
  //   UserHandler.listUsers        -> ['user','handler','list','users']
  //   sendAccountDeletionCode      -> ['send','account','deletion','code']
  const words = String(handler)
    .replace(/^[A-Za-z0-9]+Handler\./i, '') // 去掉类名前缀，避免类名干扰
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[\s_]+/)
    .filter(Boolean)
  const hasWord = (...targets) => words.some((w) => targets.includes(w))

  if (hasWord('list', 'query', 'page', 'search', 'getall', 'stats', 'count')) {
    return hasParam ? 'detail' : 'list'
  }
  if (hasWord('create', 'add', 'register', 'save', 'bind', 'send')) return 'create'
  if (hasWord('update', 'modify', 'edit', 'patch')) return 'update'
  if (hasWord('delete', 'remove', 'del', 'unbind', 'revoke', 'clear')) return 'remove'
  // 无 handler 信息时退回方法+路径判定
  if (!h) {
    if (verb === 'GET') return hasParam ? 'detail' : 'list'
    if (verb === 'POST' && hasParam) return 'create'
    if (verb === 'PUT' && hasParam) return 'update'
    if (verb === 'DELETE' && hasParam) return 'remove'
  }
  return null
}

/** 生成单个端点骨架片段（可编译：所有参数都声明） */
function skeletonFor(row, verb) {
  const kind = crudKind(verb, row.path, row.handler)
  const placeholders = [...row.path.matchAll(/\{([^}]+)\}/g)].map((m) => m[1])
  const hasParam = placeholders.length > 0

  // 路径模板：把 `{xxx}` 换成 encodeURIComponent(String(xxx))，参数名与函数形参一致
  const tpl = row.path.replace(/\{([^}]+)\}/g, (_, name) => '${encodeURIComponent(String(' + name + '))}')
  const urlArg = hasParam ? `\`${tpl}\`` : `'${row.path}'`

  // 函数名：动词 + 路径（占位符 → byId，非字母数字 → 下划线）
  const fnName = `${verb.toLowerCase()}_${row.path
    .replace(/^\//, '')
    .replace(/\{[^}]+\}/g, 'byId')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/_+$/g, '')}`

  const label = kind === 'list' ? '分页/列表' : kind === 'detail' ? '详情' : kind === 'create' ? '创建' : kind === 'update' ? '更新' : kind === 'remove' ? '删除' : '调用'

  // 形参：路径占位符优先；GET 追加 params，写操作追加 payload
  const params = []
  for (const name of new Set(placeholders)) params.push(`${name}: string | number`)
  if (verb === 'GET') params.push('params?: Record<string, unknown>')
  else if (verb === 'POST' || verb === 'PUT') params.push('payload?: Record<string, unknown>')

  const signature = params.length ? params.join(', ') : ''
  const secondArg = verb === 'GET' ? 'params' : 'payload'
  let call
  if (verb === 'GET') {
    call = hasParam ? `get<unknown>(${urlArg}, params)` : `get<unknown>(${urlArg}, params)`
  } else if (verb === 'DELETE') {
    call = `del<unknown>(${urlArg})`
  } else if (verb === 'PUT') {
    call = `put<unknown>(${urlArg}, payload)`
  } else {
    call = `post<unknown>(${urlArg}, payload)`
  }
  if (verb === 'DELETE' && params.some((p) => p.startsWith('payload'))) {
    // DELETE 不接收 payload 形参时避免未使用
  }

  return `/** ${label}：${verb} ${row.path}（${row.router || '未知 Router'}） */
export function ${fnName}(${signature}): Promise<unknown> {
  // TODO 按后端契约补返回类型；本函数为 W6 生成的骨架（${label}）
  return ${call} as unknown as Promise<unknown>
}
`
}

function main() {
  if (!existsSync(backendDoc)) {
    console.log('[gen-api] 后端路由文档不可达，SKIP：' + backendDoc)
    console.log('[gen-api] 原因：前端仓独立检出时无同级后端仓；SKIP 不代表没有缺口')
    return 0
  }

  const text = readFileSync(backendDoc, 'utf8')
  const rows = parseRouteTable(text)
  if (rows.length === 0) {
    console.error('[gen-api] 解析到 0 条路由，文档格式可能已变更')
    return 2
  }

  // 展开合并多方法行 -> 逐 (verb, path)
  const endpoints = []
  for (const r of rows) {
    for (const v of r.verbs) endpoints.push({ verb: v, path: r.path, router: r.router, handler: r.handler })
  }

  const frontend = collectFrontendRoutes()
  const missing = endpoints.filter((e) => !frontend.has(`${e.verb} ${normalizePath(e.path)}`))

  // 按域分组
  const byDomain = new Map()
  for (const e of missing) {
    const d = domainOf(e.path)
    if (!byDomain.has(d)) byDomain.set(d, [])
    byDomain.get(d).push(e)
  }

  console.log(`== 后端路由 → 前端 API 覆盖（${rows.length} 行 / ${endpoints.length} 个端点）==`)
  console.log(`  前端已封装: ${endpoints.length - missing.length}`)
  console.log(`  缺口: ${missing.length}`)
  const rate = endpoints.length ? ((endpoints.length - missing.length) / endpoints.length * 100).toFixed(1) : '0'
  console.log(`  覆盖率: ${rate}%`)
  console.log('')
  console.log('  缺口按域分组（前 15）：')
  const sorted = [...byDomain.entries()].sort((a, b) => b[1].length - a[1].length)
  for (const [d, list] of sorted.slice(0, 15)) {
    console.log(`    ${d.padEnd(24)} ${list.length}`)
  }

  if (EMIT) {
    console.log('')
    console.log('// ---- W6 生成骨架（仅标准 CRUD 形态，需人工补类型） ----')
    let emitted = 0
    for (const e of sorted.slice(0, 3).flatMap(([, l]) => l).filter((e) => crudKind(e.verb, e.path, e.handler))) {
      console.log(skeletonFor(e, e.verb))
      emitted++
      if (emitted >= 5) break
    }
    console.log('// 仅展示前 5 个骨架；完整生成请按域分批执行')
  }

  if (CHECK) {
    if (missing.length > 0) {
      console.log('')
      console.log(`  [WARN] 存在 ${missing.length} 个后端端点未在前端封装（--check 视为不通过）`)
      return 1
    }
    console.log('')
    console.log('  [OK] 全部后端端点均有前端封装')
    return 0
  }

  return 0
}

process.exit(main())
