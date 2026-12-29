#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const errors = []

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8')
}

const dynamic = read('src/router/dynamic.ts')
const actualViews = [...dynamic.matchAll(/^\s*'([^']+)':\s*\(\)\s*=>\s*import\(/gm)].map((m) => m[1]).sort()
const actualApis = fs
  .readdirSync(path.join(root, 'src/api'))
  .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
  .map((f) => f.replace(/\.ts$/, ''))
  .sort()

const manifestSrc = read('e2e/real-backend/coverage-manifest.ts')
function extractArray(name) {
  const re = new RegExp(`export const ${name}:[^=]*=\\s*\\[([\\s\\S]*?)\\n\\]`)
  const match = manifestSrc.match(re)
  if (!match) return []
  return [...match[1].matchAll(/key:\s*'([^']+)'/g)].map((m) => m[1])
}

const coveredViews = extractArray('pageCoverage')
const coveredApis = extractArray('apiCoverage')
const coveredRoutes = extractArray('standaloneRouteCoverage')
const blocked = [
  ...manifestSrc.matchAll(/key:\s*'([^']+)',\s*spec:\s*'external-gated\.spec\.ts',\s*note:\s*'([^']*)'/g),
]

function compare(label, actual, covered) {
  const missing = actual.filter((x) => !covered.includes(x))
  const unknown = covered.filter((x) => !actual.includes(x))
  if (missing.length) errors.push(`${label} 未登记覆盖: ${missing.join(', ')}`)
  if (unknown.length) errors.push(`${label} 清单存在未知项: ${unknown.join(', ')}`)
}

compare('视图', actualViews, coveredViews)
compare('前端 API 模块', actualApis, coveredApis)

for (const route of ['/login', '/oauth2/callback', '/oauth2/consent', '/password-recovery', '/share', '/403']) {
  if (!coveredRoutes.includes(route)) errors.push(`独立路由未登记: ${route}`)
}

const specs = new Set()
const specFiles = fs.readdirSync(path.join(root, 'e2e/real-backend')).filter((f) => f.endsWith('.spec.ts'))
for (const entry of manifestSrc.matchAll(/spec:\s*'([^']+\.spec\.ts)'/g)) specs.add(entry[1])
for (const spec of specs) {
  if (!specFiles.includes(spec)) errors.push(`清单引用的 spec 不存在: ${spec}`)
}
for (const spec of specFiles) {
  const content = read(`e2e/real-backend/${spec}`)
  if (/page\.route\s*\(|route\.fulfill\s*\(/.test(content)) {
    errors.push(`${spec} 出现 page.route/route.fulfill，真实后端用例禁止接口打桩`)
  }
  if (/createHmac\(['"]sha256['"]\)/.test(content) || /signAccessToken/.test(content)) {
    errors.push(`${spec} 出现自签 JWT 逻辑，必须使用真实登录会话`)
  }
}
if (blocked.length === 0) errors.push('缺少 BLOCKED 外部依赖说明')

if (errors.length) {
  console.error(`真实后端联调覆盖检查失败 (${errors.length}):`)
  for (const e of errors) console.error(` - ${e}`)
  process.exit(1)
}
console.log(
  `真实后端联调覆盖检查通过: views=${actualViews.length}, apis=${actualApis.length}, routes=${coveredRoutes.length}, specs=${specFiles.length}, blocked=${blocked.length}`,
)
