import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'

// 创建 markdown-it 实例，配置代码高亮
export const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  breaks: true, // 将单个换行符渲染为 <br>
  highlight: (str, lang) => {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return `<pre class="hljs"><code>${
          hljs.highlight(str, { language: lang, ignoreIllegals: true }).value
        }</code></pre>`
      } catch (err) {
        console.error('Highlight error:', err)
      }
    }
    return `<pre class="hljs"><code>${md.utils.escapeHtml(str)}</code></pre>`
  },
})

/**
 * 渲染 Markdown 文本为 HTML
 */
function preprocess(content: string): string {
  let s = content
  // 1) 将自定义占位 <|标题|> 或 <｜标题｜> 转为 **标题**
  s = s.replace(/<\s*[\|｜]\s*(.+?)\s*[\|｜]\s*>/g, '**$1**')
  // 2) 将 <font ...>text</font> 转为 **text**（处理嵌套与不规范结构）
  s = s.replace(/<\s*font[^>]*>(.*?)<\s*\/\s*font\s*>/gis, '**$1**')
  // 2b) 修复孤立的 </font> 标签
  s = s.replace(/<\s*\/\s*font\s*>/gi, '')
  // 3) 将 <br> 转为换行
  s = s.replace(/<\s*br\s*\/?\s*>/gi, '\n')
  // 4) 修复已存在的 ** 标记被重复处理的问题（避免 ****text****）
  s = s.replace(/\*{3,}/g, '**')
  // 5) 统一将 **...** 显式转为 <strong>...></strong>，规避边界解析差异
  s = s.replace(/\*\*(.+?)\*\*/gs, '<strong>$1</strong>')
  return s
}

export function renderMarkdown(content: string): string {
  if (!content || typeof content !== 'string') {
    return ''
  }
  const pre = preprocess(content)
  return md.render(pre)
}

/** 全功能预览：不进行预处理，直接渲染（用于展示原 HTML/样式） */
export function renderMarkdownFull(content: string): string {
  if (!content || typeof content !== 'string') return ''
  return md.render(content)
}

/**
 * 从单元格值中提取纯文本内容
 */
export function extractTextFromCell(cellValue: any): string {
  if (cellValue == null) return ''

  // 1) 纯文本
  if (typeof cellValue === 'string') return cellValue

  // 2) 富文本（segments）或任意数组
  if (Array.isArray(cellValue)) {
    const parts: string[] = []
    for (const seg of cellValue) {
      if (seg == null) continue
      if (typeof seg === 'string') { parts.push(seg); continue }
      const type = seg.type || seg.kind
      if (type === 'text' && (seg.text || seg.value)) {
        parts.push(seg.text ?? String(seg.value))
        continue
      }
      if (type === 'url' || type === 'link') {
        const text = seg.text ?? seg.title ?? seg.href ?? ''
        parts.push(text)
        continue
      }
      if (type === 'mention' || type === 'at') {
        parts.push(seg.text ?? seg.name ?? '')
        continue
      }
      if (type === 'br' || type === 'lineBreak' || type === 'newline') {
        parts.push('\n')
        continue
      }
      // 递归 children/segments
      if (Array.isArray(seg.children)) parts.push(extractTextFromCell(seg.children))
      else if (Array.isArray(seg.segments)) parts.push(extractTextFromCell(seg.segments))
      else if (typeof seg.text === 'string') parts.push(seg.text)
      else if (seg.value != null) parts.push(String(seg.value))
    }
    return parts.join('')
  }

  // 3) 对象
  if (typeof cellValue === 'object') {
    if (typeof cellValue.text === 'string') return cellValue.text
    if (typeof cellValue.value === 'string') return cellValue.value
    if (Array.isArray(cellValue.segments)) return extractTextFromCell(cellValue.segments)
    if (Array.isArray(cellValue.children)) return extractTextFromCell(cellValue.children)
    // 最后兜底：尽量提取可读字段
    const maybe = cellValue.content ?? cellValue.title ?? cellValue.name
    if (typeof maybe === 'string') return maybe
    try { return JSON.stringify(cellValue) } catch { return String(cellValue) }
  }

  return String(cellValue)
}
