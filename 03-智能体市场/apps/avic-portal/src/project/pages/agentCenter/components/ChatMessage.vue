<!--
  对话消息气泡
  · user 侧：纯文本（保留换行），右对齐
  · assistant 侧：轻量 Markdown（见 utils/markdown.js，先转义再生成受控标签）
  · streaming：显示闪烁光标，禁用复制按钮
  · FAIL：显示中断原因，并保留已生成的内容
-->
<template>
  <div class="chat-message" :class="isUser ? 'is-user' : 'is-assistant'">
    <div class="msg-avatar" :class="isUser ? 'avatar-user' : 'avatar-agent'">{{ avatarText }}</div>

    <div class="msg-body">
      <div class="msg-meta">
        <span class="msg-role">{{ isUser ? '我' : (agentName || '智能体') }}</span>
        <span v-if="message.costMs" class="msg-cost">{{ costText }}</span>
        <span v-if="showTime" class="msg-time">{{ message.createTime }}</span>
      </div>

      <div class="msg-bubble">
        <div v-if="attachments.length" class="msg-files">
          <span v-for="(f, i) in attachments" :key="f.uploadFileId || ('f-' + i)" class="msg-file" :title="f.fileName">
            <a-icon type="paper-clip" />
            {{ f.fileName || '附件' }}
          </span>
        </div>
        <div v-if="isUser" class="msg-plain">{{ message.content }}</div>
        <div v-else class="msg-markdown" v-html="html"></div>
        <span v-if="streaming" class="blink-cursor"></span>

        <div v-if="isFailed" class="msg-fail">
          <a-icon type="exclamation-circle" />
          <span>{{ message.errorMsg || '回答中断，可重新提问' }}</span>
        </div>
      </div>

      <div v-if="!streaming && message.content" class="msg-actions">
        <a-tooltip :title="copied ? '已复制' : '复制'">
          <a-icon :type="copied ? 'check' : 'copy'" @click="copy" />
        </a-tooltip>
      </div>
    </div>
  </div>
</template>

<script>
import { renderMarkdown } from '../utils/markdown'

export default {
  name: 'ChatMessage',
  props: {
    /** 消息实体：{ id, role, content, status, costMs, errorMsg, createTime } */
    message: {
      type: Object,
      required: true
    },
    /** 所属智能体名称（assistant 侧角色名） */
    agentName: {
      type: String,
      default: ''
    },
    /** 是否正在流式生成 */
    streaming: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      copied: false,
      copyTimer: null
    }
  },
  computed: {
    isUser() {
      return String(this.message.role || '').toUpperCase() === 'USER'
    },
    isFailed() {
      return String(this.message.status || '').toUpperCase() === 'FAIL'
    },
    avatarText() {
      if (this.isUser) return '我'
      return (this.agentName || 'A').charAt(0)
    },
    html() {
      return renderMarkdown(this.message.content)
    },
    costText() {
      const ms = Number(this.message.costMs || 0)
      if (!ms) return ''
      return ms >= 1000 ? (ms / 1000).toFixed(1) + 's' : ms + 'ms'
    },
    showTime() {
      // 流式过程中不显示时间（此时还没有落库时间）
      return !this.streaming && !!this.message.createTime
    },
    /** 提问携带的附件（后端以 JSON 字符串落库，本地临时消息为数组） */
    attachments() {
      const raw = this.message.attachments
      if (!raw) return []
      if (Array.isArray(raw)) return raw
      try {
        const arr = JSON.parse(raw)
        return Array.isArray(arr) ? arr : []
      } catch (e) {
        return []
      }
    }
  },
  beforeDestroy() {
    if (this.copyTimer) clearTimeout(this.copyTimer)
  },
  methods: {
    copy() {
      const text = String(this.message.content || '')
      const done = () => {
        this.copied = true
        if (this.copyTimer) clearTimeout(this.copyTimer)
        this.copyTimer = setTimeout(() => { this.copied = false }, 1500)
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => this.fallbackCopy(text, done))
      } else {
        this.fallbackCopy(text, done)
      }
    },
    fallbackCopy(text, done) {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
        done()
      } catch (e) {
        this.$message && this.$message.warning('复制失败，请手动选择文本')
      }
    }
  }
}
</script>

