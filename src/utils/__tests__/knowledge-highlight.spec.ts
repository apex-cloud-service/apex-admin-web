/**
 * 知识库检索高亮渲染工具单测
 * ------------------------------------------------------------------
 * 锁定“全量转义后仅放行 <em>”的安全边界，防止 v-html 渲染回归为 XSS 入口。
 */
import { describe, expect, it } from 'vitest'
import { renderHighlightHtml } from '@/utils/knowledge-highlight'

describe('renderHighlightHtml', () => {
  it('优先使用 highlight，缺失时回退 content', () => {
    expect(renderHighlightHtml({ highlight: '命中 <em>关键字</em>', content: '原始内容' })).toBe(
      '命中 <em>关键字</em>',
    )
    expect(renderHighlightHtml({ highlight: '   ', content: '回退内容' })).toBe('回退内容')
  })

  it('转义全部外部 HTML，仅保留 em 高亮标签', () => {
    const out = renderHighlightHtml({ content: '<script>alert(1)</script><em>安全</em>' })
    expect(out).not.toContain('<script>')
    expect(out).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(out).toContain('<em>安全</em>')
  })

  it('转义属性引号并拦截伪造的 em 标签', () => {
    const out = renderHighlightHtml({ content: '<img src=x onerror=alert(1)><em onmouseover="x">高亮</em>' })
    expect(out).not.toContain('<img')
    expect(out).not.toContain('onmouseover="x"')
    expect(out).toContain('&lt;em onmouseover=&quot;x&quot;&gt;')
  })

  it('超过 320 字符截断并追加省略号', () => {
    const out = renderHighlightHtml({ content: 'a'.repeat(400) })
    expect(out.endsWith('…')).toBe(true)
    expect(out.replace('…', '')).toHaveLength(320)
  })
})
