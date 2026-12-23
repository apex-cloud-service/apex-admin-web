/**
 * 知识库检索结果高亮渲染工具
 * ------------------------------------------------------------------
 * 将服务端返回的 highlight/content 文本先全量转义 HTML，再仅放行
 * `<em>` 与 `</em>` 标签，避免 v-html 引入 XSS。
 */

/**
 * 渲染检索命中的高亮 HTML 片段（最长 320 字符，超出截断并追加省略号）。
 *
 * @param item 检索命中条目，优先使用 highlight，缺失或空白时回退 content
 * @returns 仅包含转义文本与 `<em>` 标记的 HTML 字符串
 */
export function renderHighlightHtml(item: { highlight?: string; content?: string }): string {
  const source = item.highlight && item.highlight.trim().length > 0 ? item.highlight : (item.content ?? '')
  const truncated = source.length > 320 ? `${source.slice(0, 320)}…` : source
  const escaped = truncated
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
  return escaped.replace(/&lt;em&gt;/g, '<em>').replace(/&lt;\/em&gt;/g, '</em>')
}