<style scoped>
.chat-message {
  display: flex;
  gap: 10px;
  padding: 10px 4px;
}
.chat-message.is-user {
  flex-direction: row-reverse;
}
.msg-avatar {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
}
.avatar-user {
  background: linear-gradient(135deg, #2563eb, #0ea5e9);
}
.avatar-agent {
  background: linear-gradient(135deg, #8b5cf6, #06b6d4);
}
.msg-body {
  max-width: min(760px, 78%);
  min-width: 0;
}
.is-user .msg-body {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.msg-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
  font-size: 12px;
  color: #94a3b8;
}
.msg-role {
  color: #475569;
  font-weight: 600;
}
.msg-bubble {
  position: relative;
  padding: 10px 14px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.75;
  word-break: break-word;
  background: #fff;
  border: 1px solid #e5e7eb;
  color: #1f2937;
}
.is-agent .msg-bubble,
.is-assistant .msg-bubble {
  color: #1f2937;
}
.is-user .msg-bubble {
  background: #eff6ff;
  border-color: #bfdbfe;
  color: #16324f;
}
.msg-plain {
  white-space: pre-wrap;
}
.msg-files {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 6px;
}
.msg-file {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 260px;
  padding: 2px 8px;
  font-size: 12px;
  line-height: 1.6;
  border-radius: 10px;
  background: #fff;
  border: 1px solid #e5e7eb;
  color: #475569;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.msg-markdown ::v-deep p.md-p {
  margin: 0 0 6px;
}
.msg-markdown ::v-deep p.md-p:last-child {
  margin-bottom: 0;
}
.msg-markdown ::v-deep h1.md-h,
.msg-markdown ::v-deep h2.md-h,
.msg-markdown ::v-deep h3.md-h,
.msg-markdown ::v-deep h4.md-h {
  font-size: 15px;
  font-weight: 600;
  margin: 10px 0 6px;
}
.msg-markdown ::v-deep ul.md-ul,
.msg-markdown ::v-deep ol.md-ol {
  margin: 4px 0 6px;
  padding-left: 20px;
}
.msg-markdown ::v-deep pre.md-code {
  margin: 8px 0;
  padding: 10px 12px;
  background: #0f172a;
  color: #e2e8f0;
  border-radius: 8px;
  overflow-x: auto;
  font-size: 12.5px;
  line-height: 1.6;
}
.msg-markdown ::v-deep code.md-inline {
  padding: 1px 5px;
  background: #f1f5f9;
  border-radius: 4px;
  font-size: 12.5px;
  color: #b91c1c;
}
.msg-markdown ::v-deep blockquote.md-quote {
  margin: 6px 0;
  padding: 4px 10px;
  border-left: 3px solid #cbd5e1;
  color: #64748b;
  background: #f8fafc;
}
.msg-markdown ::v-deep hr.md-hr {
  border: 0;
  border-top: 1px solid #e5e7eb;
  margin: 10px 0;
}
.msg-markdown ::v-deep a {
  color: #2563eb;
}
.blink-cursor {
  display: inline-block;
  width: 7px;
  height: 15px;
  margin-left: 2px;
  vertical-align: -2px;
  background: #8b5cf6;
  animation: blink 1s steps(2, start) infinite;
}
@keyframes blink {
  to { visibility: hidden; }
}
.msg-fail {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px dashed #fecaca;
  font-size: 12px;
  color: #dc2626;
  display: flex;
  align-items: center;
  gap: 6px;
}
.msg-actions {
  margin-top: 2px;
  height: 18px;
  font-size: 12px;
  color: #cbd5e1;
  opacity: 0;
  transition: opacity 0.2s;
}
.chat-message:hover .msg-actions {
  opacity: 1;
}
.msg-actions .anticon {
  cursor: pointer;
}
.msg-actions .anticon:hover {
  color: #8b5cf6;
}
</style>
