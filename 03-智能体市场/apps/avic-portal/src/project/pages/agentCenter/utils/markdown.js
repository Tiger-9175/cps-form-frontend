/**
 * 轻量 Markdown 渲染（对话回答专用）
 *
 * 为什么不用 markdown-it / marked：
 *   avic-form 的依赖是共享 workspace 的，为一个聊天窗引入新依赖需要走整体构建，
 *   而大模型回答实际只用得到「代码块 / 行内代码 / 粗体 / 列表 / 标题 / 链接」这几类。
 *   本模块先做 HTML 转义，再按白名单语法生成固定标签，**不做任意 HTML 透传**，
 *   因此可以安全地交给 v-html 渲染（不引入 XSS 面）。
 *
 * 支持：# 标题、- / 1. 列表、> 引用、``` 代码块、`行内代码`、**粗体**、*斜体*、
 *      ~~删除线~~、[文本](https://...) 链接、--- 分割线。
 */

const CODE_PLACEHOLDER = /\u0000CODE(\d+)\u0000/g
const INLINE_PLACEHOLDER = /\u0001IN(\d+)\u0001/g

/** HTML 实体转义（渲染前置，之后只生成受控标签） */
export function escapeHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** 行内语法：代码 → 粗体 → 删除线 → 斜体 → 链接 */
function renderInline(escapedText) {
  const codes = []
  let text = String(escapedText || '').replace(/`([^`\n]+)`/g, function (_, code) {
    const idx = codes.length
    codes.push('<code class="md-inline">' + code + '</code>')
    return '\u0001IN' + idx + '\u0001'
  })

  text = text
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')

  return text.replace(INLINE_PLACEHOLDER, function (_, i) {
    return codes[Number(i)] || ''
  })
}

/**
 * 把 Markdown 文本渲染成安全的 HTML 片段。
 *
 * @param {string} text 原始文本（模型输出）
 * @returns {string} 可直接用于 v-html 的 HTML
 */
export function renderMarkdown(text) {
  if (text === null || text === undefined || text === '') return ''

  // 1) 整段转义，杜绝原始 HTML 注入
  let src = escapeHtml(text)
  src = src.replace(/\r\n/g, '\n')

  // 2) 抽出围栏代码块（其内容不再参与后续行内解析）
  const blocks = []
  src = src.replace(/```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g, function (_, lang, code) {
    const idx = blocks.length
    blocks.push(
      '<pre class="md-code"><code' +
      (lang ? ' class="lang-' + lang + '"' : '') +
      '>' + code.replace(/\n$/, '') + '</code></pre>'
    )
    return '\u0000CODE' + idx + '\u0000'
  })

  // 3) 逐行生成块级结构
  const lines = src.split('\n')
  let html = ''
  let listTag = ''

  function closeList() {
    if (listTag) {
      html += '</' + listTag + '>'
      listTag = ''
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      closeList()
      continue
    }

    // 代码块占位行
    if (/^\u0000CODE\d+\u0000$/.test(trimmed)) {
      closeList()
      html += trimmed
      continue
    }

    // 标题
    const heading = trimmed.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      closeList()
      const level = heading[1].length
      html += '<h' + level + ' class="md-h">' + renderInline(heading[2]) + '</h' + level + '>'
      continue
    }

    // 分割线
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      closeList()
      html += '<hr class="md-hr" />'
      continue
    }

    // 引用
    const quote = trimmed.match(/^&gt;\s?(.*)$/)
    if (quote) {
      closeList()
      html += '<blockquote class="md-quote">' + renderInline(quote[1]) + '</blockquote>'
      continue
    }

    // 无序列表
    const ul = trimmed.match(/^[-*+]\s+(.*)$/)
    if (ul) {
      if (listTag !== 'ul') {
        closeList()
        html += '<ul class="md-ul">'
        listTag = 'ul'
      }
      html += '<li>' + renderInline(ul[1]) + '</li>'
      continue
    }

    // 有序列表
    const ol = trimmed.match(/^\d+[.)]\s+(.*)$/)
    if (ol) {
      if (listTag !== 'ol') {
        closeList()
        html += '<ol class="md-ol">'
        listTag = 'ol'
      }
      html += '<li>' + renderInline(ol[1]) + '</li>'
      continue
    }

    // 普通段落
    closeList()
    html += '<p class="md-p">' + renderInline(trimmed) + '</p>'
  }
  closeList()

  // 4) 回填代码块
  return html.replace(CODE_PLACEHOLDER, function (_, i) {
    return blocks[Number(i)] || ''
  })
}

/** 单行纯文本预览（用于历史列表/标题兜底） */
export function plainText(text, max) {
  const limit = max || 60
  const s = String(text == null ? '' : text)
    .replace(/```[\s\S]*?```/g, '[代码]')
    .replace(/[*_`>#-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return s.length > limit ? s.slice(0, limit) + '…' : s
}

export default { renderMarkdown, escapeHtml, plainText }
