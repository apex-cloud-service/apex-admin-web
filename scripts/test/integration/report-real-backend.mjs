#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const reportDir = path.join(root, 'reports/e2e-real')
const resultsFile = path.join(reportDir, 'results.json')
if (!fs.existsSync(resultsFile)) {
  console.error('未找到 reports/e2e-real/results.json，请先执行真实后端联调')
  process.exit(1)
}

const results = JSON.parse(fs.readFileSync(resultsFile, 'utf8'))
const manifestSrc = fs.readFileSync(path.join(root, 'e2e/real-backend/coverage-manifest.ts'), 'utf8')

function parseCoverage(name) {
  const re = new RegExp(`export const ${name}:[^=]*=\\s*\\[([\\s\\S]*?)\\n\\]`)
  const match = manifestSrc.match(re)
  if (!match) return []
  const entries = []
  const reEntry = /\{\s*key:\s*'([^']+)',\s*spec:\s*'([^']+)'(?:,\s*note:\s*'([^']*)')?\s*\}/g
  for (const m of match[1].matchAll(reEntry)) entries.push({ key: m[1], spec: m[2], note: m[3] || '' })
  return entries
}

const tests = new Map()
function walk(suite, fileHint = '') {
  const file = suite.file || fileHint
  for (const spec of suite.specs || []) {
    for (const test of spec.tests || []) {
      const last = test.results?.[test.results.length - 1]
      const status = test.status || last?.status || 'unknown'
      const key = `${file}::${spec.title}`
      tests.set(key, {
        file: file ? path.basename(file) : '',
        title: spec.title,
        status,
        duration: test.results?.reduce((sum, r) => sum + (r.duration || 0), 0) || 0,
        error: last?.error?.message ? String(last.error.message).split('\n')[0].slice(0, 240) : '',
        reason: test.annotations?.find((a) => a.type === 'skip')?.description || '',
      })
    }
  }
  for (const child of suite.suites || []) walk(child, file)
}
for (const suite of results.suites || []) walk(suite)

const byFile = new Map()
for (const test of tests.values()) {
  if (!byFile.has(test.file)) byFile.set(test.file, [])
  byFile.get(test.file).push(test)
}

function fileStatus(file) {
  const list = byFile.get(file) || []
  if (list.length === 0) return { status: 'NOT_RUN', detail: '未执行' }
  const failed = list.filter((t) => t.status === 'unexpected' || t.status === 'failed' || t.status === 'timedOut')
  const skipped = list.filter((t) => t.status === 'skipped')
  const passed = list.filter((t) => t.status === 'expected' || t.status === 'passed')
  if (failed.length) return { status: 'FAIL', detail: `${failed.length} 失败 / ${list.length}` }
  if (passed.length === 0 && skipped.length === list.length)
    return { status: 'BLOCKED', detail: `${skipped.length} 跳过` }
  if (skipped.length) return { status: 'PASS_WITH_BLOCKED', detail: `${passed.length} 通过 / ${skipped.length} 阻塞` }
  return { status: 'PASS', detail: `${passed.length} 通过` }
}

const groups = [
  ['页面视图', parseCoverage('pageCoverage')],
  ['独立路由', parseCoverage('standaloneRouteCoverage')],
  ['前端 API 模块', parseCoverage('apiCoverage')],
  ['外部依赖', parseCoverage('blockedExternal')],
]

const stats = results.stats || {}
const summary = {
  generatedAt: new Date().toISOString(),
  stats: {
    expected: stats.expected ?? 0,
    unexpected: stats.unexpected ?? 0,
    skipped: stats.skipped ?? 0,
    flaky: stats.flaky ?? 0,
    durationMs: stats.duration ?? 0,
  },
  tests: [...tests.values()],
  coverage: groups.map(([name, entries]) => ({
    name,
    entries: entries.map((e) => {
      const st = e.spec === 'external-gated.spec.ts' ? fileStatus(e.spec) : fileStatus(e.spec)
      let status = st.status
      if (e.note && !e.spec.includes('external-gated') && status === 'PASS') status = 'PASS'
      if (e.note && e.spec.includes('external-gated')) status = st.status === 'NOT_RUN' ? 'BLOCKED' : st.status
      return { ...e, status, detail: e.note || st.detail }
    }),
  })),
}

fs.writeFileSync(path.join(reportDir, 'coverage-matrix.json'), JSON.stringify(summary, null, 2))
const md = []
md.push('# 真实后端联调覆盖矩阵')
md.push('')
md.push(`生成时间：${summary.generatedAt}`)
md.push('')
md.push(
  `用例统计：通过 ${summary.stats.expected}，失败 ${summary.stats.unexpected}，跳过 ${summary.stats.skipped}，flaky ${summary.stats.flaky}，耗时 ${(summary.stats.durationMs / 1000).toFixed(1)}s。`,
)
for (const group of summary.coverage) {
  md.push('')
  md.push(`## ${group.name}`)
  md.push('')
  md.push('| 项 | 状态 | 对应 spec / 说明 |')
  md.push('| --- | --- | --- |')
  for (const e of group.entries)
    md.push(`| \`${e.key}\` | ${e.status} | ${e.spec}${e.detail ? ` · ${e.detail}` : ''} |`)
}
const failed = summary.tests.filter(
  (t) => t.status === 'unexpected' || t.status === 'failed' || t.status === 'timedOut',
)
if (failed.length) {
  md.push('')
  md.push('## 失败用例')
  md.push('')
  for (const t of failed) md.push(`- \`${t.file}\` ${t.title}: ${t.error || 'unknown error'}`)
}
fs.writeFileSync(path.join(reportDir, 'coverage-matrix.md'), md.join('\n') + '\n')
console.log(`生成覆盖矩阵: reports/e2e-real/coverage-matrix.md / .json`)
console.log(JSON.stringify(summary.stats))
